import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePlan } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: "مفتاح SUPABASE_SERVICE_ROLE_KEY غير موجود في إعدادات Vercel" },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: me, error: meError } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (meError) {
      return NextResponse.json(
        { error: `خطأ في قراءة جدول profiles: ${meError.message}` },
        { status: 500 }
      );
    }

    if (me?.role !== "admin") {
      return NextResponse.json(
        { error: `الحساب (${user.email}) ليس أدمن. الدور الحالي: ${me?.role || "غير محدد"}` },
        { status: 403 }
      );
    }

    const { data: payments } = await admin
      .from("manual_payments")
      .select("*")
      .order("created_at", { ascending: false });

    const { data: users } = await admin
      .from("profiles")
      .select("id, email, full_name, plan, role, ai_requests_used, created_at")
      .order("created_at", { ascending: false });

    return NextResponse.json({ payments: payments || [], users: users || [] });
  } catch (err: any) {
    return NextResponse.json(
      { error: `خطأ في السيرفر: ${err?.message || "Unknown error"}` },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: "مفتاح SUPABASE_SERVICE_ROLE_KEY غير موجود في إعدادات Vercel" },
        { status: 500 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: me, error: roleErr } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (roleErr || me?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const paymentId: string | undefined = body?.paymentId;
    const userId: string | undefined = body?.userId;
    const plan = normalizePlan(body?.plan || "plus");
    const status: "approved" | "rejected" = body?.status || "approved";

    if (paymentId) {
      const { error: payErr } = await admin
        .from("manual_payments")
        .update({ status })
        .eq("id", paymentId);

      if (payErr) {
        return NextResponse.json(
          { error: `فشل تحديث حالة الطلب: ${payErr.message}` },
          { status: 500 }
        );
      }
    }

    if (status === "approved" && userId) {
      const { error: profErr } = await admin
        .from("profiles")
        .update({ plan })
        .eq("id", userId);

      if (profErr) {
        return NextResponse.json(
          { error: `فشل تحديث باقة المستخدم: ${profErr.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ ok: true, plan });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "حدث خطأ أثناء تنفيذ العملية" },
      { status: 500 }
    );
  }
}
