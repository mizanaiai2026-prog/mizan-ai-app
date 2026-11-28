import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const admin = createAdminClient();

    // منع الأدمن الوحيد من مسح حسابه بالخطأ من هنا
    const { data: prof } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (prof?.role === "admin") {
      return NextResponse.json(
        { error: "لا يمكن حذف حساب الأدمن من إعدادات التطبيق حفاظاً على النظام." },
        { status: 403 }
      );
    }

    await admin.from("profiles").delete().eq("id", user.id);
    const { error: delAuthErr } = await admin.auth.admin.deleteUser(user.id);

    if (delAuthErr) {
      return NextResponse.json({ error: `تعذر حذف الحساب: ${delAuthErr.message}` }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}
