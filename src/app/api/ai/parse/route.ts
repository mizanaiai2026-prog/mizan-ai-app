import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUseAi, normalizePlan } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "مفتاح GEMINI_API_KEY غير مضبوط في إعدادات السيرفر." },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("plan, ai_requests_used")
      .eq("id", user.id)
      .single();

    const currentPlan = normalizePlan(profile?.plan);
    const usedCount = Number(profile?.ai_requests_used) || 0;
    const check = canUseAi(currentPlan);

    if (!check.allowed) {
      return NextResponse.json(
        { error: check.reason || "الإدخال السريع بالذكاء الاصطناعي متاح لمشتركي ميزان بلس (Plus) فقط." },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const text = String(body?.text || "").trim();

    if (!text) {
      return NextResponse.json({ error: "اكتب المعاملة المالية أولاً (مثال: صرفت 250 جنيه غدا)." }, { status: 400 });
    }

    const prompt = `حلل الجملة المالية التالية وأرجع JSON فقط بدون أي نص إضافي بالشكل التالي:
{"type":"expense" | "income","amount":number,"category":string,"note":string,"wallet":string}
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
      parsed = { type: "expense", amount: 0, category: "عام", note: text, wallet: "كاش" };
    }

    await admin
      .from("profiles")
      .update({ ai_requests_used: usedCount + 1 })
      .eq("id", user.id);

    return NextResponse.json({
      parsed,
      aiRequestsUsed: usedCount + 1,
      plan: currentPlan,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "حدث خطأ أثناء تحليل النص." },
      { status: 500 }
    );
  }
}
