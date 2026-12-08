import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const code = String(body?.code || "").trim().toUpperCase();

    if (!code) {
      return NextResponse.json({ error: "يرجى إدخال كود الخصم أو التفعيل." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: promo, error: promoErr } = await admin
      .from("promo_codes")
      .select("*")
      .eq("code", code)
      .single();

    if (promoErr || !promo) {
      return NextResponse.json({ error: "الكود غير صحيح أو غير موجود." }, { status: 404 });
    }

    if (!promo.is_active) {
      return NextResponse.json({ error: "هذا الكود غير مفعل حالياً." }, { status: 400 });
    }

    if (promo.expires_at && new Date(promo.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "انتهت صلاحية هذا الكود." }, { status: 400 });
    }

    if (promo.used_count >= promo.max_uses) {
      return NextResponse.json({ error: "تم استهلاك الحد الأقصى لاستخدام هذا الكود." }, { status: 400 });
    }

    const { data: alreadyUsed } = await admin
      .from("promo_redemptions")
      .select("id")
      .eq("promo_id", promo.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (alreadyUsed) {
      return NextResponse.json({ error: "لقد استخدمت هذا الكود مسبقاً." }, { status: 400 });
    }

    if (promo.reward_type === "activate_plus") {
      const days = Number(promo.duration_days);
      const isLifetime = days <= 0;
      const expiresAt = isLifetime
        ? null
        : new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
      const billingCycle = isLifetime ? "lifetime" : days >= 360 ? "yearly" : "monthly";

      const basePromoUpdate = {
        plan: "plus",
        plan_expires_at: expiresAt,
        plan_billing_cycle: billingCycle,
      };
      const { error: promoProfErr } = await admin
        .from("profiles")
        .update({ ...basePromoUpdate, plan_source: "promo" })
        .eq("id", user.id);
      if (promoProfErr) {
        await admin.from("profiles").update(basePromoUpdate).eq("id", user.id);
      }

      await admin.from("promo_redemptions").insert({
        promo_id: promo.id,
        user_id: user.id,
        code: promo.code,
      });

      await admin
        .from("promo_codes")
        .update({ used_count: (promo.used_count || 0) + 1 })
        .eq("id", promo.id);

      return NextResponse.json({
        ok: true,
        rewardType: "activate_plus",
        message: isLifetime
          ? "تم تفعيل باقة ميزان بلس مدى الحياة بنجاح!"
          : `تم تفعيل باقة ميزان بلس (Plus) بنجاح لمدة ${days} يوم!`,
      });
    }

    return NextResponse.json({
      ok: true,
      rewardType: "discount_percent",
      discountPercent: promo.discount_percent,
      code: promo.code,
      message: `تم تطبيق خصم ${promo.discount_percent}% بنجاح على اشتراك Plus.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "حدث خطأ أثناء التحقق من الكود." },
      { status: 500 }
    );
  }
}
