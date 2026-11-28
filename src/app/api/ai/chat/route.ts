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
        { error: check.reason || "هذه الميزة متاحة لمشتركي ميزان بلس (Plus) فقط." },
        { status: 403 }
      );
    }

    const usedCount = Number(profile?.ai_requests_used) || 0;
    const body = await req.json().catch(() => ({}));
    const prompt = String(body?.prompt || body?.message || "").trim();
    const contextData = body?.context || null;

    if (!prompt) {
      return NextResponse.json({ error: "يرجى إدخال سؤالك أولاً." }, { status: 400 });
    }

    const systemInstruction =
      "أنت مساعد مالي ذكي لتطبيق ميزان AI. أجب بنفس لغة المستخدم بوضوح واختصار وعملي بناءً على بياناته المالية.";

    const fullPrompt = contextData
      ? `${systemInstruction}\n\nملخص المستخدم المالي:\n${JSON.stringify(contextData)}\n\nسؤال المستخدم:\n${prompt}`
      : `${systemInstruction}\n\nسؤال المستخدم:\n${prompt}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: fullPrompt }] }],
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

    const reply =
      geminiData?.candidates?.[0]?.content?.parts
        ?.map((p: any) => p?.text || "")
        .join("")
        .trim() || "لم يتم استلام رد.";

    await admin
      .from("profiles")
      .update({ ai_requests_used: usedCount + 1 })
      .eq("id", user.id);

    return NextResponse.json({
      reply,
      aiRequestsUsed: usedCount + 1,
      plan: normalizePlan(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
