import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUseAi, isAccountBlocked, normalizePlan } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "مفتاح GEMINI_API_KEY غير مضبوط." }, { status: 500 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const admin = createAdminClient();
    const [{ data: profile }, { data: settings }] = await Promise.all([
      admin
        .from("profiles")
        .select("plan, plan_expires_at, plan_billing_cycle, account_status, suspended_until, ai_requests_used")
        .eq("id", user.id)
        .single(),
      admin.from("app_settings").select("ai_enabled_global").eq("id", "global").maybeSingle(),
    ]);

    if (settings && settings.ai_enabled_global === false) {
      return NextResponse.json({ error: "خدمة الذكاء الاصطناعي متوقفة مؤقتاً من الإدارة." }, { status: 503 });
    }

    if (isAccountBlocked(profile?.account_status, profile?.suspended_until).blocked) {
      return NextResponse.json({ error: "حسابك موقوف أو محظور." }, { status: 403 });
    }

    const check = canUseAi(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle);
    if (!check.allowed) {
      return NextResponse.json(
        { error: check.reason || "الإدخال السريع متاح لمشتركي ميزان بلس (Plus) فقط." },
        { status: 403 }
      );
    }

    const usedCount = Number(profile?.ai_requests_used) || 0;
    const body = await req.json().catch(() => ({}));
    const text = String(body?.text || "").trim();

    if (!text) {
      return NextResponse.json({ error: "اكتب المعاملة المالية أولاً." }, { status: 400 });
    }

    const prompt = `حلل الجملة المالية التالية وأرجع JSON فقط بدون أي نص إضافي بالشكل التالي:
{"type":"expense" | "income","amount":number,"category":string,"note":string}
الجملة: ${text}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generationConfig: { responseMimeType: "application/json" },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
        }),
      }
    );

    const geminiData = await geminiRes.json().catch(() => ({}));
    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: geminiData?.error?.message || `خطأ من Gemini (${geminiRes.status})` },
        { status: geminiRes.status }
      );
    }

    const rawText =
      geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text || "")
        .join("")
        .trim() || "{}";

    let parsed: any = {};
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { type: "expense", amount: 0, category: "أخرى", note: text };
    }

    await admin
      .from("profiles")
      .update({ ai_requests_used: usedCount + 1 })
      .eq("id", user.id);

    return NextResponse.json({
      parsed,
      aiRequestsUsed: usedCount + 1,
      plan: normalizePlan(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
