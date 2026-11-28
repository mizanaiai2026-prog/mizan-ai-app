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
        { error: check.reason || "الإدخال السريع ومسح الفواتير متاحان لمشتركي ميزان بلس (Plus) فقط." },
        { status: 403 }
      );
    }

    const usedCount = Number(profile?.ai_requests_used) || 0;
    const body = await req.json().catch(() => ({}));
    const text = String(body?.text || "").trim();
    const imageBase64 = body?.imageBase64 ? String(body.imageBase64) : null;
    const imageMimeType = body?.imageMimeType ? String(body.imageMimeType) : null;

    if (!text && !imageBase64) {
      return NextResponse.json({ error: "اكتب المعاملة المالية أو ارفع صورة فاتورة أولاً." }, { status: 400 });
    }

    const prompt = `حلل النص المالي أو صورة الفاتورة التالية واستخرج كل المعاملات الموجودة (حتى لو كانت جملة واحدة تحتوي على عدة معاملات مختلفة مثل: دفعت 200 بنزين و 450 سوبر ماركت و 80 قهوة).
أرجع JSON فقط بدون أي نص إضافي بالشكل التالي:
{"items":[{"type":"expense" | "income","amount":number,"category":"أكل وشرب" | "مواصلات" | "فواتير وإنترنت" | "سكن وإيجار" | "تعليم وتطوير" | "صحة وعلاج" | "تسوق وملابس" | "ترفيه وقهوة" | "أقساط وديون" | "مرتب شهري" | "عمل حر ومشاريع" | "أخرى","note":string}]}
النص: ${text || "استخرج الإجمالي أو البنود من صورة الفاتورة المرفقة"}`;

    const { text: rawText } = await callGeminiWithFallback({
      apiKey,
      prompt,
      jsonMode: true,
      inlineImage: imageBase64 && imageMimeType ? { data: imageBase64, mimeType: imageMimeType } : null,
    });

    let items: any[] = [];
    try {
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed?.items)) {
        items = parsed.items;
      } else if (Array.isArray(parsed)) {
        items = parsed;
      } else if (parsed?.amount) {
        items = [parsed];
      }
    } catch {
      items = [];
    }

    const cleanItems = items
      .filter((it) => Number(it?.amount) > 0)
      .map((it) => ({
        type: it.type === "income" ? "income" : "expense",
        amount: Number(it.amount),
        category: String(it.category || "أخرى"),
        note: String(it.note || text || "فاتورة"),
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
    return NextResponse.json({ error: err?.message || "تعذر تحليل النص أو الفاتورة حالياً." }, { status: 500 });
  }
}
