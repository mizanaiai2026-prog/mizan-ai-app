import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

async function verifyAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "يرجى تسجيل الدخول أولاً.", status: 401 };

  const admin = createAdminClient();
  const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") return { error: "صلاحية الأدمن مطلوبة.", status: 403 };
  return { admin };
}

export async function GET() {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { data, error } = await auth.admin
      .from("user_notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ notifications: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await req.json().catch(() => ({}));
    const title = String(body?.title || "").trim();
    const message = String(body?.message || "").trim();
    const type = ["notification", "offer", "ad"].includes(body?.type) ? body.type : "notification";
    const display_style = body?.display_style === "popup" ? "popup" : "banner";
    const target_scope = ["all", "free", "plus", "user"].includes(body?.target_scope) ? body.target_scope : "all";
    const targetIdentifier = String(body?.targetIdentifier || "").trim();
    const promo_code = String(body?.promo_code || "").trim().toUpperCase();
    const image_url = String(body?.image_url || "").trim();
    const cta_label = String(body?.cta_label || "").trim();
    const cta_url = String(body?.cta_url || "").trim();
    const action_tab = String(body?.action_tab || "").trim();
    const starts_at = body?.starts_at ? new Date(body.starts_at).toISOString() : null;
    const ends_at = body?.ends_at ? new Date(body.ends_at).toISOString() : null;
    const push_to_device = body?.push_to_device !== false;

    if (!title && !image_url) {
      return NextResponse.json({ error: "أدخل عنوان الإشعار أو ارفع صورة التصميم." }, { status: 400 });
    }

    let target_user_id: string | null = null;
    if (target_scope === "user") {
      if (!targetIdentifier) {
        return NextResponse.json({ error: "أدخل User ID (مثل MZ-10001) أو البريد الإلكتروني." }, { status: 400 });
      }
      const { data: targetUser } = await auth.admin
        .from("profiles")
        .select("id")
        .or(`user_code.ilike.${targetIdentifier},email.ilike.${targetIdentifier}`)
        .maybeSingle();

      if (!targetUser) {
        return NextResponse.json({ error: `لم يتم العثور على مستخدم: ${targetIdentifier}` }, { status: 404 });
      }
      target_user_id = targetUser.id;
    }

    const { error } = await auth.admin.from("user_notifications").insert({
      title: title || "عرض خاص من ميزان AI",
      message,
      type,
      display_style,
      target_scope,
      target_user_id,
      promo_code,
      image_url,
      cta_label,
      cta_url,
      action_tab,
      starts_at,
      ends_at,
      push_to_device,
      is_active: true,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { id, is_active } = await req.json();
    const { error } = await auth.admin.from("user_notifications").update({ is_active: Boolean(is_active) }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { id } = await req.json();
    const { error } = await auth.admin.from("user_notifications").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
