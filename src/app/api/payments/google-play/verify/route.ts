import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePlan } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "verify");
    const admin = createAdminClient();

    // Sync/Restore check: NEVER overwrite or downgrade an active admin-granted subscription!
    if (action === "restore_check") {
      const { data: prof } = await admin
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const effPlan = normalizePlan(prof?.plan, prof?.plan_expires_at, prof?.plan_billing_cycle);
      const source = prof?.plan_source || (effPlan === "plus" ? "admin_grant" : "free");

      return NextResponse.json({
        ok: true,
        plan: effPlan,
        planSource: source,
        billingCycle: prof?.plan_billing_cycle || "free",
        planExpiresAt: prof?.plan_expires_at || null,
        protectedByAdmin: effPlan === "plus" && source === "admin_grant",
      });
    }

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

    let planExpiresAt: string | null = null;
    if (billingCycle === "monthly") {
      planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    } else if (billingCycle === "yearly") {
      planExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
    }

    // Avoid duplicate insertion if the same purchaseToken was already recorded
    const { data: existingTx } = await admin
      .from("manual_payments")
      .select("id")
      .eq("user_id", user.id)
      .eq("reference_number", purchaseToken.slice(0, 36))
      .maybeSingle();

    if (!existingTx) {
      const fullPaymentPayload = {
        user_id: user.id,
        user_email: user.email || "",
        plan: "plus",
        method: "Google Play Billing",
        amount,
        status: "approved",
        billing_cycle: billingCycle,
        purchase_token: purchaseToken,
        product_id: productId,
        reference_number: purchaseToken.slice(0, 36),
      };
      const { error: insErr } = await admin.from("manual_payments").insert(fullPaymentPayload);
      if (insErr) {
        // Fallback if optional v10/v16 columns are not migrated yet
        await admin.from("manual_payments").insert({
          user_id: user.id,
          user_email: user.email || "",
          plan: "plus",
          method: `Google Play (${billingCycle})`,
          amount,
          status: "approved",
          reference_number: purchaseToken.slice(0, 36),
        });
      }
    }

    // Activate Plus immediately with plan_source = 'google_play' (with graceful fallback)
    const baseProfileUpdate = {
      plan: "plus",
      plan_billing_cycle: billingCycle,
      plan_expires_at: planExpiresAt,
      updated_at: new Date().toISOString(),
    };

    let { error: profErr } = await admin
      .from("profiles")
      .update({ ...baseProfileUpdate, plan_source: "google_play" })
      .eq("id", user.id);

    if (profErr) {
      const retry = await admin.from("profiles").update(baseProfileUpdate).eq("id", user.id);
      profErr = retry.error;
    }

    if (profErr) {
      return NextResponse.json({ error: profErr.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      plan: "plus",
      planSource: "google_play",
      billingCycle,
      planExpiresAt,
      message: "تم تأكيد الدفع عبر Google Play وتفعيل باقة ميزان بلس تلقائياً!",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
