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
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const admin = createAdminClient();
    const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (me?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const payload = {
      id: "global",
      plus_monthly_price: Number(body?.plus_monthly_price) || 99,
      plus_yearly_price: Number(body?.plus_yearly_price) || 999,
      plus_lifetime_price: Number(body?.plus_lifetime_price) || 2499,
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
      feature_flags: body?.feature_flags && typeof body.feature_flags === "object" ? body.feature_flags : undefined,
      config_version: Date.now(),
      updated_at: new Date().toISOString(),
    };

    const { error } = await admin.from("app_settings").upsert(payload, { onConflict: "id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true, settings: payload });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
