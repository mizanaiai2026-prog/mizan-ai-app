// @ts-nocheck
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Users,
  CreditCard,
  RefreshCw,
  Tag,
  Plus,
  Trash2,
  Ban,
  Clock,
  CheckCircle2,
  LayoutDashboard,
  Sliders,
  AlertTriangle,
  Crown,
  Sparkles,
  BarChart3,
  Globe,
  Hash,
} from "lucide-react";
import { normalizePlan } from "@/lib/plan-limits";

type AdminSection = "overview" | "analytics" | "users" | "payments" | "promos" | "settings";

export default function AdminPage() {
  const [section, setSection] = useState<AdminSection>("overview");
  const [payments, setPayments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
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
  });

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState("all");

  const [modModal, setModModal] = useState<any>(null);
  const [modReason, setModReason] = useState("");
  const [modDays, setModDays] = useState("7");

  const [promoCode, setPromoCode] = useState("");
  const [promoType, setPromoType] = useState<"activate_plus" | "discount_percent">("activate_plus");
  const [promoDiscount, setPromoDiscount] = useState("25");
  const [promoDays, setPromoDays] = useState("30");
  const [promoMaxUses, setPromoMaxUses] = useState("100");
  const [creatingPromo, setCreatingPromo] = useState(false);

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
      setPromos(Array.isArray(data.promos) ? data.promos : []);
      if (data.settings) setSettings(data.settings);
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء الاتصال بالسيرفر.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Demographics Analytics Calculation
  const demographics = useMemo(() => {
    const countries: Record<string, number> = {};
    const genders: Record<string, number> = { male: 0, female: 0, unspecified: 0 };
    const ages: Record<string, number> = {
      "أقل من 18": 0,
      "18 - 25": 0,
      "26 - 35": 0,
      "36 - 50": 0,
      "أكبر من 50": 0,
      "غير محدد": 0,
    };

    for (const u of users) {
      const c = (u.country || "").trim() || "غير محدد";
      countries[c] = (countries[c] || 0) + 1;

      if (u.gender === "male") genders.male += 1;
      else if (u.gender === "female") genders.female += 1;
      else genders.unspecified += 1;

      const a = Number(u.age);
      if (!a || a <= 0) ages["غير محدد"] += 1;
      else if (a < 18) ages["أقل من 18"] += 1;
      else if (a <= 25) ages["18 - 25"] += 1;
      else if (a <= 35) ages["26 - 35"] += 1;
      else if (a <= 50) ages["36 - 50"] += 1;
      else ages["أكبر من 50"] += 1;
    }

    const sortedCountries = Object.entries(countries).sort((a, b) => b[1] - a[1]);
    return { sortedCountries, genders, ages };
  }, [users]);

  async function handlePlanCycleChange(userId: string, billingCycle: string) {
    setBusyId(userId);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_plan", userId, billingCycle, status: "approved" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "فشل تحديث الباقة.");
        return;
      }
      setNotice("تم تحديث اشتراك المستخدم بنجاح.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handlePaymentAction(p: any, status: "approved" | "rejected", billingCycle = "monthly") {
    setBusyId(p.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_plan", paymentId: p.id, userId: p.user_id, billingCycle, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "فشل تحديث الطلب.");
        return;
      }
      setNotice(status === "approved" ? `تم تفعيل باقة ${billingCycle} للحساب ${p.user_email}` : `تم رفض طلب ${p.user_email}`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleModerate(userId: string, accountStatus: "active" | "suspended" | "banned", days = 7, reason = "") {
    setBusyId(userId);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "moderate_user", userId, accountStatus, suspendDays: days, banReason: reason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "تعذر تنفيذ الإجراء.");
        return;
      }
      setModModal(null);
      setModReason("");
      setNotice("تم تحديث حالة الحساب بنجاح.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteUser(u: any) {
    if (!window.confirm(`هل أنت متأكد من مسح حساب (${u.email}) نهائياً؟`)) return;
    setBusyId(u.id);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_user", userId: u.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "فشل مسح الحساب.");
        return;
      }
      setNotice(`تم مسح حساب ${u.email} نهائياً.`);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreatePromo(e: any) {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setCreatingPromo(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: promoCode.trim().toUpperCase(),
          reward_type: promoType,
          discount_percent: Number(promoDiscount) || 0,
          duration_days: Number(promoDays),
          max_uses: Number(promoMaxUses) || 100,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "فشل إنشاء الكود.");
        return;
      }
      setPromoCode("");
      setNotice("تم إنشاء الكود بنجاح.");
      await loadData();
    } finally {
      setCreatingPromo(false);
    }
  }

  async function handleSaveSettings(e: any) {
    e.preventDefault();
    setSavingSettings(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "فشل حفظ الإعدادات.");
        return;
      }
      setNotice("تم حفظ إعدادات النظام وتطبيقها فوراً.");
    } finally {
      setSavingSettings(false);
    }
  }

  const plusUsers = users.filter((u) => normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle) === "plus");
  const blockedUsers = users.filter((u) => u.account_status === "banned" || u.account_status === "suspended");
  const pendingPayments = payments.filter((p) => p.status === "pending");
  const totalAi = users.reduce((s, u) => s + (Number(u.ai_requests_used) || 0), 0);

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchText =
      (u.email || "").toLowerCase().includes(q) ||
      (u.full_name || "").toLowerCase().includes(q) ||
      (u.user_code || "").toLowerCase().includes(q);
    if (!matchText) return false;
    const effPlan = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
    if (filterPlan === "plus") return effPlan === "plus";
    if (filterPlan === "free") return effPlan === "free";
    if (filterPlan === "lifetime") return effPlan === "plus" && u.plan_billing_cycle === "lifetime";
    if (filterPlan === "blocked") return u.account_status === "banned" || u.account_status === "suspended";
    return true;
  });

  const navItems: { id: AdminSection; label: string; icon: any; badge?: number }[] = [
    { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
    { id: "analytics", label: "تحليلات الجمهور", icon: BarChart3 },
    { id: "users", label: "المستخدمون والاشتراكات", icon: Users, badge: users.length },
    { id: "payments", label: "طلبات التفعيل", icon: CreditCard, badge: pendingPayments.length },
    { id: "promos", label: "أكواد الخصم والتفعيل", icon: Tag, badge: promos.length },
    { id: "settings", label: "إعدادات النظام", icon: Sliders },
  ];

  const totalCount = Math.max(1, users.length);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Light Sidebar */}
      <aside className="lg:w-72 bg-white border-b lg:border-b-0 lg:border-l border-slate-200 p-4 flex flex-col justify-between gap-4 shadow-xs">
        <div className="space-y-5">
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-slate-900">إدارة ميزان AI</h1>
              <p className="text-[11px] text-slate-500">لوحة التحكم والتحليلات</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition ${
                    active ? "bg-blue-600 text-white shadow-md" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4">
          <button
            onClick={loadData}
            className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>تحديث البيانات</span>
          </button>
          <Link
            href="/dashboard"
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للتطبيق</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* OVERVIEW */}
        {section === "overview" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">نظرة عامة على المنصة</h2>
              <p className="text-xs text-slate-500 mt-0.5">إحصائيات فورية للمستخدمين والاشتراكات والذكاء الاصطناعي</p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-bold">إجمالي المستخدمين</span>
                  <div className="text-2xl font-extrabold text-slate-900 mt-1">{users.length}</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="w-5 h-5" /></div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-amber-600 font-bold">مشتركو Plus</span>
                  <div className="text-2xl font-extrabold text-amber-600 mt-1">{plusUsers.length}</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Crown className="w-5 h-5" /></div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-rose-600 font-bold">محظور / موقوف</span>
                  <div className="text-2xl font-extrabold text-rose-600 mt-1">{blockedUsers.length}</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><Ban className="w-5 h-5" /></div>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-xs text-emerald-600 font-bold">استهلاك Gemini AI</span>
                  <div className="text-2xl font-extrabold text-emerald-600 mt-1">{totalAi}</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Sparkles className="w-5 h-5" /></div>
              </div>
            </div>
          </div>
        )}

        {/* DEMOGRAPHICS ANALYTICS (COUNTRIES, AGES, GENDER) */}
        {section === "analytics" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">تحليلات الجمهور والبيانات الديموغرافية</h2>
              <p className="text-xs text-slate-500 mt-0.5">توزيع المستخدمين حسب البلد، الفئة العمرية، والجنس</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Countries */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>التوزيع حسب البلد</span>
                </h3>
                <div className="space-y-3">
                  {demographics.sortedCountries.map(([country, count]) => {
                    const pct = Math.round((count / totalCount) * 100);
                    return (
                      <div key={country} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-700">{country}</span>
                          <span className="text-slate-900">{count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Age Groups */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                  <span>الفئات العمرية</span>
                </h3>
                <div className="space-y-3">
                  {Object.entries(demographics.ages).map(([group, count]) => {
                    const pct = Math.round((count / totalCount) * 100);
                    return (
                      <div key={group} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-700">{group}</span>
                          <span className="text-slate-900">{count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Gender */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-600" />
                  <span>التوزيع حسب الجنس</span>
                </h3>
                <div className="space-y-3">
                  {[
                    { label: "ذكور", count: demographics.genders.male, color: "bg-blue-600" },
                    { label: "إناث", count: demographics.genders.female, color: "bg-pink-500" },
                    { label: "غير محدد", count: demographics.genders.unspecified, color: "bg-slate-400" },
                  ].map((g) => {
                    const pct = Math.round((g.count / totalCount) * 100);
                    return (
                      <div key={g.label} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-700">{g.label}</span>
                          <span className="text-slate-900">{g.count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${g.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* USERS & SUBSCRIPTIONS (WITH USER ID BADGE & SEARCH) */}
        {section === "users" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">إدارة المستخدمين والاشتراكات</h2>
                <p className="text-xs text-slate-500">ابحث بالـ User ID (مثل MZ-10001) أو الاسم أو البريد للتحكم السريع</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث بـ User ID أو الاسم أو البريد..."
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 w-64 focus:outline-none focus:border-blue-500"
                />
                <select
                  value={filterPlan}
                  onChange={(e) => setFilterPlan(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 font-bold"
                >
                  <option value="all">الكل ({users.length})</option>
                  <option value="plus">Plus فقط ({plusUsers.length})</option>
                  <option value="lifetime">مدى الحياة</option>
                  <option value="free">Free فقط</option>
                  <option value="blocked">محظور / موقوف ({blockedUsers.length})</option>
                </select>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const effPlan = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
                const cycleVal = effPlan === "free" ? "free" : u.plan_billing_cycle || "lifetime";
                const expDate = u.plan_expires_at ? new Date(u.plan_expires_at).toLocaleDateString("ar-EG") : "بدون انتهاء";
                const isBlocked = u.account_status === "banned" || u.account_status === "suspended";

                return (
                  <div key={u.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs hover:bg-slate-50/70 transition">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-800 font-mono font-extrabold text-[11px] flex items-center gap-1">
                          <Hash className="w-3 h-3 text-blue-600" />
                          {u.user_code || "MZ-NEW"}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900">{u.full_name || "مستخدم"}</span>
                        <span className="text-slate-500">({u.email})</span>
                        {u.role === "admin" && <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold">Admin</span>}
                        {u.account_status === "banned" && <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">محظور</span>}
                        {u.account_status === "suspended" && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">موقوف مؤقتاً</span>}
                      </div>
                      <p className="text-slate-500">
                        الباقة:{" "}
                        <strong className={effPlan === "plus" ? "text-amber-600" : "text-slate-700"}>
                          {effPlan === "plus"
                            ? cycleVal === "lifetime"
                              ? "Plus مدى الحياة"
                              : `${cycleVal === "yearly" ? "Plus سنوي" : "Plus شهري"} (ينتهي ${expDate})`
                            : "Free"}
                        </strong>{" "}
                        {u.country ? `• ${u.country}` : ""} {u.age ? `• ${u.age} سنة` : ""} • طلبات AI: {u.ai_requests_used || 0}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        disabled={busyId === u.id}
                        value={cycleVal}
                        onChange={(e) => handlePlanCycleChange(u.id, e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-bold text-xs"
                      >
                        <option value="free">Free (مجاني)</option>
                        <option value="monthly">Plus شهري (30 يوم)</option>
                        <option value="yearly">Plus سنوي (365 يوم)</option>
                        <option value="lifetime">Plus مدى الحياة</option>
                      </select>

                      {u.role !== "admin" && (
                        <>
                          {isBlocked ? (
                            <button disabled={busyId === u.id} onClick={() => handleModerate(u.id, "active")} className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold">
                              فك الحظر
                            </button>
                          ) : (
                            <>
                              <button disabled={busyId === u.id} onClick={() => setModModal({ user: u, mode: "suspended" })} className="px-3 py-2 rounded-xl bg-amber-50 text-amber-700 font-bold flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> إيقاف
                              </button>
                              <button disabled={busyId === u.id} onClick={() => setModModal({ user: u, mode: "banned" })} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold flex items-center gap-1">
                                <Ban className="w-3.5 h-3.5" /> حظر
                              </button>
                            </>
                          )}
                          <button disabled={busyId === u.id} onClick={() => handleDeleteUser(u)} className="p-2 rounded-xl bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PAYMENTS */}
        {section === "payments" && (
          <div className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">طلبات التفعيل ({payments.length})</h2>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100">
              {payments.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-400">لا توجد طلبات حالياً.</p>
              ) : (
                payments.map((p) => (
                  <div key={p.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-extrabold text-slate-900 text-sm">{p.user_email}</p>
                      <p className="text-slate-500">{p.method} • {p.amount} ج.م • الحالة: <strong>{p.status}</strong></p>
                    </div>
                    {p.status === "pending" && (
                      <div className="flex flex-wrap gap-1.5">
                        <button disabled={busyId === p.id} onClick={() => handlePaymentAction(p, "approved", "monthly")} className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold">شهر</button>
                        <button disabled={busyId === p.id} onClick={() => handlePaymentAction(p, "approved", "yearly")} className="px-3 py-2 rounded-xl bg-blue-600 text-white font-bold">سنة</button>
                        <button disabled={busyId === p.id} onClick={() => handlePaymentAction(p, "approved", "lifetime")} className="px-3 py-2 rounded-xl bg-amber-500 text-white font-bold">مدى الحياة</button>
                        <button disabled={busyId === p.id} onClick={() => handlePaymentAction(p, "rejected")} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 font-bold">رفض</button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* PROMO CODES */}
        {section === "promos" && (
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-slate-900">أكواد الخصم والتفعيل</h2>
            <form onSubmit={handleCreatePromo} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="الكود (مثلاً: MIZAN2026)" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs uppercase font-bold" />
                <select value={promoType} onChange={(e) => setPromoType(e.target.value as any)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
                  <option value="activate_plus">تفعيل Plus فوري</option>
                  <option value="discount_percent">خصم نسبة مئوية (%)</option>
                </select>
                {promoType === "activate_plus" ? (
                  <select value={promoDays} onChange={(e) => setPromoDays(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold">
                    <option value="7">7 أيام</option>
                    <option value="30">30 يوم (شهر)</option>
                    <option value="365">365 يوم (سنة)</option>
                    <option value="0">مدى الحياة</option>
                  </select>
                ) : (
                  <input type="number" value={promoDiscount} onChange={(e) => setPromoDiscount(e.target.value)} placeholder="نسبة الخصم %" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                )}
                <input type="number" value={promoMaxUses} onChange={(e) => setPromoMaxUses(e.target.value)} placeholder="الحد الأقصى" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={creatingPromo} className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1">
                  <Plus className="w-4 h-4" /> <span>{creatingPromo ? "..." : "إنشاء الكود"}</span>
                </button>
              </div>
            </form>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100">
              {promos.map((pr) => (
                <div key={pr.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-sm font-extrabold text-blue-700">{pr.code}</span>
                    <p className="text-slate-500 mt-0.5">
                      {pr.reward_type === "activate_plus"
                        ? Number(pr.duration_days) <= 0 ? "تفعيل Plus مدى الحياة" : `تفعيل Plus لمدة ${pr.duration_days} يوم`
                        : `خصم ${pr.discount_percent}%`}{" "}
                      • الاستخدام: {pr.used_count} / {pr.max_uses} • {pr.is_active ? "مفعّل" : "متوقف"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        await fetch("/api/admin/promos", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: pr.id, is_active: !pr.is_active }) });
                        loadData();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-bold"
                    >
                      {pr.is_active ? "إيقاف" : "تفعيل"}
                    </button>
                    <button
                      onClick={async () => {
                        await fetch("/api/admin/promos", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: pr.id }) });
                        loadData();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-bold"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SYSTEM SETTINGS */}
        {section === "settings" && (
          <form onSubmit={handleSaveSettings} className="space-y-5 max-w-3xl">
            <h2 className="text-xl font-extrabold text-slate-900">إعدادات النظام والتطبيق</h2>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">السعر الشهري (ج.م)</label>
                <input type="number" value={settings.plus_monthly_price} onChange={(e) => setSettings({ ...settings, plus_monthly_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">السعر السنوي (ج.م)</label>
                <input type="number" value={settings.plus_yearly_price} onChange={(e) => setSettings({ ...settings, plus_yearly_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-slate-500 font-bold mb-1">سعر مدى الحياة (ج.م)</label>
                <input type="number" value={settings.plus_lifetime_price} onChange={(e) => setSettings({ ...settings, plus_lifetime_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" />
              </div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <span className="text-xs font-bold">تفعيل إعلانات Google AdMob</span>
                <input type="checkbox" checked={Boolean(settings.ads_enabled_global)} onChange={(e) => setSettings({ ...settings, ads_enabled_global: e.target.checked })} className="w-4 h-4 accent-blue-600" />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <span className="text-xs font-bold">تفعيل خدمات الذكاء الاصطناعي</span>
                <input type="checkbox" checked={Boolean(settings.ai_enabled_global)} onChange={(e) => setSettings({ ...settings, ai_enabled_global: e.target.checked })} className="w-4 h-4 accent-blue-600" />
              </label>
              <label className="flex items-center justify-between p-3 rounded-xl bg-rose-50 border border-rose-200 cursor-pointer">
                <span className="text-xs font-bold text-rose-700">تفعيل وضع الصيانة</span>
                <input type="checkbox" checked={Boolean(settings.maintenance_mode)} onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked })} className="w-4 h-4 accent-rose-600" />
              </label>
              <input value={settings.announcement_text || ""} onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })} placeholder="شريط إعلان عام داخل التطبيق..." className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
            </div>
            <button type="submit" disabled={savingSettings} className="px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-xs">
              {savingSettings ? "جاري الحفظ..." : "حفظ الإعدادات"}
            </button>
          </form>
        )}
      </main>

      {/* Moderation Modal */}
      {modModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold">{modModal.mode === "banned" ? "حظر الحساب نهائياً" : "إيقاف الحساب مؤقتاً"}</h3>
            <p className="text-xs text-slate-500">{modModal.user.email}</p>
            {modModal.mode === "suspended" && (
              <select value={modDays} onChange={(e) => setModDays(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <option value="1">يوم واحد</option><option value="3">3 أيام</option><option value="7">7 أيام</option><option value="30">30 يوم</option>
              </select>
            )}
            <input value={modReason} onChange={(e) => setModReason(e.target.value)} placeholder="السبب..." className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
            <div className="flex gap-2">
              <button onClick={() => handleModerate(modModal.user.id, modModal.mode, Number(modDays), modReason)} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold">تأكيد</button>
              <button onClick={() => setModModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
