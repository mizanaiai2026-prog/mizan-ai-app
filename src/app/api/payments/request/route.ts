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

    if (!user) {
      return NextResponse.json({ error: "يرجى تسجيل الدخول أولاً." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const method = String(body?.method || "Google Play (اختبار APK)");
    const referenceNumber = String(body?.referenceNumber || `TEST-${Date.now().toString().slice(-6)}`);
    const amount = Number(body?.amount) || 99;

    const admin = createAdminClient();
    const { error } = await admin.from("manual_payments").insert({
      user_id: user.id,
      user_email: user.email || "",
      plan: "plus",
      method,
      amount,
      reference_number: referenceNumber,
      status: "pending",
    });

    if (error) {
      return NextResponse.json({ error: `تعذر تسجيل الطلب: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "حدث خطأ في السيرفر." }, { status: 500 });
  }
}
