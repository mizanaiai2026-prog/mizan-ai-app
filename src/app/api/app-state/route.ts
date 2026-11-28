import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanExpired, isAccountBlocked, normalizePlan } from "@/lib/plan-limits";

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
    const [{ data: existingProfile, error: profErr }, { data: settingsRow }, { data: allNotifs }] =
      await Promise.all([
        admin
          .from("profiles")
          .select(
            "id, user_code, referral_code, referred_by, referrals_count, email, full_name, country, age, gender, role, plan, plan_expires_at, plan_billing_cycle, account_status, suspended_until, ban_reason, ai_requests_used, accepted_terms_at, avatar_url, app_data"
          )
          .eq("id", user.id)
          .maybeSingle(),
        admin.from("app_settings").select("*").eq("id", "global").maybeSingle(),
        admin
          .from("user_notifications")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

    if (profErr) {
      return NextResponse.json({ error: profErr.message }, { status: 500 });
    }

    let profile = existingProfile;
    if (!profile) {
      const generatedCode = `MZ-${Math.floor(10000 + Math.random() * 89999)}`;
      const { data: created } = await admin
        .from("profiles")
        .insert({
          id: user.id,
          user_code: generatedCode,
          referral_code: generatedCode,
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

    const updates: Record<string, any> = {};
    if (!profile.user_code) {
      const code = `MZ-${Math.floor(10000 + Math.random() * 89999)}`;
      profile.user_code = code;
      updates.user_code = code;
    }
    if (!profile.referral_code) {
      profile.referral_code = profile.user_code;
      updates.referral_code = profile.user_code;
    }

    if (isPlanExpired(profile.plan, profile.plan_expires_at, profile.plan_billing_cycle)) {
      profile.plan = "free";
      profile.plan_expires_at = null;
      profile.plan_billing_cycle = "free";
      updates.plan = "free";
      updates.plan_expires_at = null;
      updates.plan_billing_cycle = "free";
    }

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

    const effectivePlan = normalizePlan(profile.plan, profile.plan_expires_at, profile.plan_billing_cycle);

    // فلترة الإشعارات والعروض والإعلانات الموجهة لهذا المستخدم + التحقق من وقت البداية والنهاية المحدد من الإدارة
    const nowMs = Date.now();
    const notifications = (allNotifs || []).filter((n: any) => {
      if (n.starts_at && new Date(n.starts_at).getTime() > nowMs) return false;
      if (n.ends_at && new Date(n.ends_at).getTime() < nowMs) return false;
      if (n.target_scope === "all") return true;
      if (n.target_scope === "free" && effectivePlan === "free") return true;
      if (n.target_scope === "plus" && effectivePlan === "plus") return true;
      if (n.target_scope === "user" && n.target_user_id === user.id) return true;
      return false;
    });

    const globalSettings = settingsRow || {
      plus_monthly_price: 99,
      plus_yearly_price: 999,
      plus_lifetime_price: 2499,
      maintenance_mode: false,
      maintenance_message: "التطبيق تحت الصيانة حالياً، سنعود قريباً.",
      announcement_text: "",
      ads_enabled_global: true,
      ai_enabled_global: true,
      referrals_enabled: true,
      live_rates_enabled: true,
      allow_new_signups: true,
      support_contact: "support@mizan-ai.app",
      min_app_version: "1.0.0",
    };

    return NextResponse.json({
      profile: {
        id: profile.id,
        user_code: profile.user_code,
        referral_code: profile.referral_code,
        referred_by: profile.referred_by || null,
        referrals_count: Number(profile.referrals_count) || 0,
        email: profile.email || user.email || "",
        full_name: profile.full_name || "مستخدم ميزان",
        country: profile.country || "",
        age: profile.age ?? null,
        gender: profile.gender || "",
        role: profile.role || "user",
        plan: profile.plan || "free",
        plan_expires_at: profile.plan_expires_at || null,
        plan_billing_cycle: profile.plan_billing_cycle || (profile.plan === "plus" ? "lifetime" : "free"),
        account_status: profile.account_status || "active",
        suspended_until: profile.suspended_until || null,
        ban_reason: profile.ban_reason || "",
        ai_requests_used: Number(profile.ai_requests_used) || 0,
        accepted_terms_at: profile.accepted_terms_at || null,
        avatar_url: profile.avatar_url || "",
      },
      appData: profile.app_data || {},
      globalSettings,
      notifications,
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
    const updatePayload: Record<string, any> = {
      app_data: appData,
      updated_at: new Date().toISOString(),
    };

    if (body?.fullName !== undefined) updatePayload.full_name = String(body.fullName).trim();
    if (body?.country !== undefined) updatePayload.country = String(body.country).trim();
    if (body?.gender !== undefined) updatePayload.gender = String(body.gender).trim();
    if (body?.avatarUrl !== undefined) updatePayload.avatar_url = String(body.avatarUrl);
    if (body?.age !== undefined) {
      const a = Number(body.age);
      updatePayload.age = a > 0 && a < 120 ? a : null;
    }

    const { error } = await admin.from("profiles").update(updatePayload).eq("id", user.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
