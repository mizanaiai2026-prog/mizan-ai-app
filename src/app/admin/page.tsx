"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Check,
  X,
  Users,
  CreditCard,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { normalizePlan } from "@/lib/plan-limits";

interface PaymentItem {
  id: string;
  user_id: string;
  user_email?: string;
  plan?: string;
  method?: string;
  amount?: number;
  reference_number?: string;
  status: string;
}

interface ProfileItem {
  id: string;
  email?: string;
  full_name?: string;
  role?: string;
  plan?: string;
  ai_requests_used?: number;
}

export default function AdminPage() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [users, setUsers] = useState<ProfileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/subscriptions", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error || `تعذر تحميل البيانات (${res.status})`);
        return;
      }

      setPayments(Array.isArray(data.payments) ? data.payments : []);
      setUsers(Array.isArray(data.users) ? data.users : []);
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء الاتصال بالسيرفر.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handlePaymentAction(p: PaymentItem, status: "approved" | "rejected") {
    setBusyId(p.id);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: p.id,
          userId: p.user_id,
          plan: "plus",
          status,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error || "فشل تحديث حالة الطلب.");
        return;
      }

      setNotice(
        status === "approved"
          ? `تم تفعيل باقة Plus لحساب ${p.user_email || p.user_id}.`
          : `تم رفض طلب ${p.user_email || p.user_id}.`
      );
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handlePlanChange(userId: string, newPlan: "free" | "plus") {
    setBusyId(userId);
    setNotice("");
    setError("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          plan: newPlan,
          status: "approved",
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error || "فشل تحديث باقة المستخدم.");
        return;
      }

      setNotice(`تم تغيير باقة المستخدم إلى ${newPlan === "plus" ? "Plus" : "Free"} بنجاح.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = payments.filter((p) => p.status === "pending").length;
  const totalAiUsage = users.reduce((sum, u) => sum + (Number(u.ai_requests_used) || 0), 0);

  return (
    <div dir="rtl" className="min-h-screen bg-[#0B0F19] text-slate-100 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#131A2A] p-5 rounded-2xl border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white">لوحة إدارة ميزان AI</h1>
              <p className="text-xs text-slate-400">التحكم في باقات Free / Plus وطلبات الترقية</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث</span>
            </button>
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
            >
              <ArrowRight className="w-4 h-4" />
              <span>التطبيق</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-[#131A2A] p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-bold">إجمالي المستخدمين</span>
              <div className="text-2xl font-extrabold text-white mt-1">{users.length}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-[#131A2A] p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-bold">طلبات ترقية معلقة</span>
              <div className="text-2xl font-extrabold text-amber-400 mt-1">{pendingCount}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-[#131A2A] p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-bold">إجمالي طلبات AI</span>
              <div className="text-2xl font-extrabold text-emerald-400 mt-1">{totalAiUsage}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
        </div>

        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            {notice}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-bold text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-[#131A2A] p-8 rounded-2xl border border-slate-800 text-center text-sm text-slate-400">
            جاري تحميل البيانات...
          </div>
        ) : (
          !error && (
            <>
              <section className="bg-[#131A2A] rounded-2xl p-5 border border-slate-800 space-y-4">
                <h2 className="text-sm font-extrabold text-white">طلبات الترقية ({payments.length})</h2>
                {payments.length === 0 ? (
                  <p className="text-xs text-slate-500">لا توجد طلبات حالياً.</p>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {payments.map((p) => (
                      <div
                        key={p.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-1">
                          <p className="font-extrabold text-white text-sm">
                            {p.user_email || p.user_id} —{" "}
                            <span className="text-amber-400">PLUS</span>
                          </p>
                          <p className="text-slate-400">
                            {p.method} • {p.amount ?? 99} ج.م • المرجع: {p.reference_number || "-"} •
                            الحالة: <strong className="text-slate-200">{p.status}</strong>
                          </p>
                        </div>

                        {p.status === "pending" && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => handlePaymentAction(p, "approved")}
                              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center gap-1 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>موافقة</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === p.id}
                              onClick={() => handlePaymentAction(p, "rejected")}
                              className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold flex items-center gap-1 disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>رفض</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-[#131A2A] rounded-2xl p-5 border border-slate-800 space-y-4">
                <h2 className="text-sm font-extrabold text-white">المستخدمون ({users.length})</h2>
                <div className="divide-y divide-slate-800">
                  {users.map((u) => {
                    const currentPlan = normalizePlan(u.plan);
                    return (
                      <div
                        key={u.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-extrabold text-white text-sm">
                            {u.full_name || "مستخدم"}{" "}
                            <span className="text-slate-400 font-normal">({u.email || u.id})</span>
                          </p>
                          <p className="text-slate-400 mt-0.5">
                            الدور: {u.role || "user"} • الباقة:{" "}
                            <strong
                              className={
                                currentPlan === "plus" ? "text-amber-400" : "text-slate-300"
                              }
                            >
                              {currentPlan === "plus" ? "Plus" : "Free"}
                            </strong>{" "}
                            • طلبات AI: {u.ai_requests_used || 0}
                          </p>
                        </div>

                        <select
                          disabled={busyId === u.id}
                          value={currentPlan}
                          onChange={(e) => handlePlanChange(u.id, e.target.value as "free" | "plus")}
                          className="px-3 py-2 rounded-xl border border-slate-700 bg-[#0B0F19] text-white font-bold text-xs"
                        >
                          <option value="free">Free (بإعلانات - بدون AI)</option>
                          <option value="plus">Plus (بدون إعلانات + AI)</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )
        )}
      </div>
    </div>
  );
}
