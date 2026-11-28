import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function addDays(currentExpires: string | null | undefined, days: number): string {
  const base =
    currentExpires && new Date(currentExpires).getTime() > Date.now()
      ? new Date(currentExpires).getTime()
      : Date.now();
  return new Date(base + days * 24 * 60 * 60 * 1000).toISOString();
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const code = String(body?.code || "").trim().toUpperCase();
    if (!code) return NextResponse.json({ error: "أدخل كود الدعوة أولاً." }, { status: 400 });

    const admin = createAdminClient();
    const [{ data: me }, { data: settings }] = await Promise.all([
      admin.from("profiles").select("id, referral_code, referred_by, plan, plan_expires_at, plan_billing_cycle").eq("id", user.id).single(),
      admin.from("app_settings").select("referrals_enabled, referral_reward_days").eq("id", "global").maybeSingle(),
    ]);

    if (settings && settings.referrals_enabled === false) {
      return NextResponse.json({ error: "نظام الدعوات متوقف حالياً من الإدارة." }, { status: 403 });
    }

    const rewardDays = Math.max(1, Number(settings?.referral_reward_days) || 7);

    if (!me) return NextResponse.json({ error: "الحساب غير موجود." }, { status: 404 });
    if (me.referred_by) return NextResponse.json({ error: "لقد استخدمت كود دعوة مسبقاً." }, { status: 400 });
    if (me.referral_code?.toUpperCase() === code) return NextResponse.json({ error: "لا يمكنك استخدام كود الدعوة الخاص بك." }, { status: 400 });

    const { data: referrer } = await admin
      .from("profiles")
      .select("id, plan, plan_expires_at, plan_billing_cycle, referrals_count")
      .or(`referral_code.eq.${code},user_code.eq.${code}`)
      .maybeSingle();

    if (!referrer || referrer.id === user.id) {
      return NextResponse.json({ error: "كود الدعوة غير صحيح." }, { status: 404 });
    }

    const myUpdate: Record<string, any> = { referred_by: referrer.id };
    if (me.plan_billing_cycle !== "lifetime") {
      myUpdate.plan = "plus";
      myUpdate.plan_billing_cycle = "monthly";
      myUpdate.plan_expires_at = addDays(me.plan_expires_at, rewardDays);
    }
    await admin.from("profiles").update(myUpdate).eq("id", user.id);

    const refUpdate: Record<string, any> = { referrals_count: (Number(referrer.referrals_count) || 0) + 1 };
    if (referrer.plan_billing_cycle !== "lifetime") {
      refUpdate.plan = "plus";
      refUpdate.plan_billing_cycle = "monthly";
      refUpdate.plan_expires_at = addDays(referrer.plan_expires_at, rewardDays);
    }
    await admin.from("profiles").update(refUpdate).eq("id", referrer.id);

    return NextResponse.json({
      ok: true,
      message: `تم تفعيل كود الدعوة بنجاح! حصلت أنت وصديقك على ${rewardDays} أيام ميزان بلس مجاناً.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
