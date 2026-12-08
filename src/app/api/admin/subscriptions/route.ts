import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPlanExpired } from "@/lib/plan-limits";

export const dynamic = "force-dynamic";

async function verifyAdmin(req?: Request) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { error: "مفتاح SUPABASE_SERVICE_ROLE_KEY غير موجود في إعدادات Vercel", status: 500 };
  }

  const user = await getAuthenticatedUser(req);

  if (!user) {
    return { error: "يرجى تسجيل الدخول أولاً", status: 401 };
  }

  const admin = createAdminClient();
  const { data: me, error: meError } = await admin
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .single();

  if (meError) {
    return { error: `خطأ في قراءة جدول profiles: ${meError.message}`, status: 500 };
  }

  if (me?.role !== "admin") {
    return { error: `الحساب (${user.email}) ليس حساب مسؤول (Super Admin).`, status: 403 };
  }

  return { admin, user, me };
}

async function logAdminAudit(
  admin: any,
  adminUser: any,
  action: string,
  target: string,
  reason = ""
) {
  try {
    await admin.from("admin_audit_logs").insert({
      admin_id: adminUser?.id || null,
      admin_email: adminUser?.email || "",
      action,
      target,
      reason,
    });
  } catch {
    // Table is optional prior to running supabase-v16-google-play-and-redesign.sql
  }
}

export async function GET(req: Request) {
  try {
    const auth = await verifyAdmin(req);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { admin } = auth;
    const [
      { data: payments },
      { data: usersRaw },
      { data: promos },
      { data: settingsRow },
      auditRes,
    ] = await Promise.all([
      admin.from("manual_payments").select("*").order("created_at", { ascending: false }),
      admin.from("profiles").select("*").order("created_at", { ascending: false }),
      admin.from("promo_codes").select("*").order("created_at", { ascending: false }),
      admin.from("app_settings").select("*").eq("id", "global").maybeSingle(),
      admin
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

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
      adminProfile: {
        id: auth.user.id,
        email: auth.user.email || auth.me?.email || "",
        full_name: auth.me?.full_name || "مسؤول النظام",
      },
      payments: payments || [],
      users,
      promos: promos || [],
      auditLogs: auditRes?.data || [],
      settings: settingsRow || {
        plus_monthly_price: 79,
        plus_yearly_price: 599,
        plus_lifetime_price: 1499,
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
    const auth = await verifyAdmin(req);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { admin, user: adminUser } = auth;
    const body = await req.json();
    const action: string = body?.action || "update_plan";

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
      await logAdminAudit(admin, adminUser, `تحديث حالة حساب (${status})`, targetId, reason);
      return NextResponse.json({ ok: true });
    }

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
      await logAdminAudit(admin, adminUser, "حذف حساب عميل نهائياً", targetId, String(body?.reason || ""));
      return NextResponse.json({ ok: true });
    }

    const paymentId: string | undefined = body?.paymentId;
    let userId: string | undefined = body?.userId;
    const identifier: string = String(body?.identifier || "").trim();
    const adminNote: string = String(body?.note || "").trim();
    const status: "approved" | "rejected" = body?.status || "approved";
    const billingCycle: "free" | "monthly" | "yearly" | "lifetime" =
      body?.billingCycle || (body?.plan === "free" ? "free" : "monthly");

    // Allow Admin to directly convert/grant ANY account by email or user_code (MZ-XXXXX) without Play Store
    let targetEmail = "";
    if (!userId && identifier) {
      const { data: foundUser } = await admin
        .from("profiles")
        .select("id, email, user_code")
        .or(`email.ilike.${identifier},user_code.ilike.${identifier}`)
        .maybeSingle();

      if (!foundUser) {
        return NextResponse.json(
          { error: `لم يتم العثور على حساب بالمعرّف أو البريد (${identifier})` },
          { status: 404 }
        );
      }
      userId = foundUser.id;
      targetEmail = foundUser.email || identifier;
    } else if (userId) {
      const { data: foundById } = await admin
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .maybeSingle();
      targetEmail = foundById?.email || "";
    }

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
      const planSource = billingCycle === "free" ? "free" : "admin_grant";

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

      const baseUpdate = {
        plan,
        plan_expires_at: planExpiresAt,
        plan_billing_cycle: cycleToSave,
        updated_at: new Date().toISOString(),
      };

      let { error: profErr } = await admin
        .from("profiles")
        .update({ ...baseUpdate, plan_source: planSource })
        .eq("id", userId);

      if (profErr) {
        const retry = await admin.from("profiles").update(baseUpdate).eq("id", userId);
        profErr = retry.error;
      }

      if (profErr) {
        return NextResponse.json({ error: `فشل تحديث الباقة: ${profErr.message}` }, { status: 500 });
      }

      // Record direct admin grant in subscription history so Admin can audit it anytime
      if (!paymentId) {
        const recordPayload = {
          user_id: userId,
          user_email: targetEmail,
          plan,
          method: billingCycle === "free" ? "تحويل إداري إلى Free" : "منح إداري مباشر (Admin Override)",
          amount: 0,
          status: "approved",
          billing_cycle: cycleToSave,
          reference_number: adminNote || `ADMIN-${cycleToSave.toUpperCase()}`,
          admin_note: adminNote,
        };
        const { error: recErr } = await admin.from("manual_payments").insert(recordPayload);
        if (recErr) {
          await admin.from("manual_payments").insert({
            user_id: userId,
            user_email: targetEmail,
            plan,
            method: billingCycle === "free" ? "تحويل إداري إلى Free" : "منح إداري مباشر (Admin Override)",
            amount: 0,
            status: "approved",
            reference_number: adminNote || `ADMIN-${cycleToSave.toUpperCase()}`,
          });
        }
      }

      await logAdminAudit(
        admin,
        adminUser,
        `تحويل باقة عميل إلى (${cycleToSave})`,
        targetEmail || userId,
        adminNote || "منح إداري مباشر بدون متجر بلاي"
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Error" }, { status: 500 });
  }
}
