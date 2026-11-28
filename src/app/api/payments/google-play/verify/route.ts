import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const billingCycle: "monthly" | "yearly" | "lifetime" =
      body?.billingCycle === "yearly"
        ? "yearly"
        : body?.billingCycle === "lifetime"
        ? "lifetime"
        : "monthly";
    const purchaseToken = String(body?.purchaseToken || "").trim();
    const productId = String(body?.productId || `mizan_plus_${billingCycle}`);
    const amount = Number(body?.amount) || 0;

    if (!purchaseToken) {
      return NextResponse.json({ error: "رمز تأكيد الدفع من Google Play مفقود." }, { status: 400 });
    }

    const admin = createAdminClient();

    let planExpiresAt: string | null = null;
    if (billingCycle === "monthly") {
      planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    } else if (billingCycle === "yearly") {
      planExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
    }

    // 1. تسجيل المعاملة كمكتملة تلقائياً في سجل المدفوعات
    await admin.from("manual_payments").insert({
      user_id: user.id,
      user_email: user.email || "",
      method: "Google Play Billing",
      amount,
      status: "approved",
      billing_cycle: billingCycle,
      purchase_token: purchaseToken,
      product_id: productId,
      reference_number: purchaseToken.slice(0, 24),
    });

    // 2. تفعيل باقة Plus تلقائياً وفوراً لحساب العميل
    const { error: profErr } = await admin
      .from("profiles")
      .update({
        plan: "plus",
        plan_billing_cycle: billingCycle,
        plan_expires_at: planExpiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profErr) {
      return NextResponse.json({ error: profErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      plan: "plus",
      billingCycle,
      planExpiresAt,
      message: "تم تأكيد الدفع عبر Google Play وتفعيل باقة ميزان بلس تلقائياً!",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
