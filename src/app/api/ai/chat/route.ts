import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { canUseAi, isAccountBlocked, normalizePlan } from "@/lib/plan-limits";
import { callGeminiWithFallback } from "@/lib/gemini";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is not configured." }, { status: 500 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const lang = body?.lang === "en" ? "en" : "ar";
    const isEn = lang === "en";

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
      return NextResponse.json(
        { error: isEn ? "AI service is temporarily disabled by admin." : "خدمة الذكاء الاصطناعي متوقفة مؤقتاً من الإدارة." },
        { status: 503 }
      );
    }

    if (isAccountBlocked(profile?.account_status, profile?.suspended_until).blocked) {
      return NextResponse.json(
        { error: isEn ? "Your account is suspended or banned." : "حسابك موقوف أو محظور." },
        { status: 403 }
      );
    }

    const check = canUseAi(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle);
    if (!check.allowed) {
      return NextResponse.json(
        { error: isEn ? "AI Financial Advisor is available for Mizan Plus subscribers only." : check.reason },
        { status: 403 }
      );
    }

    const usedCount = Number(profile?.ai_requests_used) || 0;
    const prompt = String(body?.prompt || body?.message || "").trim();
    const contextData = body?.context || null;

    if (!prompt) {
      return NextResponse.json(
        { error: isEn ? "Please enter your question first." : "يرجى إدخال سؤالك أولاً." },
        { status: 400 }
      );
    }

    const systemInstruction = isEn
      ? "You are Mizan AI, a sharp, concise personal finance assistant. Respond STRICTLY in clear, natural English using the user's real financial numbers. Keep advice practical and easy to read."
      : "أنت مساعد مالي ذكي لتطبيق ميزان AI. أجب باللغة العربية بوضوح واختصار وعملي بناءً على بيانات المستخدم المالية.";

    const fullPrompt = contextData
      ? `${systemInstruction}\n\nUser Financial Summary:\n${JSON.stringify(contextData)}\n\nUser Question:\n${prompt}`
      : `${systemInstruction}\n\nUser Question:\n${prompt}`;

    const { text: reply, modelUsed } = await callGeminiWithFallback({
      apiKey,
      prompt: fullPrompt,
      jsonMode: false,
    });

    await admin
      .from("profiles")
      .update({ ai_requests_used: usedCount + 1 })
      .eq("id", user.id);

    return NextResponse.json({
      reply,
      modelUsed,
      aiRequestsUsed: usedCount + 1,
      plan: normalizePlan(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "AI service temporarily unavailable." }, { status: 500 });
  }
}
