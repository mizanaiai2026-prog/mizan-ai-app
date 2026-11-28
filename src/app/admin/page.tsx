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
  Megaphone,
  Send,
  Image as ImageIcon,
  Layers,
  Download,
  Rocket,
  TrendingUp,
} from "lucide-react";
import { normalizePlan } from "@/lib/plan-limits";

type AdminSection = "overview" | "analytics" | "users" | "payments" | "promos" | "broadcast" | "settings";

export default function AdminPage() {
  const [section, setSection] = useState<AdminSection>("overview");
  const [payments, setPayments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    plus_monthly_price: 99,
    plus_yearly_price: 999,
    plus_lifetime_price: 2499,
    maintenance_mode: false,
    maintenance_message: "التطبيق تحت الصيانة حالياً، سنعود قريباً.",
    announcement_text: "",
    ads_enabled_global: true,
    ai_enabled_global: true,
    referrals_enabled: true,
    referral_reward_days: 7,
    live_rates_enabled: true,
    allow_new_signups: true,
    force_update_enabled: false,
    force_update_url: "",
    support_contact: "support@mizan-ai.app",
    support_whatsapp: "",
    privacy_policy_url: "",
    terms_url: "",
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

  const [bcForm, setBcForm] = useState({
    title: "",
    message: "",
    type: "offer",
    display_style: "popup",
    target_scope: "all",
    targetIdentifier: "",
    promo_code: "",
    image_url: "",
    cta_label: "",
    cta_url: "",
    action_tab: "",
    starts_at: "",
    ends_at: "",
  });
  const [sendingBc, setSendingBc] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const [res, bcRes] = await Promise.all([
        fetch("/api/admin/subscriptions", { cache: "no-store" }),
        fetch("/api/admin/notifications", { cache: "no-store" }),
      ]);
      const data = await res.json().catch(() => ({}));
      const bcData = await bcRes.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || `تعذر تحميل البيانات (${res.status})`);
        return;
      }
      setPayments(Array.isArray(data.payments) ? data.payments : []);
      setUsers(Array.isArray(data.users) ? data.users : []);
      setPromos(Array.isArray(data.promos) ? data.promos : []);
      setNotifications(Array.isArray(bcData.notifications) ? bcData.notifications : []);
      if (data.settings) setSettings((prev: any) => ({ ...prev, ...data.settings }));
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء الاتصال بالسيرفر.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleImageUpload(e: any) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setBcForm((prev) => ({ ...prev, image_url: canvas.toDataURL("image/jpeg", 0.82) }));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function exportUsersCSV() {
    const rows = [
      ["User ID", "Name", "Email", "Plan", "Cycle", "Status", "Country", "Age", "Gender", "AI Used"],
      ...users.map((u) => [
        u.user_code || "",
        (u.full_name || "").replace(/,/g, " "),
        u.email || "",
        u.plan || "free",
        u.plan_billing_cycle || "free",
        u.account_status || "active",
        u.country || "",
        u.age || "",
        u.gender || "",
        u.ai_requests_used || 0,
      ]),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" }));
    a.download = `mizan-users-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  }

  async function saveSettingsPayload(customSettings: any, successMsg: string) {
    setSavingSettings(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customSettings),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "فشل حفظ الإعدادات.");
        return;
      }
      if (data.settings) setSettings(data.settings);
      setNotice(successMsg);
    } finally {
      setSavingSettings(false);
    }
  }

  const plusUsers = users.filter((u) => normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle) === "plus");
  const blockedUsers = users.filter((u) => u.account_status === "banned" || u.account_status === "suspended");
  const pendingPayments = payments.filter((p) => p.status === "pending");
  const totalAi = users.reduce((s, u) => s + (Number(u.ai_requests_used) || 0), 0);
  const conversionRate = users.length > 0 ? Math.round((plusUsers.length / users.length) * 100) : 0;

  const demographics = useMemo(() => {
    const countries: Record<string, number> = {};
    const genders: Record<string, number> = { male: 0, female: 0, unspecified: 0 };
    const ages: Record<string, number> = { "أقل من 18": 0, "18 - 25": 0, "26 - 35": 0, "36 - 50": 0, "أكبر من 50": 0, "غير محدد": 0 };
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
    return { sortedCountries: Object.entries(countries).sort((a, b) => b[1] - a[1]), genders, ages };
  }, [users]);

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchText = (u.email || "").toLowerCase().includes(q) || (u.full_name || "").toLowerCase().includes(q) || (u.user_code || "").toLowerCase().includes(q);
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
    { id: "users", label: "المستخدمون والاشتراكات", icon: Users, badge: users.length },
    { id: "payments", label: "طلبات التفعيل", icon: CreditCard, badge: pendingPayments.length },
    { id: "broadcast", label: "الإشعارات والعروض", icon: Megaphone, badge: notifications.length },
    { id: "promos", label: "أكواد الخصم", icon: Tag, badge: promos.length },
    { id: "analytics", label: "تحليلات الجمهور", icon: BarChart3 },
    { id: "settings", label: "إعدادات التحكم", icon: Sliders },
  ];

  const totalCount = Math.max(1, users.length);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F7F9] text-[#14191F] flex flex-col lg:flex-row">
      {/* Editorial Sidebar */}
      <aside className="lg:w-72 bg-white border-b lg:border-b-0 lg:border-l border-slate-200/80 p-5 flex flex-col justify-between gap-5">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <div className="w-11 h-11 rounded-2xl bg-[#14191F] flex items-center justify-center shadow-md">
              <svg width="24" height="24" viewBox="0 0 64 64" fill="none">
                <path d="M14 22L32 14L50 22" stroke="#10B981" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M16 48V24L32 36L48 24V48" stroke="#F5F5F0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="32" cy="14" r="4" fill="#E5C07B" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-display font-extrabold text-[#14191F]">مركز إدارة ميزان</h1>
              <p className="text-[11px] text-slate-500">تحكم فوري في التطبيق والعملاء</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition ${
                    active
                      ? "bg-[#14191F] text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? "text-emerald-400" : "text-slate-400"}`} />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.badge === "number" && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"}`}>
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
            onClick={() => saveSettingsPayload(settings, "تم إرسال أمر مزامنة فورية لجميع أجهزة العملاء ✓")}
            disabled={savingSettings}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>تحديث فوري لكل الأجهزة</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={loadData} className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>تحديث</span>
            </button>
            <Link href="/dashboard" className="py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1">
              <ArrowRight className="w-3.5 h-3.5" />
              <span>التطبيق</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        {notice && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* OVERVIEW */}
        {section === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-display font-extrabold text-[#14191F]">نظرة عامة سريعة</h2>
                <p className="text-xs text-slate-500 mt-0.5">متابعة نمو التطبيق والاشتراكات والتحديث الفوري</p>
              </div>
              <button onClick={exportUsersCSV} className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 shadow-xs">
                <Download className="w-4 h-4 text-emerald-600" />
                <span>تصدير العملاء (Excel / CSV)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
                <div className="flex justify-between items-center text-slate-400"><span className="text-xs font-bold">إجمالي العملاء</span><Users className="w-4 h-4 text-blue-600" /></div>
                <div className="text-3xl font-display font-extrabold text-[#14191F] money-val">{users.length}</div>
              </div>
              <div className="bg-[#14191F] text-white p-5 rounded-3xl shadow-md space-y-2">
                <div className="flex justify-between items-center text-slate-400"><span className="text-xs font-bold text-[#E5C07B]">مشتركو Plus</span><Crown className="w-4 h-4 text-[#E5C07B]" /></div>
                <div className="text-3xl font-display font-extrabold text-white money-val">{plusUsers.length}</div>
                <p className="text-[11px] text-emerald-400 font-bold">نسبة التحويل: {conversionRate}%</p>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
                <div className="flex justify-between items-center text-slate-400"><span className="text-xs font-bold">طلبات معلّقة</span><CreditCard className="w-4 h-4 text-amber-500" /></div>
                <div className="text-3xl font-display font-extrabold text-amber-600 money-val">{pendingPayments.length}</div>
              </div>
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
                <div className="flex justify-between items-center text-slate-400"><span className="text-xs font-bold">استخدام Gemini AI</span><Sparkles className="w-4 h-4 text-emerald-600" /></div>
                <div className="text-3xl font-display font-extrabold text-emerald-600 money-val">{totalAi}</div>
              </div>
            </div>

            {/* Quick Emergency Controls */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-display font-extrabold">التحديث الإجباري السريع للجميع</h3>
                <p className="text-xs text-slate-500 mt-0.5">فعّل شاشة التحديث الإجباري أو الصيانة فوراً على كل هواتف العملاء بضغطة واحدة</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => saveSettingsPayload({ ...settings, force_update_enabled: !settings.force_update_enabled }, settings.force_update_enabled ? "تم إيقاف التحديث الإجباري." : "تم تفعيل التحديث الإجباري للجميع فوراً!")}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${settings.force_update_enabled ? "bg-rose-600 text-white" : "bg-blue-600 text-white"}`}
                >
                  {settings.force_update_enabled ? "إيقاف التحديث الإجباري" : "تفعيل التحديث الإجباري للكل"}
                </button>
                <button
                  onClick={() => saveSettingsPayload({ ...settings, maintenance_mode: !settings.maintenance_mode }, settings.maintenance_mode ? "تم إنهاء وضع الصيانة." : "تم تفعيل وضع الصيانة فوراً!")}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition ${settings.maintenance_mode ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-800"}`}
                >
                  {settings.maintenance_mode ? "إنهاء وضع الصيانة" : "وضع الصيانة"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* USERS */}
        {section === "users" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-display font-extrabold">المستخدمون والاشتراكات</h2>
              <div className="flex flex-wrap gap-2">
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="بحث بـ User ID أو الاسم أو البريد..." className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs w-64" />
                <select value={filterPlan} onChange={(e) => setFilterPlan(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold">
                  <option value="all">الكل ({users.length})</option>
                  <option value="plus">Plus ({plusUsers.length})</option>
                  <option value="lifetime">مدى الحياة</option>
                  <option value="free">Free</option>
                  <option value="blocked">محظور / موقوف ({blockedUsers.length})</option>
                </select>
              </div>
            </div>
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const effPlan = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
                const cycleVal = effPlan === "free" ? "free" : u.plan_billing_cycle || "lifetime";
                const isBlocked = u.account_status === "banned" || u.account_status === "suspended";
                return (
                  <div key={u.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 font-mono font-extrabold text-[11px] flex items-center gap-1"><Hash className="w-3 h-3 text-emerald-600" />{u.user_code || "MZ-NEW"}</span>
                        <span className="text-sm font-display font-extrabold">{u.full_name || "مستخدم"}</span>
                        <span className="text-slate-500">({u.email})</span>
                      </div>
                      <p className="text-slate-500">الباقة: <strong className={effPlan === "plus" ? "text-amber-600" : "text-slate-700"}>{effPlan === "plus" ? cycleVal : "Free"}</strong> • AI: {u.ai_requests_used || 0}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        disabled={busyId === u.id}
                        value={cycleVal}
                        onChange={async (e) => {
                          setBusyId(u.id);
                          const res = await fetch("/api/admin/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update_plan", userId: u.id, billingCycle: e.target.value, status: "approved" }) });
                          if (res.ok) { setNotice("تم تحديث الباقة بنجاح."); await loadData(); }
                          setBusyId(null);
                        }}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs"
                      >
                        <option value="free">Free</option><option value="monthly">Plus شهري</option><option value="yearly">Plus سنوي</option><option value="lifetime">Plus مدى الحياة</option>
                      </select>
                      {u.role !== "admin" && (
                        <>
                          {isBlocked ? (
                            <button onClick={async () => { await fetch("/api/admin/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "moderate_user", userId: u.id, accountStatus: "active" }) }); loadData(); }} className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold">فك الحظر</button>
                          ) : (
                            <>
                              <button onClick={() => setModModal({ user: u, mode: "suspended" })} className="px-3 py-2 rounded-xl bg-amber-50 text-amber-700 font-bold">إيقاف</button>
                              <button onClick={() => setModModal({ user: u, mode: "banned" })} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold">حظر</button>
                            </>
                          )}
                          <button onClick={async () => { if (!window.confirm(`مسح ${u.email}؟`)) return; await fetch("/api/admin/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete_user", userId: u.id }) }); loadData(); }} className="p-2 rounded-xl bg-slate-100 hover:bg-rose-600 text-slate-500 hover:text-white"><Trash2 className="w-4 h-4" /></button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* BROADCAST */}
        {section === "broadcast" && (
          <div className="space-y-5">
            <h2 className="text-xl font-display font-extrabold">الإشعارات والعروض والإعلانات المجدولة</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!bcForm.title.trim() && !bcForm.image_url.trim()) return;
                setSendingBc(true);
                const res = await fetch("/api/admin/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bcForm) });
                if (res.ok) {
                  setBcForm({ title: "", message: "", type: "offer", display_style: "popup", target_scope: "all", targetIdentifier: "", promo_code: "", image_url: "", cta_label: "", cta_url: "", action_tab: "", starts_at: "", ends_at: "" });
                  setNotice("تم النشر بنجاح وسيصل للمستخدمين تلقائياً!");
                  loadData();
                }
                setSendingBc(false);
              }}
              className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button type="button" onClick={() => setBcForm({ ...bcForm, display_style: "banner" })} className={`p-3.5 rounded-2xl border text-right flex items-center gap-3 ${bcForm.display_style === "banner" ? "border-[#14191F] bg-slate-900 text-white" : "border-slate-200 bg-slate-50"}`}><Megaphone className="w-5 h-5" /><div><p className="text-xs font-extrabold">شريط علوي (Banner)</p><p className="text-[11px] opacity-75">شريط أنيق أعلى الصفحة</p></div></button>
                <button type="button" onClick={() => setBcForm({ ...bcForm, display_style: "popup" })} className={`p-3.5 rounded-2xl border text-right flex items-center gap-3 ${bcForm.display_style === "popup" ? "border-[#14191F] bg-slate-900 text-white" : "border-slate-200 bg-slate-50"}`}><Layers className="w-5 h-5" /><div><p className="text-xs font-extrabold">إشعار عائم بصورة (Popup)</p><p className="text-[11px] opacity-75">يظهر عند فتح التطبيق</p></div></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select value={bcForm.type} onChange={(e) => setBcForm({ ...bcForm, type: e.target.value })} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"><option value="notification">إشعار</option><option value="offer">عرض</option><option value="ad">إعلان</option></select>
                <select value={bcForm.target_scope} onChange={(e) => setBcForm({ ...bcForm, target_scope: e.target.value })} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"><option value="all">الجميع</option><option value="free">Free فقط</option><option value="plus">Plus فقط</option><option value="user">مستخدم محدد</option></select>
                {bcForm.target_scope === "user" ? (
                  <input value={bcForm.targetIdentifier} onChange={(e) => setBcForm({ ...bcForm, targetIdentifier: e.target.value })} placeholder="User ID مثل MZ-10001" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                ) : (
                  <input value={bcForm.promo_code} onChange={(e) => setBcForm({ ...bcForm, promo_code: e.target.value.toUpperCase() })} placeholder="كود خصم (اختياري)" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs uppercase font-bold" />
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={bcForm.title} onChange={(e) => setBcForm({ ...bcForm, title: e.target.value })} placeholder="العنوان..." className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold" />
                <input value={bcForm.message} onChange={(e) => setBcForm({ ...bcForm, message: e.target.value })} placeholder="الرسالة..." className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block text-[11px] font-bold text-slate-500 mb-1">بداية الظهور (اختياري)</label><input type="datetime-local" value={bcForm.starts_at} onChange={(e) => setBcForm({ ...bcForm, starts_at: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs" /></div>
                <div><label className="block text-[11px] font-bold text-slate-500 mb-1">نهاية الظهور (اختياري)</label><input type="datetime-local" value={bcForm.ends_at} onChange={(e) => setBcForm({ ...bcForm, ends_at: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs" /></div>
              </div>
              <div className="flex gap-2">
                <input value={bcForm.image_url.startsWith("data:") ? "تم رفع صورة ✓" : bcForm.image_url} onChange={(e) => setBcForm({ ...bcForm, image_url: e.target.value })} placeholder="رابط صورة التصميم أو اضغط رفع..." className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                <label className="px-4 py-2.5 rounded-xl bg-[#14191F] text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"><ImageIcon className="w-4 h-4" /><span>رفع صورة</span><input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} /></label>
              </div>
              <button disabled={sendingBc} className="px-6 py-3 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-2"><Send className="w-4 h-4" /><span>{sendingBc ? "..." : "نشر وإرسال الآن"}</span></button>
            </form>
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs divide-y divide-slate-100">
              {notifications.map((n) => (
                <div key={n.id} className="p-4 flex justify-between items-center text-xs">
                  <div><p className="font-extrabold">{n.title} ({n.display_style})</p><p className="text-slate-500">{n.message}</p></div>
                  <button onClick={async () => { await fetch("/api/admin/notifications", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: n.id }) }); loadData(); }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-bold">حذف</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PAYMENTS */}
        {section === "payments" && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-extrabold">طلبات التفعيل ({payments.length})</h2>
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs divide-y divide-slate-100">
              {payments.map((p) => (
                <div key={p.id} className="p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
                  <div><p className="font-extrabold text-sm">{p.user_email}</p><p className="text-slate-500">{p.method} • {p.amount} ج.م • {p.status}</p></div>
                  {p.status === "pending" && (
                    <div className="flex gap-1.5">
                      {["monthly", "yearly", "lifetime"].map((c) => (
                        <button key={c} onClick={async () => { await fetch("/api/admin/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update_plan", paymentId: p.id, userId: p.user_id, billingCycle: c, status: "approved" }) }); loadData(); }} className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold">{c === "monthly" ? "شهر" : c === "yearly" ? "سنة" : "مدى الحياة"}</button>
                      ))}
                      <button onClick={async () => { await fetch("/api/admin/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "update_plan", paymentId: p.id, userId: p.user_id, status: "rejected" }) }); loadData(); }} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 font-bold">رفض</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROMOS */}
        {section === "promos" && (
          <div className="space-y-5">
            <h2 className="text-xl font-display font-extrabold">أكواد الخصم والتفعيل</h2>
            <form onSubmit={async (e) => { e.preventDefault(); if (!promoCode.trim()) return; setCreatingPromo(true); const res = await fetch("/api/admin/promos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode.trim().toUpperCase(), reward_type: promoType, discount_percent: Number(promoDiscount) || 0, duration_days: Number(promoDays), max_uses: Number(promoMaxUses) || 100 }) }); if (res.ok) { setPromoCode(""); setNotice("تم إنشاء الكود."); loadData(); } setCreatingPromo(false); }} className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-5 gap-3">
              <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="الكود" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs uppercase font-bold" />
              <select value={promoType} onChange={(e) => setPromoType(e.target.value as any)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"><option value="activate_plus">تفعيل Plus</option><option value="discount_percent">خصم %</option></select>
              {promoType === "activate_plus" ? (
                <select value={promoDays} onChange={(e) => setPromoDays(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"><option value="7">7 أيام</option><option value="30">30 يوم</option><option value="365">سنة</option><option value="0">مدى الحياة</option></select>
              ) : (
                <input type="number" value={promoDiscount} onChange={(e) => setPromoDiscount(e.target.value)} placeholder="%" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
              )}
              <input type="number" value={promoMaxUses} onChange={(e) => setPromoMaxUses(e.target.value)} placeholder="الحد" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
              <button disabled={creatingPromo} className="px-4 py-2.5 rounded-xl bg-[#14191F] text-white font-bold text-xs">{creatingPromo ? "..." : "إنشاء"}</button>
            </form>
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs divide-y divide-slate-100">
              {promos.map((pr) => (
                <div key={pr.id} className="p-4 flex justify-between items-center text-xs">
                  <div><span className="font-extrabold text-sm">{pr.code}</span><p className="text-slate-500">الاستخدام: {pr.used_count}/{pr.max_uses}</p></div>
                  <button onClick={async () => { await fetch("/api/admin/promos", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: pr.id }) }); loadData(); }} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-bold">حذف</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANALYTICS */}
        {section === "analytics" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 space-y-3">
              <h3 className="text-sm font-display font-extrabold flex items-center gap-2"><Globe className="w-4 h-4 text-emerald-600" /> البلاد</h3>
              {demographics.sortedCountries.map(([c, cnt]) => (<div key={c} className="flex justify-between text-xs font-bold"><span>{c}</span><span>{cnt} ({Math.round((cnt / totalCount) * 100)}%)</span></div>))}
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 space-y-3">
              <h3 className="text-sm font-display font-extrabold flex items-center gap-2"><BarChart3 className="w-4 h-4 text-blue-600" /> الأعمار</h3>
              {Object.entries(demographics.ages).map(([g, cnt]) => (<div key={g} className="flex justify-between text-xs font-bold"><span>{g}</span><span>{cnt}</span></div>))}
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 space-y-3">
              <h3 className="text-sm font-display font-extrabold flex items-center gap-2"><Users className="w-4 h-4 text-purple-600" /> الجنس</h3>
              <div className="flex justify-between text-xs font-bold"><span>ذكور</span><span>{demographics.genders.male}</span></div>
              <div className="flex justify-between text-xs font-bold"><span>إناث</span><span>{demographics.genders.female}</span></div>
              <div className="flex justify-between text-xs font-bold"><span>غير محدد</span><span>{demographics.genders.unspecified}</span></div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {section === "settings" && (
          <form onSubmit={(e) => { e.preventDefault(); saveSettingsPayload(settings, "تم حفظ الإعدادات وتطبيقها فوراً على كل المستخدمين ✓"); }} className="space-y-5 max-w-3xl">
            <h2 className="text-xl font-display font-extrabold">إعدادات التحكم الشاملة</h2>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="block text-xs text-slate-500 font-bold mb-1">شهري (ج.م)</label><input type="number" value={settings.plus_monthly_price} onChange={(e) => setSettings({ ...settings, plus_monthly_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" /></div>
              <div><label className="block text-xs text-slate-500 font-bold mb-1">سنوي (ج.م)</label><input type="number" value={settings.plus_yearly_price} onChange={(e) => setSettings({ ...settings, plus_yearly_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" /></div>
              <div><label className="block text-xs text-slate-500 font-bold mb-1">مدى الحياة (ج.م)</label><input type="number" value={settings.plus_lifetime_price} onChange={(e) => setSettings({ ...settings, plus_lifetime_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm" /></div>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 space-y-3">
              {[
                { key: "ads_enabled_global", label: "تفعيل إعلانات Google AdMob" },
                { key: "ai_enabled_global", label: "تفعيل الذكاء الاصطناعي (Gemini AI)" },
                { key: "referrals_enabled", label: "تفعيل نظام الدعوات" },
                { key: "live_rates_enabled", label: "تفعيل شريط أسعار الذهب والعملات" },
                { key: "force_update_enabled", label: "تفعيل التحديث الإجباري للكل (Force Update)" },
                { key: "maintenance_mode", label: "تفعيل وضع الصيانة" },
              ].map((it) => (
                <label key={it.key} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                  <span className="text-xs font-bold">{it.label}</span>
                  <input type="checkbox" checked={Boolean(settings[it.key])} onChange={(e) => setSettings({ ...settings, [it.key]: e.target.checked })} className="w-4 h-4 accent-emerald-600" />
                </label>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <input value={settings.support_contact || ""} onChange={(e) => setSettings({ ...settings, support_contact: e.target.value })} placeholder="بريد الدعم الفني" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                <input value={settings.support_whatsapp || ""} onChange={(e) => setSettings({ ...settings, support_whatsapp: e.target.value })} placeholder="رقم واتساب الدعم (مثال: 2011xxxxxxxx)" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                <input value={settings.force_update_url || ""} onChange={(e) => setSettings({ ...settings, force_update_url: e.target.value })} placeholder="رابط التحديث على Google Play" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
                <input value={settings.min_app_version || "1.0.0"} onChange={(e) => setSettings({ ...settings, min_app_version: e.target.value })} placeholder="رقم الإصدار الأحدث (مثلاً 1.1.0)" className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
              </div>
            </div>
            <button type="submit" disabled={savingSettings} className="px-6 py-3 rounded-xl bg-[#14191F] text-white font-extrabold text-xs">{savingSettings ? "..." : "حفظ وتطبيق فوري"}</button>
          </form>
        )}
      </main>

      {modModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-display font-extrabold">{modModal.mode === "banned" ? "حظر الحساب" : "إيقاف مؤقت"}</h3>
            {modModal.mode === "suspended" && (
              <select value={modDays} onChange={(e) => setModDays(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"><option value="1">يوم</option><option value="7">7 أيام</option><option value="30">30 يوم</option></select>
            )}
            <input value={modReason} onChange={(e) => setModReason(e.target.value)} placeholder="السبب..." className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs" />
            <div className="flex gap-2">
              <button onClick={async () => { await fetch("/api/admin/subscriptions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "moderate_user", userId: modModal.user.id, accountStatus: modModal.mode, suspendDays: Number(modDays), banReason: modReason }) }); setModModal(null); loadData(); }} className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold">تأكيد</button>
              <button onClick={() => setModModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
