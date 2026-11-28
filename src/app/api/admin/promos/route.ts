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

export async function POST(req: Request) {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await req.json().catch(() => ({}));
    const code = String(body?.code || "").trim().toUpperCase().replace(/\s+/g, "");
    const reward_type = body?.reward_type === "discount_percent" ? "discount_percent" : "activate_plus";
    const discount_percent = Math.min(100, Math.max(0, Number(body?.discount_percent) || 0));
    const duration_days = Number.isFinite(Number(body?.duration_days)) ? Number(body?.duration_days) : 30;
    const max_uses = Math.max(1, Number(body?.max_uses) || 100);

    if (!code || code.length < 3) {
      return NextResponse.json({ error: "أدخل كود مكون من 3 أحرف أو أرقام على الأقل." }, { status: 400 });
    }

    const { error } = await auth.admin.from("promo_codes").insert({
      code,
      reward_type,
      discount_percent: reward_type === "discount_percent" ? discount_percent : 0,
      duration_days: reward_type === "activate_plus" ? duration_days : 30,
      max_uses,
      used_count: 0,
      is_active: true,
    });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "هذا الكود موجود بالفعل، اختر اسماً آخر." }, { status: 409 });
      }
      return NextResponse.json({ error: `فشل إنشاء الكود: ${error.message}` }, { status: 500 });
    }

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
    const { error } = await auth.admin
      .from("promo_codes")
      .update({ is_active: Boolean(is_active) })
      .eq("id", id);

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
    const { error } = await auth.admin.from("promo_codes").delete().eq("id", id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
