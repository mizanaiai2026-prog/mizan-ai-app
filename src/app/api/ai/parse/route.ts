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
        { error: isEn ? "AI service is temporarily disabled." : "خدمة الذكاء الاصطناعي متوقفة مؤقتاً من الإدارة." },
        { status: 503 }
      );
    }

    if (isAccountBlocked(profile?.account_status, profile?.suspended_until).blocked) {
      return NextResponse.json(
        { error: isEn ? "Account suspended or banned." : "حسابك موقوف أو محظور." },
        { status: 403 }
      );
    }

    const check = canUseAi(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle);
    if (!check.allowed) {
      return NextResponse.json(
        { error: isEn ? "Smart AI Entry & Receipt OCR are Mizan Plus features." : check.reason },
        { status: 403 }
      );
    }

    const usedCount = Number(profile?.ai_requests_used) || 0;
    const text = String(body?.text || "").trim();
    const imageBase64 = body?.imageBase64 ? String(body.imageBase64) : null;
    const imageMimeType = body?.imageMimeType ? String(body.imageMimeType) : null;

    if (!text && !imageBase64) {
      return NextResponse.json(
        { error: isEn ? "Type a transaction or upload a receipt first." : "اكتب المعاملة المالية أو ارفع صورة فاتورة أولاً." },
        { status: 400 }
      );
    }

    const prompt = `Extract all financial transactions from the user's input text (which may be in English or Arabic and may contain multiple items) or attached receipt image.
Return STRICT JSON only with this exact schema:
{"items":[{"type":"expense" | "income","amount":number,"category":"أكل وشرب" | "مواصلات" | "فواتير وإنترنت" | "سكن وإيجار" | "تعليم وتطوير" | "صحة وعلاج" | "تسوق وملابس" | "ترفيه وقهوة" | "أقساط وديون" | "مرتب شهري" | "عمل حر ومشاريع" | "أخرى","note":string}]}
IMPORTANT:
- Always map "category" to one of the exact Arabic category IDs listed above (the app translates it automatically to English/Arabic).
- Write "note" in ${isEn ? "English" : "Arabic"}.
Input: ${text || "Extract total or items from the attached receipt image"}`;

    const { text: rawText } = await callGeminiWithFallback({
      apiKey,
      prompt,
      jsonMode: true,
      inlineImage: imageBase64 && imageMimeType ? { data: imageBase64, mimeType: imageMimeType } : null,
    });

    let items: any[] = [];
    try {
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed?.items)) items = parsed.items;
      else if (Array.isArray(parsed)) items = parsed;
      else if (parsed?.amount) items = [parsed];
    } catch {
      items = [];
    }

    const cleanItems = items
      .filter((it) => Number(it?.amount) > 0)
      .map((it) => ({
        type: it.type === "income" ? "income" : "expense",
        amount: Number(it.amount),
        category: String(it.category || "أخرى"),
        note: String(it.note || text || (isEn ? "Receipt" : "فاتورة")),
      }));

    await admin
      .from("profiles")
      .update({ ai_requests_used: usedCount + 1 })
      .eq("id", user.id);

    return NextResponse.json({
      items: cleanItems,
      parsed: cleanItems[0] || null,
      aiRequestsUsed: usedCount + 1,
      plan: normalizePlan(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Could not analyze input right now." }, { status: 500 });
  }
}
