import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (me?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();

    const corePayload: Record<string, any> = {
      id: "global",
      plus_monthly_price: Number(body?.plus_monthly_price) || 79,
      plus_yearly_price: Number(body?.plus_yearly_price) || 599,
      plus_lifetime_price: Number(body?.plus_lifetime_price) || 1499,
      maintenance_mode: Boolean(body?.maintenance_mode),
      maintenance_message: String(body?.maintenance_message || "التطبيق تحت الصيانة حالياً، سنعود قريباً."),
      announcement_text: String(body?.announcement_text || ""),
      ads_enabled_global: Boolean(body?.ads_enabled_global),
      ai_enabled_global: Boolean(body?.ai_enabled_global),
      referrals_enabled: body?.referrals_enabled !== false,
      referral_reward_days: Math.max(1, Number(body?.referral_reward_days) || 7),
      live_rates_enabled: body?.live_rates_enabled !== false,
      allow_new_signups: body?.allow_new_signups !== false,
      force_update_enabled: Boolean(body?.force_update_enabled),
      force_update_url: String(body?.force_update_url || "").trim(),
      force_sync_message: String(body?.force_sync_message || "").trim(),
      default_currency: String(body?.default_currency || "EGP"),
      privacy_policy_url: String(body?.privacy_policy_url || "").trim(),
      terms_url: String(body?.terms_url || "").trim(),
      support_contact: String(body?.support_contact || "support@mizan-ai.app"),
      support_whatsapp: String(body?.support_whatsapp || "").trim(),
      min_app_version: String(body?.min_app_version || "1.0.0"),
      feature_flags:
        body?.feature_flags && typeof body.feature_flags === "object"
          ? body.feature_flags
          : undefined,
      config_version: Date.now(),
      updated_at: new Date().toISOString(),
    };

    const extendedPayload: Record<string, any> = {
      ...corePayload,
      ads_banner_enabled: body?.ads_banner_enabled !== false,
      ads_banner_placement: String(body?.ads_banner_placement || "all"),
      ads_interstitial_enabled: body?.ads_interstitial_enabled !== false,
      ads_interstitial_interval_min: Math.max(1, Number(body?.ads_interstitial_interval_min) || 5),
      admob_banner_id: String(body?.admob_banner_id || "").trim(),
      admob_interstitial_id: String(body?.admob_interstitial_id || "").trim(),
      privacy_policy_text: String(body?.privacy_policy_text || ""),
      privacy_policy_version: Math.max(1, Number(body?.privacy_policy_version) || 1),
      subscription_presets: Array.isArray(body?.subscription_presets)
        ? body.subscription_presets
        : [],
    };

    let { error } = await admin
      .from("app_settings")
      .upsert(extendedPayload, { onConflict: "id" });

    // Graceful fallback if supabase-v16-google-play-and-redesign.sql hasn't been run yet
    if (error) {
      const retry = await admin.from("app_settings").upsert(corePayload, { onConflict: "id" });
      error = retry.error;
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    try {
      await admin.from("admin_audit_logs").insert({
        admin_id: user.id,
        admin_email: user.email || "",
        action: "تحديث إعدادات النظام",
        target: "global",
        reason: body?.maintenance_mode
          ? `صيانة: ${corePayload.maintenance_message}`
          : "حفظ ومزامنة إعدادات التطبيق",
      });
    } catch {
      // Optional prior to v16 SQL
    }

    return NextResponse.json({ ok: true, settings: extendedPayload });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
