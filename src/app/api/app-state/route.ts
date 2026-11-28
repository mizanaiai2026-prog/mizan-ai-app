import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanExpired, isAccountBlocked } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    const [{ data: existingProfile, error: profErr }, { data: settingsRow }] = await Promise.all([
      admin
        .from("profiles")
        .select(
          "id, email, full_name, role, plan, plan_expires_at, plan_billing_cycle, account_status, suspended_until, ban_reason, ai_requests_used, app_data"
        )
        .eq("id", user.id)
        .maybeSingle(),
      admin.from("app_settings").select("*").eq("id", "global").maybeSingle(),
    ]);

    if (profErr) {
      return NextResponse.json({ error: profErr.message }, { status: 500 });
    }

    let profile = existingProfile;

    // إنشاء البروفايل تلقائياً إن لم يكن موجوداً
    if (!profile) {
      const { data: created } = await admin
        .from("profiles")
        .insert({
          id: user.id,
          email: user.email || "",
          full_name: user.user_metadata?.full_name || "مستخدم ميزان",
          role: "user",
          plan: "free",
          plan_billing_cycle: "free",
          account_status: "active",
          app_data: {},
        })
        .select("*")
        .single();
      profile = created;
    }

    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    // التحقق التلقائي من انتهاء مدة الاشتراك وتحويله إلى Free تلقائياً في قاعدة البيانات
    const updates: Record<string, any> = {};
    if (isPlanExpired(profile.plan, profile.plan_expires_at, profile.plan_billing_cycle)) {
      profile.plan = "free";
      profile.plan_expires_at = null;
      profile.plan_billing_cycle = "free";
      updates.plan = "free";
      updates.plan_expires_at = null;
      updates.plan_billing_cycle = "free";
    }

    // التحقق التلقائي من انتهاء الإيقاف المؤقت وفك الإيقاف تلقائياً
    const blockCheck = isAccountBlocked(profile.account_status, profile.suspended_until);
    if (profile.account_status === "suspended" && !blockCheck.blocked) {
      profile.account_status = "active";
      profile.suspended_until = null;
      profile.ban_reason = "";
      updates.account_status = "active";
      updates.suspended_until = null;
      updates.ban_reason = "";
    }

    if (Object.keys(updates).length > 0) {
      await admin.from("profiles").update(updates).eq("id", user.id);
    }

    const globalSettings = settingsRow || {
      plus_monthly_price: 99,
      plus_yearly_price: 999,
      plus_lifetime_price: 2499,
      maintenance_mode: false,
      maintenance_message: "التطبيق تحت الصيانة حالياً، سنعود قريباً.",
      announcement_text: "",
      ads_enabled_global: true,
      ai_enabled_global: true,
      support_contact: "support@mizan-ai.app",
      min_app_version: "1.0.0",
    };

    return NextResponse.json({
      profile: {
        id: profile.id,
        email: profile.email || user.email || "",
        full_name: profile.full_name || "مستخدم ميزان",
        role: profile.role || "user",
        plan: profile.plan || "free",
        plan_expires_at: profile.plan_expires_at || null,
        plan_billing_cycle: profile.plan_billing_cycle || (profile.plan === "plus" ? "lifetime" : "free"),
        account_status: profile.account_status || "active",
        suspended_until: profile.suspended_until || null,
        ban_reason: profile.ban_reason || "",
        ai_requests_used: Number(profile.ai_requests_used) || 0,
      },
      appData: profile.app_data || {},
      globalSettings,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: current } = await admin
      .from("profiles")
      .select("account_status, suspended_until")
      .eq("id", user.id)
      .single();

    if (isAccountBlocked(current?.account_status, current?.suspended_until).blocked) {
      return NextResponse.json({ error: "الحساب موقوف أو محظور." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const appData = body?.appData || {};
    const fullName = body?.fullName ? String(body.fullName).trim() : undefined;

    const updatePayload: Record<string, any> = {
      app_data: appData,
      updated_at: new Date().toISOString(),
    };
    if (fullName) {
      updatePayload.full_name = fullName;
    }

    const { error } = await admin
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
