import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanExpired } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

async function verifyAdmin() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { error: "مفتاح SUPABASE_SERVICE_ROLE_KEY غير موجود في إعدادات Vercel", status: 500 };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "يرجى تسجيل الدخول أولاً", status: 401 };
  }

  const admin = createAdminClient();
  const { data: me, error: meError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (meError) {
    return { error: `خطأ في قراءة جدول profiles: ${meError.message}`, status: 500 };
  }

  if (me?.role !== "admin") {
    return { error: `الحساب (${user.email}) ليس أدمن.`, status: 403 };
  }

  return { admin, user };
}

export async function GET() {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { admin } = auth;
    const [{ data: payments }, { data: usersRaw }, { data: promos }, { data: settingsRow }] =
      await Promise.all([
        admin.from("manual_payments").select("*").order("created_at", { ascending: false }),
        admin
          .from("profiles")
          .select(
            "id, email, full_name, plan, plan_expires_at, plan_billing_cycle, account_status, suspended_until, ban_reason, role, ai_requests_used, created_at"
          )
          .order("created_at", { ascending: false }),
        admin.from("promo_codes").select("*").order("created_at", { ascending: false }),
        admin.from("app_settings").select("*").eq("id", "global").maybeSingle(),
      ]);

    // تحويل تلقائي لأي مستخدم انتهت مدة اشتراكه إلى free عند قراءة اللوحة
    const users = await Promise.all(
      (usersRaw || []).map(async (u: any) => {
        if (isPlanExpired(u.plan, u.plan_expires_at, u.plan_billing_cycle)) {
          await admin
            .from("profiles")
            .update({ plan: "free", plan_expires_at: null, plan_billing_cycle: "free" })
            .eq("id", u.id);
          return { ...u, plan: "free", plan_expires_at: null, plan_billing_cycle: "free" };
        }
        return u;
      })
    );

    return NextResponse.json({
      payments: payments || [],
      users,
      promos: promos || [],
      settings: settingsRow || {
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
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await verifyAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { admin, user: adminUser } = auth;
    const body = await req.json();
    const action: string = body?.action || "update_plan";

    // 1. حظر أو إيقاف مؤقت أو فك الحظر
    if (action === "moderate_user") {
      const targetId = String(body?.userId || "");
      const status = body?.accountStatus as "active" | "suspended" | "banned";
      const suspendDays = Number(body?.suspendDays) || 7;
      const reason = String(body?.banReason || "").trim();

      if (!targetId) return NextResponse.json({ error: "userId مطلوب" }, { status: 400 });
      if (targetId === adminUser.id) {
        return NextResponse.json({ error: "لا يمكنك حظر أو إيقاف حسابك الشخصي." }, { status: 400 });
      }

      const suspendedUntil =
        status === "suspended"
          ? new Date(Date.now() + suspendDays * 24 * 60 * 60 * 1000).toISOString()
          : null;

      const { error } = await admin
        .from("profiles")
        .update({
          account_status: status,
          suspended_until: suspendedUntil,
          ban_reason: status === "active" ? "" : reason,
        })
        .eq("id", targetId);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    // 2. مسح حساب مستخدم نهائياً
    if (action === "delete_user") {
      const targetId = String(body?.userId || "");
      if (!targetId) return NextResponse.json({ error: "userId مطلوب" }, { status: 400 });
      if (targetId === adminUser.id) {
        return NextResponse.json({ error: "لا يمكنك مسح حسابك الشخصي." }, { status: 400 });
      }

      await admin.from("profiles").delete().eq("id", targetId);
      const { error: authDelErr } = await admin.auth.admin.deleteUser(targetId);
      if (authDelErr) {
        return NextResponse.json({ error: `فشل حذف الحساب: ${authDelErr.message}` }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    // 3. تغيير دور المستخدم (user / admin)
    if (action === "update_role") {
      const targetId = String(body?.userId || "");
      const role = body?.role === "admin" ? "admin" : "user";
      if (targetId === adminUser.id && role !== "admin") {
        return NextResponse.json({ error: "لا يمكنك سحب صلاحية الأدمن من حسابك." }, { status: 400 });
      }
      const { error } = await admin.from("profiles").update({ role }).eq("id", targetId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    // 4. تحديث الاشتراك أو قبول/رفض طلب ترقية (free / monthly / yearly / lifetime)
    const paymentId: string | undefined = body?.paymentId;
    const userId: string | undefined = body?.userId;
    const status: "approved" | "rejected" = body?.status || "approved";
    const billingCycle: "free" | "monthly" | "yearly" | "lifetime" =
      body?.billingCycle || (body?.plan === "free" ? "free" : "monthly");

    if (paymentId) {
      const { error: payErr } = await admin
        .from("manual_payments")
        .update({ status })
        .eq("id", paymentId);
      if (payErr) {
        return NextResponse.json({ error: `فشل تحديث الطلب: ${payErr.message}` }, { status: 500 });
      }
    }

    if (status === "approved" && userId) {
      let plan: "free" | "plus" = "plus";
      let planExpiresAt: string | null = null;
      let cycleToSave: string = billingCycle;

      if (billingCycle === "free") {
        plan = "free";
        planExpiresAt = null;
        cycleToSave = "free";
      } else if (billingCycle === "monthly") {
        plan = "plus";
        planExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      } else if (billingCycle === "yearly") {
        plan = "plus";
        planExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      } else if (billingCycle === "lifetime") {
        plan = "plus";
        planExpiresAt = null;
      }

      const { error: profErr } = await admin
        .from("profiles")
        .update({
          plan,
          plan_expires_at: planExpiresAt,
          plan_billing_cycle: cycleToSave,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (profErr) {
        return NextResponse.json({ error: `فشل تحديث الباقة: ${profErr.message}` }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Error" }, { status: 500 });
  }
}
