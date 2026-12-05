// @ts-nocheck
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowLeft,
  Users,
  CreditCard,
  RefreshCw,
  Tag,
  Trash2,
  CheckCircle2,
  LayoutDashboard,
  Sliders,
  AlertTriangle,
  Crown,
  Sparkles,
  BarChart3,
  Megaphone,
  Send,
  Image as ImageIcon,
  Layers,
  Download,
  Rocket,
  X,
  Bell,
  Search,
  Clock,
  ShieldCheck,
  Wallet,
  Calendar,
  Plane,
  Mic,
  ScanLine,
  MessageSquare,
  TrendingUp,
  Gift,
  Copy,
  Menu,
} from "lucide-react";
import { normalizePlan } from "@/lib/plan-limits";
import { MizanLogo } from "@/components/MizanLogo";
import { IconGoldBar, IconAdvisor, IconScanAI, IconBars } from "@/components/MizanIcons";

type AdminSection = "overview" | "features" | "users" | "payments" | "broadcast" | "promos" | "analytics";

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
        checked ? "bg-[#10B981] justify-start" : "bg-slate-200 justify-end"
      }`}
    >
      <span className={`w-5 h-5 rounded-full shadow-sm transition-transform ${checked ? "bg-[#0D1117]" : "bg-slate-500"}`} />
    </button>
  );
}

export default function AdminPage() {
  const [section, setSection] = useState<AdminSection>("overview");
  const [analyticsSubTab, setAnalyticsSubTab] = useState<"audience" | "control">("audience");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [payments, setPayments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    plus_monthly_price: 79,
    plus_yearly_price: 599,
    plus_lifetime_price: 1499,
    maintenance_mode: false,
    maintenance_message: "تحديث خدمات التطبيق",
    announcement_text: "",
    ads_enabled_global: true,
    ads_banner_enabled: true,
    ads_banner_placement: "all",
    ads_interstitial_enabled: true,
    ads_interstitial_interval_min: 5,
    admob_banner_id: "",
    admob_interstitial_id: "",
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
    privacy_policy_text: "",
    privacy_policy_version: 1,
    subscription_presets: [],
    terms_url: "",
    min_app_version: "1.0.0",
    feature_flags: {
      ai_advisor: true,
      voice_entry: true,
      receipt_ocr: true,
      live_rates: true,
      wallets: true,
      debts_split: true,
      obligations: true,
      savings_zakat: true,
      tools_gameya: true,
      challenges: true,
      travel_budgets: true,
      simulator: true,
      referrals: true,
    },
  });

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Users & Drawer State (10-users.png & 10-user-details.png)
  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState<"all" | "plus" | "blocked">("all");
  const [drawerUser, setDrawerUser] = useState<any>(null);
  const [drawerPlan, setDrawerPlan] = useState("free");
  const [drawerNote, setDrawerNote] = useState("");
  const [newPresetName, setNewPresetName] = useState("");
  const [newPresetNameAr, setNewPresetNameAr] = useState("");
  const [newPresetAmount, setNewPresetAmount] = useState("");

  // Payment Review State (10-payment-review.png)
  const [reviewPayment, setReviewPayment] = useState<any>(null);
  const [reviewDuration, setReviewDuration] = useState("yearly");

  // Emergency Confirmation Modal (10-confirm.png)
  const [emergencyModal, setEmergencyModal] = useState<null | "maintenance" | "force_update">(null);
  const [emergencyReason, setEmergencyReason] = useState("تحديث خدمات التطبيق");

  // Promo Form (10-promos.png)
  const [promoCode, setPromoCode] = useState("");
  const [promoType, setPromoType] = useState<"discount_percent" | "activate_plus">("discount_percent");
  const [promoDiscount, setPromoDiscount] = useState("20");
  const [promoDays, setPromoDays] = useState("30");
  const [promoMaxUses, setPromoMaxUses] = useState("100");
  const [creatingPromo, setCreatingPromo] = useState(false);

  // Broadcast Form (10-broadcast.png & 10-broadcast-popup.png)
  const [bcForm, setBcForm] = useState({
    title: "",
    message: "",
    type: "offer",
    display_style: "banner",
    target_scope: "all",
    targetIdentifier: "",
    promo_code: "",
    image_url: "",
    cta_label: "",
    cta_url: "",
    starts_at: "",
    ends_at: "",
    push_to_device: true,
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

  const plusUsers = users.filter((u) => normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle) === "plus");
  const freeCount = Math.max(0, users.length - plusUsers.length);
  const blockedUsers = users.filter((u) => u.account_status === "banned" || u.account_status === "suspended");
  const pendingPayments = payments.filter((p) => p.status === "pending");
  const totalAi = users.reduce((s, u) => s + (Number(u.ai_requests_used) || 0), 0);
  const conversionRate = users.length > 0 ? ((plusUsers.length / users.length) * 100).toFixed(1) : "0.0";

  const demographics = useMemo(() => {
    const countries: Record<string, number> = {};
    const genders = { male: 0, female: 0, unspecified: 0 };
    const ages: Record<string, number> = { "18-24": 0, "25-34": 0, "35-45": 0, "أخرى": 0 };
    for (const u of users) {
      const c = (u.country || "").trim() || "غير محدد";
      countries[c] = (countries[c] || 0) + 1;
      if (u.gender === "male") genders.male += 1;
      else if (u.gender === "female") genders.female += 1;
      else genders.unspecified += 1;
      const a = Number(u.age);
      if (a >= 18 && a <= 24) ages["18-24"] += 1;
      else if (a >= 25 && a <= 34) ages["25-34"] += 1;
      else if (a >= 35 && a <= 45) ages["35-45"] += 1;
      else ages["أخرى"] += 1;
    }
    return {
      sortedCountries: Object.entries(countries).sort((a, b) => b[1] - a[1]).slice(0, 5),
      genders,
      ages,
    };
  }, [users]);

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchText =
      (u.email || "").toLowerCase().includes(q) ||
      (u.full_name || "").toLowerCase().includes(q) ||
      (u.user_code || "").toLowerCase().includes(q);
    if (!matchText) return false;
    const effPlan = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
    if (filterPlan === "plus") return effPlan === "plus";
    if (filterPlan === "blocked") return u.account_status === "banned" || u.account_status === "suspended";
    return true;
  });

  const navItems: { id: AdminSection; label: string; icon: any }[] = [
    { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
    { id: "features", label: "تشغيل وإيقاف الميزات", icon: Sliders },
    { id: "users", label: "المستخدمون والاشتراكات", icon: Users },
    { id: "payments", label: "طلبات التفعيل", icon: CreditCard },
    { id: "broadcast", label: "الإشعارات والعروض", icon: Bell },
    { id: "promos", label: "أكواد الخصم والتفعيل", icon: Tag },
    { id: "analytics", label: "التحليلات والإعدادات", icon: BarChart3 },
  ];

  const totalCount = Math.max(1, users.length);

  return (
    <div dir="rtl" className="min-h-screen bg-[#F7F8FA] text-[#0D1117] flex flex-col lg:flex-row">
      {/* Dark Charcoal Sidebar (Matches 10-*.png) */}
      <aside className={`${mobileMenuOpen ? "flex" : "hidden lg:flex"} fixed lg:sticky top-0 inset-y-0 right-0 z-40 w-64 bg-[#0D1117] text-white p-5 flex-col justify-between gap-6 shrink-0 h-screen overflow-y-auto`}>
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div>
              <MizanLogo variant="horizontal" size="sm" isDark={true} isAr={true} />
              <p className="text-[11px] text-slate-500 mt-2">مساحة الإدارة</p>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden p-1.5 rounded-lg bg-white/10 text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setSection(item.id); setReviewPayment(null); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? "bg-[#10B981]/15 text-[#10B981]"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
          <button
            onClick={() => saveSettingsPayload(settings, "تم إرسال تحديث فوري لجميع الأجهزة ✓")}
            disabled={savingSettings}
            className="w-full py-2.5 px-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${savingSettings ? "animate-spin" : ""}`} />
            <span>تحديث فوري لكل الأجهزة</span>
          </button>
          <button
            onClick={loadData}
            className="w-full py-2.5 px-3 rounded-xl bg-[#14191F] hover:bg-white/10 border border-white/[0.08] text-slate-200 text-xs font-medium flex items-center justify-center gap-2 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>
          <Link
            href="/dashboard"
            className="w-full py-2.5 px-3 rounded-xl bg-[#14191F] hover:bg-white/10 border border-white/[0.08] text-slate-200 text-xs font-medium flex items-center justify-center gap-2 transition"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للتطبيق</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top White Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-5 sm:px-8 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 rounded-xl bg-slate-100 text-[#0D1117]">
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-medium text-slate-400">
              ميزان AI <span className="mx-1.5">/</span>{" "}
              <span className="text-[#0D1117] font-semibold">
                {reviewPayment ? "مراجعة طلب التفعيل" : navItems.find((n) => n.id === section)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-[#10B981]/15 text-[#0D1117] text-[11px] font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              الأنظمة تعمل
            </span>
            <Bell className="w-4 h-4 text-slate-500 hidden sm:block" />
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#0D1117] text-[#10B981] text-xs font-semibold flex items-center justify-center">م</div>
              <span className="text-xs font-semibold hidden sm:inline">مسؤول النظام</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {notice && (
            <div className="p-3.5 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/30 text-[#0D1117] text-xs font-semibold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#10B981]" /> {notice}</span>
              <button onClick={() => setNotice("")}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {error}</span>
              <button onClick={() => setError("")}><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* ==================== 1. OVERVIEW (10-overview.png) ==================== */}
          {section === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold text-[#0D1117]">الصورة الكاملة، في مكان واحد.</h1>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date().toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · آخر تحديث الآن
                  </p>
                </div>
                <button onClick={exportUsersCSV} className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold flex items-center gap-2">
                  <Download className="w-4 h-4 text-slate-600" />
                  <span>تصدير العملاء CSV</span>
                </button>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-medium text-slate-500">إجمالي العملاء</span>
                    <div className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center text-[#10B981]"><Users className="w-4 h-4" /></div>
                  </div>
                  <div className="text-2xl font-semibold money-val">{users.length.toLocaleString()}</div>
                  <p className="text-[11px] font-medium text-[#10B981]">نشط ومحدث لحظياً</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-medium text-slate-500">مشتركو Plus</span>
                    <div className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center text-[#10B981]"><CreditCard className="w-4 h-4" /></div>
                  </div>
                  <div className="text-2xl font-semibold money-val">{plusUsers.length.toLocaleString()}</div>
                  <p className="text-[11px] font-medium text-[#10B981]">نسبة التحويل {conversionRate}%</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-medium text-slate-500">طلبات معلّقة</span>
                    <div className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center text-[#10B981]"><Clock className="w-4 h-4" /></div>
                  </div>
                  <div className="text-2xl font-semibold money-val">{pendingPayments.length}</div>
                  <p className="text-[11px] text-slate-500">تحتاج مراجعة من الفريق</p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-medium text-slate-500">استهلاك AI</span>
                    <div className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center text-[#10B981]"><MessageSquare className="w-4 h-4" /></div>
                  </div>
                  <div className="text-2xl font-semibold money-val">{totalAi.toLocaleString()}</div>
                  <p className="text-[11px] font-medium text-[#10B981]">إجمالي طلبات Gemini AI</p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* 7-Day Registration Growth Bar Chart */}
                {(() => {
                  const days = Array.from({ length: 7 }).map((_, idx) => {
                    const d = new Date();
                    d.setDate(d.getDate() - (6 - idx));
                    const key = d.toISOString().slice(0, 10);
                    const cnt = users.filter((u) => (u.created_at || "").slice(0, 10) === key).length;
                    const letter = ["S", "M", "T", "W", "T", "F", "S"][d.getDay()];
                    return { letter, count: cnt };
                  });
                  const weekSum = days.reduce((s, d) => s + d.count, 0);
                  const maxD = Math.max(1, ...days.map((d) => d.count));
                  return (
                    <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">نمو التسجيلات</h3>
                        <span className="text-xs text-slate-400">آخر 7 أيام</span>
                      </div>
                      <div className="h-44 flex items-end justify-between gap-3 pt-4" dir="ltr">
                        {days.map((d, i) => {
                          const hPct = d.count > 0 ? Math.max(18, Math.round((d.count / maxD) * 100)) : 12;
                          return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                              <span className="text-[11px] font-medium text-slate-500 money-val">{d.count}</span>
                              <div className="w-full rounded-t-lg bg-[#10B981] transition-all" style={{ height: `${hPct}%` }} />
                              <span className="text-[11px] text-slate-400">{d.letter}</span>
                            </div>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-slate-400 text-end">إجمالي التسجيلات: {weekSum} مستخدم</p>
                    </div>
                  );
                })()}

                {/* Plan Distribution Donut Chart */}
                {(() => {
                  const r = 40;
                  const circ = 2 * Math.PI * r;
                  const plusFrac = plusUsers.length / totalCount;
                  const plusDash = plusFrac * circ;
                  return (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between space-y-4">
                      <h3 className="text-sm font-semibold">توزيع الباقات</h3>
                      <div className="flex items-center justify-between gap-4 my-auto">
                        <div className="space-y-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                            <span className="text-slate-600">Plus · <strong className="text-[#0D1117] money-val">{plusUsers.length}</strong></span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                            <span className="text-slate-600">Free · <strong className="text-[#0D1117] money-val">{freeCount}</strong></span>
                          </div>
                        </div>
                        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                          <svg width="128" height="128" viewBox="0 0 100 100" className="-rotate-90">
                            <circle cx="50" cy="50" r={r} fill="none" stroke="#E2E8F0" strokeWidth="11" />
                            <circle cx="50" cy="50" r={r} fill="none" stroke="#10B981" strokeWidth="11" strokeDasharray={`${plusDash} ${circ}`} />
                          </svg>
                          <div className="absolute text-center">
                            <div className="text-base font-semibold money-val">{users.length}</div>
                            <div className="text-[10px] text-slate-400">مستخدم</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Latest Payment Requests */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">آخر طلبات التفعيل</h3>
                  <button onClick={() => setSection("payments")} className="text-xs font-semibold text-[#10B981]">عرض كل الطلبات ←</button>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                  <table className="w-full text-xs text-right">
                    <thead className="bg-[#F7F8FA] text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-4 font-medium">العميل</th>
                        <th className="py-3 px-4 font-medium">الباقة المطلوبة</th>
                        <th className="py-3 px-4 font-medium">الحالة</th>
                        <th className="py-3 px-4 font-medium">الإجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.slice(0, 4).map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-semibold">{p.user_email}</td>
                          <td className="py-3.5 px-4 text-slate-600">{p.method}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${p.status === "pending" ? "bg-amber-50 text-amber-700" : p.status === "approved" ? "bg-[#10B981]/15 text-[#0D1117]" : "bg-rose-50 text-rose-700"}`}>
                              {p.status === "pending" ? "قيد المراجعة" : p.status === "approved" ? "مقبول" : "مرفوض"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <button onClick={() => { setReviewPayment(p); setSection("payments"); }} className="text-[#10B981] font-semibold hover:underline">
                              مراجعة الطلب ←
                            </button>
                          </td>
                        </tr>
                      ))}
                      {payments.length === 0 && (
                        <tr><td colSpan={4} className="py-6 text-center text-slate-400">لا توجد طلبات تفعيل حالياً.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Emergency Controls Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-xs text-slate-500">تحكم الطوارئ · يتطلب تأكيداً قبل التطبيق</p>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => { setEmergencyReason("يتوفر تحديث مهم للتطبيق"); setEmergencyModal("force_update"); }}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
                  >
                    {settings.force_update_enabled ? "إيقاف التحديث الإجباري" : "التحديث الإجباري للكل"}
                  </button>
                  <button
                    onClick={() => { setEmergencyReason(settings.maintenance_message || "تحديث خدمات التطبيق"); setEmergencyModal("maintenance"); }}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
                  >
                    {settings.maintenance_mode ? "إيقاف وضع الصيانة" : "وضع الصيانة"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. FEATURE FLAGS (10-flags.png) ==================== */}
          {section === "features" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-semibold">كل ميزة، تحت السيطرة.</h1>
                  <p className="text-xs text-slate-500 mt-1">التغييرات تُطبق فوراً بعد الحفظ على جميع أجهزة العملاء.</p>
                </div>
                <button
                  disabled={savingSettings}
                  onClick={() => saveSettingsPayload(settings, "تم حفظ حالة الميزات وتطبيقها فوراً ✓")}
                  className="px-5 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold hover:opacity-95 transition"
                >
                  {savingSettings ? "..." : "حفظ وتطبيق فوري"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { key: "ai_advisor", title: "المستشار الذكي", icon: IconAdvisor },
                  { key: "voice_entry", title: "تسجيل الصوت", icon: Mic },
                  { key: "receipt_ocr", title: "مسح الفواتير OCR", icon: IconScanAI },
                  { key: "live_rates", title: "نبض السوق", icon: IconBars },
                  { key: "wallets", title: "المحافظ والتحويل", icon: Wallet },
                  { key: "debts_split", title: "تقسيم الفواتير", icon: Users },
                  { key: "obligations", title: "الأقساط والاشتراكات", icon: Calendar },
                  { key: "savings_zakat", title: "الأصول والزكاة", icon: IconGoldBar },
                  { key: "tools_gameya", title: "الجمعيات", icon: Users },
                  { key: "challenges", title: "تحديات التوفير", icon: CheckCircle2 },
                  { key: "travel_budgets", title: "ميزانيات السفر", icon: Plane },
                  { key: "simulator", title: "محاكي القرارات", icon: IconBars },
                  { key: "referrals", title: "الدعوات والمكافآت", icon: Tag },
                ].map((feat) => {
                  const Icon = feat.icon;
                  const flags = settings.feature_flags || {};
                  const enabled = flags[feat.key] !== false;
                  return (
                    <div key={feat.key} className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-start justify-between gap-3">
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-[#F7F8FA] text-[#0D1117] flex items-center justify-center">
                          <Icon className="w-5 h-5 text-[#10B981]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold">{feat.title}</h3>
                          <span className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${enabled ? "bg-[#10B981]/15 text-[#0D1117]" : "bg-slate-100 text-slate-500"}`}>
                            {enabled ? "مفعّلة" : "متوقفة"}
                          </span>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={enabled}
                        onChange={() =>
                          setSettings({
                            ...settings,
                            feature_flags: { ...flags, [feat.key]: !enabled },
                          })
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 3. USERS & SUBSCRIPTIONS (10-users.png) ==================== */}
          {section === "users" && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold">العملاء والاشتراكات</h1>
                <p className="text-xs text-slate-500 mt-1">إدارة الحسابات، الباقات، وحالات الوصول.</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث بالاسم أو البريد أو User ID"
                    className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-[#10B981]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  {[
                    { id: "all", label: "كل العملاء" },
                    { id: "plus", label: "Plus" },
                    { id: "blocked", label: "موقوفون" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFilterPlan(f.id as any)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                        filterPlan === f.id ? "bg-[#10B981]/15 border-[#10B981]/40 text-[#0D1117]" : "bg-white border-slate-200 text-slate-600"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="bg-[#F7F8FA] text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4 font-medium">العميل</th>
                      <th className="py-3 px-4 font-medium">User ID</th>
                      <th className="py-3 px-4 font-medium">الباقة</th>
                      <th className="py-3 px-4 font-medium">البلد</th>
                      <th className="py-3 px-4 font-medium">الحالة</th>
                      <th className="py-3 px-4 font-medium">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => {
                      const effPlan = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
                      const isBlocked = u.account_status === "banned" || u.account_status === "suspended";
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#0D1117]">{u.full_name || "مستخدم"}</p>
                            <p className="text-[11px] text-slate-400">{u.email}</p>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-600">{u.user_code || "MZ-NEW"}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${effPlan === "plus" ? "bg-[#10B981]/15 text-[#0D1117]" : "text-slate-600"}`}>
                              {effPlan === "plus" ? `Plus ${u.plan_billing_cycle === "yearly" ? "سنوي" : u.plan_billing_cycle === "monthly" ? "شهري" : "مدى الحياة"}` : "Free"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">{u.country || "—"}</td>
                          <td className="py-3.5 px-4">
                            <span className={isBlocked ? "text-rose-600 font-semibold" : "text-slate-700"}>
                              {u.account_status === "banned" ? "محظور" : u.account_status === "suspended" ? "موقوف مؤقتاً" : "نشط"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => {
                                setDrawerUser(u);
                                setDrawerPlan(effPlan === "free" ? "free" : u.plan_billing_cycle || "lifetime");
                                setDrawerNote("");
                              }}
                              className="text-xs font-semibold text-[#0D1117] hover:text-[#10B981]"
                            >
                              تغيير الباقة · إدارة
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-400">عرض {filteredUsers.length} من {users.length} عميل</p>
            </div>
          )}

          {/* ==================== 4. PAYMENTS & REVIEW (10-payments.png & 10-payment-review.png) ==================== */}
          {section === "payments" && !reviewPayment && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold">طلبات جاهزة للمراجعة.</h1>
                <p className="text-xs text-slate-500 mt-1">{pendingPayments.length} طلباً معلقاً · راجع بيانات الدفع قبل التفعيل.</p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="bg-[#F7F8FA] text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-4 font-medium">العميل / رقم الطلب</th>
                      <th className="py-3 px-4 font-medium">المبلغ</th>
                      <th className="py-3 px-4 font-medium">الباقة</th>
                      <th className="py-3 px-4 font-medium">الإثبات</th>
                      <th className="py-3 px-4 font-medium">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold">{p.user_email}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{String(p.id).slice(0, 10)}</p>
                        </td>
                        <td className="py-3.5 px-4 font-semibold money-val">EGP {p.amount}</td>
                        <td className="py-3.5 px-4 text-slate-600">{p.method}</td>
                        <td className="py-3.5 px-4">
                          <button onClick={() => setReviewPayment(p)} className="text-[#10B981] font-semibold">عرض المرفق ↗</button>
                        </td>
                        <td className="py-3.5 px-4">
                          <button onClick={() => setReviewPayment(p)} className="px-3 py-1.5 rounded-lg bg-[#10B981]/15 text-[#0D1117] font-semibold">
                            مراجعة وتفعيل
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === "payments" && reviewPayment && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-semibold">مراجعة طلب التفعيل</h1>
                  <p className="text-xs text-slate-500 mt-1">{reviewPayment.user_email}</p>
                </div>
                <button onClick={() => setReviewPayment(null)} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold">
                  رجوع للقائمة
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
                  <h3 className="text-sm font-semibold">تفاصيل الطلب</h3>
                  <div className="space-y-3 text-xs">
                    <div><label className="block text-slate-400 mb-1">العميل</label><div className="p-3 rounded-xl bg-[#F7F8FA] border border-slate-200 font-semibold">{reviewPayment.user_email}</div></div>
                    <div><label className="block text-slate-400 mb-1">الباقة المطلوبة</label><div className="p-3 rounded-xl bg-[#F7F8FA] border border-slate-200">{reviewPayment.method}</div></div>
                    <div><label className="block text-slate-400 mb-1">المبلغ المسجل</label><div className="p-3 rounded-xl bg-[#F7F8FA] border border-slate-200 font-semibold money-val">EGP {reviewPayment.amount}</div></div>
                    <div>
                      <label className="block text-slate-400 mb-1">مدة التفعيل</label>
                      <select value={reviewDuration} onChange={(e) => setReviewDuration(e.target.value)} className="w-full p-3 rounded-xl bg-white border border-slate-200 font-semibold">
                        <option value="monthly">شهر</option>
                        <option value="yearly">سنة</option>
                        <option value="lifetime">مدى الحياة</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2.5 pt-2">
                    <button
                      onClick={async () => {
                        await fetch("/api/admin/subscriptions", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "update_plan", paymentId: reviewPayment.id, userId: reviewPayment.user_id, billingCycle: reviewDuration, status: "approved" }),
                        });
                        setReviewPayment(null);
                        setNotice("تم قبول الطلب وتفعيل الباقة بنجاح ✓");
                        loadData();
                      }}
                      className="flex-1 py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold"
                    >
                      قبول وتفعيل الباقة
                    </button>
                    <button
                      onClick={async () => {
                        await fetch("/api/admin/subscriptions", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "update_plan", paymentId: reviewPayment.id, userId: reviewPayment.user_id, status: "rejected" }),
                        });
                        setReviewPayment(null);
                        setNotice("تم رفض الطلب.");
                        loadData();
                      }}
                      className="px-5 py-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                    >
                      رفض الطلب
                    </button>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center"><CheckCircle2 className="w-7 h-7" /></div>
                  <h3 className="text-sm font-semibold">إيصال التحويل</h3>
                  <div className="text-2xl font-semibold money-val">{reviewPayment.amount} EGP</div>
                  <p className="text-xs text-slate-400">الحالة: {reviewPayment.status}</p>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 5. BROADCAST (10-broadcast.png & 10-broadcast-popup.png) ==================== */}
          {section === "broadcast" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-semibold">
                    {bcForm.display_style === "popup" ? "عرض واضح، لجمهور محدد." : "الرسالة المناسبة، في وقتها."}
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">جهّز الظهور والمدة والجمهور قبل الجدولة.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Right Column: Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!bcForm.title.trim() && !bcForm.message.trim() && !bcForm.image_url) return;
                    setSendingBc(true);
                    const res = await fetch("/api/admin/notifications", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(bcForm),
                    });
                    if (res.ok) {
                      setBcForm({ title: "", message: "", type: "offer", display_style: bcForm.display_style, target_scope: "all", targetIdentifier: "", promo_code: "", image_url: "", cta_label: "", cta_url: "", starts_at: "", ends_at: "", push_to_device: true });
                      setNotice("تم نشر وإرسال الإشعار بنجاح ✓");
                      loadData();
                    }
                    setSendingBc(false);
                  }}
                  className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4"
                >
                  <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F7F8FA] border border-slate-200/70">
                    <button type="button" onClick={() => setBcForm({ ...bcForm, display_style: "banner" })} className={`py-2 rounded-lg text-xs font-semibold ${bcForm.display_style === "banner" ? "bg-white shadow-xs text-[#0D1117]" : "text-slate-500"}`}>
                      شريط Banner
                    </button>
                    <button type="button" onClick={() => setBcForm({ ...bcForm, display_style: "popup" })} className={`py-2 rounded-lg text-xs font-semibold ${bcForm.display_style === "popup" ? "bg-white shadow-xs text-[#0D1117]" : "text-slate-500"}`}>
                      Popup بصورة
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">العنوان / نص الرسالة</label>
                    <input value={bcForm.title} onChange={(e) => setBcForm({ ...bcForm, title: e.target.value })} placeholder="ملخص نوفمبر جاهز. شوف الصورة كاملة." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">تفاصيل إضافية (اختياري)</label>
                    <input value={bcForm.message} onChange={(e) => setBcForm({ ...bcForm, message: e.target.value })} placeholder="عرض خاص على الاشتراك السنوي..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">الجمهور المستهدف</label>
                      <select value={bcForm.target_scope} onChange={(e) => setBcForm({ ...bcForm, target_scope: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium">
                        <option value="all">جميع المستخدمين</option>
                        <option value="free">مستخدمو Free فقط</option>
                        <option value="plus">مشتركو Plus فقط</option>
                        <option value="user">مستخدم محدد (User ID)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">كود الخصم</label>
                      <input value={bcForm.promo_code} onChange={(e) => setBcForm({ ...bcForm, promo_code: e.target.value.toUpperCase() })} placeholder="MIZAN20" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs uppercase font-semibold" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">نص زر الإجراء</label>
                      <input value={bcForm.cta_label} onChange={(e) => setBcForm({ ...bcForm, cta_label: e.target.value })} placeholder="اكتشف Plus" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">صورة العرض (اختياري)</label>
                      <label className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs flex items-center justify-between cursor-pointer hover:bg-slate-50">
                        <span className="truncate">{bcForm.image_url ? "تم رفع صورة ✓" : "رفع صورة العرض"}</span>
                        <ImageIcon className="w-4 h-4 text-slate-400" />
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div><label className="block text-[11px] text-slate-500 mb-1">بداية الظهور</label><input type="datetime-local" value={bcForm.starts_at} onChange={(e) => setBcForm({ ...bcForm, starts_at: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" /></div>
                    <div><label className="block text-[11px] text-slate-500 mb-1">نهاية الظهور</label><input type="datetime-local" value={bcForm.ends_at} onChange={(e) => setBcForm({ ...bcForm, ends_at: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" /></div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <p className="text-xs font-semibold">إرسال إشعار OS Push</p>
                      <p className="text-[11px] text-slate-400">يظهر على شاشة الهاتف مباشرة.</p>
                    </div>
                    <ToggleSwitch checked={bcForm.push_to_device !== false} onChange={() => setBcForm({ ...bcForm, push_to_device: !(bcForm.push_to_device !== false) })} />
                  </div>

                  <button disabled={sendingBc} className="w-full py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">
                    {sendingBc ? "..." : "نشر وجدولة الآن"}
                  </button>
                </form>

                {/* Left Column: Live Preview & History */}
                <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-5">
                  <h3 className="text-sm font-semibold">{bcForm.display_style === "popup" ? "معاينة الإعلان" : "معاينة الرسالة"}</h3>
                  {bcForm.display_style === "banner" ? (
                    <div className="p-3.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/25 text-[#0D1117] text-xs font-medium flex items-center justify-between">
                      <span>{bcForm.title || "ملخص نوفمبر جاهز. شوف الصورة كاملة."}</span>
                      <X className="w-3.5 h-3.5 opacity-60" />
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#0D1117] text-white p-5 space-y-4 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">MIZAN PLUS</span>
                      <div className="flex justify-center"><MizanLogo variant="horizontal" size="sm" isDark={true} isAr={true} /></div>
                      <h4 className="text-lg font-semibold leading-snug">{bcForm.title || "مساحة أكبر لفهم فلوسك."}</h4>
                      <p className="text-xs text-slate-400">{bcForm.message || "عرض خاص على الاشتراك السنوي."}</p>
                      {bcForm.promo_code && (
                        <div className="p-2.5 rounded-xl bg-[#14191F] border border-white/10 text-xs font-mono flex items-center justify-between">
                          <span>{bcForm.promo_code}</span>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        </div>
                      )}
                      <div className="w-full py-2.5 rounded-xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold">
                        {bcForm.cta_label || "اكتشف Plus"}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <h4 className="text-xs font-semibold text-slate-500">سجل الإشعارات</h4>
                    {notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="flex items-center justify-between gap-2 text-xs py-1.5">
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{n.title}</p>
                          <p className="text-[10px] text-slate-400">{n.display_style} · {n.target_scope}</p>
                        </div>
                        <button onClick={async () => { await fetch("/api/admin/notifications", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: n.id }) }); loadData(); }} className="text-rose-500 hover:underline text-[11px] shrink-0">حذف</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 6. PROMOS (10-promos.png) ==================== */}
          {section === "promos" && (
            <div className="space-y-5">
              <h1 className="text-2xl font-semibold">أكواد واضحة، وحدود محددة.</h1>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!promoCode.trim()) return;
                    setCreatingPromo(true);
                    const res = await fetch("/api/admin/promos", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ code: promoCode.trim().toUpperCase(), reward_type: promoType, discount_percent: Number(promoDiscount) || 0, duration_days: Number(promoDays), max_uses: Number(promoMaxUses) || 100 }),
                    });
                    if (res.ok) { setPromoCode(""); setNotice("تم إنشاء الكود بنجاح ✓"); loadData(); }
                    setCreatingPromo(false);
                  }}
                  className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4"
                >
                  <h3 className="text-sm font-semibold">إنشاء كود جديد</h3>
                  <div><label className="block text-[11px] text-slate-500 mb-1">الكود</label><input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="WELCOME20" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs uppercase font-semibold" /></div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">النوع</label>
                    <select value={promoType} onChange={(e) => setPromoType(e.target.value as any)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium">
                      <option value="discount_percent">خصم %</option>
                      <option value="activate_plus">تفعيل Plus</option>
                    </select>
                  </div>
                  {promoType === "discount_percent" ? (
                    <div><label className="block text-[11px] text-slate-500 mb-1">نسبة الخصم %</label><input type="number" value={promoDiscount} onChange={(e) => setPromoDiscount(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                  ) : (
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">مدة تفعيل Plus</label>
                      <select value={promoDays} onChange={(e) => setPromoDays(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium">
                        <option value="7">7 أيام</option><option value="30">شهر</option><option value="365">سنة</option><option value="0">مدى الحياة</option>
                      </select>
                    </div>
                  )}
                  <div><label className="block text-[11px] text-slate-500 mb-1">الحد الأقصى للاستخدام</label><input type="number" value={promoMaxUses} onChange={(e) => setPromoMaxUses(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                  <button disabled={creatingPromo} className="w-full py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">{creatingPromo ? "..." : "إنشاء الكود"}</button>
                </form>

                <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4 overflow-x-auto">
                  <h3 className="text-sm font-semibold">الأكواد الحالية</h3>
                  <table className="w-full text-xs text-right">
                    <thead className="bg-[#F7F8FA] text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="py-2.5 px-3 font-medium">الكود</th>
                        <th className="py-2.5 px-3 font-medium">الاستخدام</th>
                        <th className="py-2.5 px-3 font-medium">الحالة</th>
                        <th className="py-2.5 px-3 font-medium">حذف</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {promos.map((pr) => (
                        <tr key={pr.id}>
                          <td className="py-3 px-3 font-semibold font-mono">{pr.code}</td>
                          <td className="py-3 px-3 money-val">{pr.used_count} / {pr.max_uses}</td>
                          <td className="py-3 px-3"><span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#0D1117] text-[10px] font-semibold">{pr.used_count >= pr.max_uses ? "مكتمل" : "نشط"}</span></td>
                          <td className="py-3 px-3"><button onClick={async () => { await fetch("/api/admin/promos", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: pr.id }) }); loadData(); }} className="text-rose-500 font-semibold">حذف</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 7. ANALYTICS & CONTROL SETTINGS (10-analytics.png & 10-control-settings.png) ==================== */}
          {section === "analytics" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-semibold">
                    {analyticsSubTab === "audience" ? "اعرف جمهورك. واضبط التجربة." : "إعدادات الموقع والتطبيق"}
                  </h1>
                </div>
                <div className="flex items-center gap-3">
                  <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70">
                    <button onClick={() => setAnalyticsSubTab("audience")} className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${analyticsSubTab === "audience" ? "bg-white shadow-xs" : "text-slate-600"}`}>تحليلات الجمهور</button>
                    <button onClick={() => setAnalyticsSubTab("control")} className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${analyticsSubTab === "control" ? "bg-white shadow-xs" : "text-slate-600"}`}>إعدادات التحكم</button>
                  </div>
                  <button onClick={() => saveSettingsPayload(settings, "تم حفظ التغييرات وتطبيقها فوراً ✓")} disabled={savingSettings} className="px-4 py-2 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">
                    {savingSettings ? "..." : "حفظ التغييرات"}
                  </button>
                </div>
              </div>

              {analyticsSubTab === "audience" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
                    <h3 className="text-sm font-semibold">البلد</h3>
                    {demographics.sortedCountries.map(([c, cnt]) => {
                      const pct = Math.round((cnt / totalCount) * 100);
                      return (
                        <div key={c} className="space-y-1.5 text-xs">
                          <div className="flex justify-between font-medium"><span>{c}</span><span className="money-val">{pct}%</span></div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-[#10B981] rounded-full" style={{ width: `${pct}%` }} /></div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
                    <h3 className="text-sm font-semibold">العمر</h3>
                    {Object.entries(demographics.ages).map(([k, cnt]) => {
                      const pct = Math.round((cnt / totalCount) * 100);
                      return (
                        <div key={k} className="space-y-1.5 text-xs">
                          <div className="flex justify-between font-medium"><span>{k}</span><span className="money-val">{pct}%</span></div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-[#10B981] rounded-full" style={{ width: `${pct}%` }} /></div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
                    <h3 className="text-sm font-semibold">الجنس</h3>
                    {[
                      { label: "ذكر", cnt: demographics.genders.male },
                      { label: "أنثى", cnt: demographics.genders.female },
                      { label: "غير محدد", cnt: demographics.genders.unspecified },
                    ].map((g) => {
                      const pct = Math.round((g.cnt / totalCount) * 100);
                      return (
                        <div key={g.label} className="space-y-1.5 text-xs">
                          <div className="flex justify-between font-medium"><span>{g.label}</span><span className="money-val">{pct}%</span></div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-[#10B981] rounded-full" style={{ width: `${pct}%` }} /></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {analyticsSubTab === "control" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
                      <h3 className="text-sm font-semibold">الباقات والدعوات</h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div><label className="block text-[11px] text-slate-500 mb-1">الاشتراك الشهري</label><input type="number" value={settings.plus_monthly_price} onChange={(e) => setSettings({ ...settings, plus_monthly_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" /></div>
                        <div><label className="block text-[11px] text-slate-500 mb-1">الاشتراك السنوي</label><input type="number" value={settings.plus_yearly_price} onChange={(e) => setSettings({ ...settings, plus_yearly_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" /></div>
                        <div><label className="block text-[11px] text-slate-500 mb-1">مدى الحياة VIP</label><input type="number" value={settings.plus_lifetime_price} onChange={(e) => setSettings({ ...settings, plus_lifetime_price: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" /></div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">مكافأة الدعوة المكتملة (أيام Plus)</label>
                        <input type="number" value={settings.referral_reward_days} onChange={(e) => setSettings({ ...settings, referral_reward_days: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" />
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs font-semibold">تفعيل الدعوات والمكافآت</span>
                        <ToggleSwitch checked={settings.referrals_enabled !== false} onChange={() => setSettings({ ...settings, referrals_enabled: !(settings.referrals_enabled !== false) })} />
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
                      <h3 className="text-sm font-semibold">الإصدار والوصول</h3>
                      <div><label className="block text-[11px] text-slate-500 mb-1">أحدث إصدار</label><input value={settings.min_app_version || "1.0.0"} onChange={(e) => setSettings({ ...settings, min_app_version: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold" /></div>
                      <div><label className="block text-[11px] text-slate-500 mb-1">رابط التحديث (Google Play)</label><input value={settings.force_update_url || ""} onChange={(e) => setSettings({ ...settings, force_update_url: e.target.value })} placeholder="https://play.google.com/..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-semibold">السماح بإنشاء حسابات جديدة</span>
                        <ToggleSwitch checked={settings.allow_new_signups !== false} onChange={() => setSettings({ ...settings, allow_new_signups: !(settings.allow_new_signups !== false) })} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div><p className="text-xs font-semibold">وضع الصيانة</p><p className="text-[10px] text-slate-400">يظهر لجميع المستخدمين.</p></div>
                        <ToggleSwitch checked={Boolean(settings.maintenance_mode)} onChange={() => setSettings({ ...settings, maintenance_mode: !settings.maintenance_mode })} />
                      </div>
                    </div>
                  </div>


                  {/* Google AdMob Control Panel */}
                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold">التحكم في إعلانات جوجل (Google AdMob)</h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">تظهر لمستخدمي الباقة المجانية فقط. تحكم في النوع والمكان والمؤقت.</p>
                      </div>
                      <ToggleSwitch
                        checked={settings.ads_enabled_global !== false}
                        onChange={() => setSettings({ ...settings, ads_enabled_global: !(settings.ads_enabled_global !== false) })}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                      <div className="p-4 rounded-xl bg-[#F7F8FA] space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-semibold">إعلان بانر صغير أسفل التطبيق</p>
                            <p className="text-[10px] text-slate-400">شريط إعلاني غير مزعج أسفل الشاشة.</p>
                          </div>
                          <ToggleSwitch
                            checked={settings.ads_banner_enabled !== false}
                            onChange={() => setSettings({ ...settings, ads_banner_enabled: !(settings.ads_banner_enabled !== false) })}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">أماكن ظهور البانر</label>
                          <select
                            value={settings.ads_banner_placement || "all"}
                            onChange={(e) => setSettings({ ...settings, ads_banner_placement: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium"
                          >
                            <option value="all">كل الشاشات الرئيسية</option>
                            <option value="home">الرئيسية فقط</option>
                            <option value="transactions">المعاملات فقط</option>
                          </select>
                        </div>
                      </div>

                      <div className="p-4 rounded-xl bg-[#F7F8FA] space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-semibold">إعلان كامل الشاشة (Interstitial)</p>
                            <p className="text-[10px] text-slate-400">يظهر بملء الشاشة حسب المؤقت المحدد.</p>
                          </div>
                          <ToggleSwitch
                            checked={settings.ads_interstitial_enabled !== false}
                            onChange={() => setSettings({ ...settings, ads_interstitial_enabled: !(settings.ads_interstitial_enabled !== false) })}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">يظهر كل كام دقيقة؟</label>
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={settings.ads_interstitial_interval_min ?? 5}
                            onChange={(e) => setSettings({ ...settings, ads_interstitial_interval_min: Math.max(1, Number(e.target.value) || 5) })}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">AdMob Banner Unit ID</label>
                        <input value={settings.admob_banner_id || ""} onChange={(e) => setSettings({ ...settings, admob_banner_id: e.target.value })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">AdMob Interstitial Unit ID</label>
                        <input value={settings.admob_interstitial_id || ""} onChange={(e) => setSettings({ ...settings, admob_interstitial_id: e.target.value })} placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono" />
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
                    <h3 className="text-sm font-semibold">الدعم وروابط السياسات</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div><label className="block text-[11px] text-slate-500 mb-1">البريد الإلكتروني</label><input value={settings.support_contact || ""} onChange={(e) => setSettings({ ...settings, support_contact: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                      <div><label className="block text-[11px] text-slate-500 mb-1">واتساب الدعم</label><input value={settings.support_whatsapp || ""} onChange={(e) => setSettings({ ...settings, support_whatsapp: e.target.value })} placeholder="+20..." className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                      <div><label className="block text-[11px] text-slate-500 mb-1">سياسة الخصوصية URL</label><input value={settings.privacy_policy_url || ""} onChange={(e) => setSettings({ ...settings, privacy_policy_url: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                    </div>
                  </div>

                  {/* إدارة الاشتراكات السريعة وأسعارها (تظهر تلقائياً في تطبيق Flutter) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">إدارة الاشتراكات السريعة والأسعار</h3>
                        <p className="text-[11px] text-slate-500">أضف أو عدّل أسعار الاشتراكات الجاهزة — تظهر وتتحّدث تلقائياً في تطبيق الموبايل.</p>
                      </div>
                      <button
                        disabled={savingSettings}
                        onClick={() => saveSettingsPayload(settings, "تم حفظ قائمة الاشتراكات السريعة والأسعار ✓")}
                        className="px-4 py-2 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-bold shrink-0"
                      >
                        حفظ الأسعار
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                      <input
                        placeholder="الاسم بالعربي (مثال: شاهد VIP)"
                        value={newPresetNameAr}
                        onChange={(e) => setNewPresetNameAr(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <input
                        placeholder="Name EN (e.g. Shahid VIP)"
                        value={newPresetName}
                        onChange={(e) => setNewPresetName(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <input
                        type="number"
                        placeholder="السعر الشهري"
                        value={newPresetAmount}
                        onChange={(e) => setNewPresetAmount(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Number(newPresetAmount);
                          if ((!newPresetName.trim() && !newPresetNameAr.trim()) || !amt) return;
                          const nextList = [
                            ...(Array.isArray(settings.subscription_presets) ? settings.subscription_presets : []),
                            {
                              name: newPresetName.trim() || newPresetNameAr.trim(),
                              nameAr: newPresetNameAr.trim() || newPresetName.trim(),
                              amount: amt,
                            },
                          ];
                          setSettings({ ...settings, subscription_presets: nextList });
                          setNewPresetName("");
                          setNewPresetNameAr("");
                          setNewPresetAmount("");
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                      >
                        + إضافة اشتراك سريع
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(Array.isArray(settings.subscription_presets) ? settings.subscription_presets : []).map((pr: any, idx: number) => (
                        <div key={idx} className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <input
                            value={pr.nameAr || ""}
                            onChange={(e) => {
                              const list = [...settings.subscription_presets];
                              list[idx] = { ...list[idx], nameAr: e.target.value };
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            placeholder="الاسم عربي"
                          />
                          <input
                            value={pr.name || ""}
                            onChange={(e) => {
                              const list = [...settings.subscription_presets];
                              list[idx] = { ...list[idx], name: e.target.value };
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                            placeholder="Name EN"
                          />
                          <input
                            type="number"
                            value={pr.amount || 0}
                            onChange={(e) => {
                              const list = [...settings.subscription_presets];
                              list[idx] = { ...list[idx], amount: Number(e.target.value) || 0 };
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const list = settings.subscription_presets.filter((_: any, i: number) => i !== idx);
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold"
                          >
                            حذف
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* إدارة سياسة الخصوصية الكاملة + إرسال إشعار وإلزام العملاء بالموافقة */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">سياسة الخصوصية وشروط الاستخدام (إصدار v{settings.privacy_policy_version || 1})</h3>
                        <p className="text-[11px] text-slate-500">عند النشر كـ «تحديث إلزامي»، يصل إشعار لجميع العملاء وتظهر لهم شاشة الموافقة عند فتح التطبيق.</p>
                      </div>
                    </div>
                    <textarea
                      rows={8}
                      value={settings.privacy_policy_text || ""}
                      onChange={(e) => setSettings({ ...settings, privacy_policy_text: e.target.value })}
                      placeholder="اكتب نص سياسة الخصوصية الكامل هنا..."
                      className="w-full p-3 rounded-xl border border-slate-200 text-xs leading-6"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={savingSettings}
                        onClick={() => saveSettingsPayload(settings, "تم حفظ نص سياسة الخصوصية ✓")}
                        className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold"
                      >
                        حفظ النص فقط
                      </button>
                      <button
                        disabled={savingSettings}
                        onClick={async () => {
                          const nextVer = Number(settings.privacy_policy_version || 1) + 1;
                          const nextSettings = { ...settings, privacy_policy_version: nextVer };
                          await saveSettingsPayload(nextSettings, `تم نشر سياسة الخصوصية (إصدار v${nextVer}) وإرسال إشعار للعملاء ✓`);
                          await fetch("/api/admin/notifications", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              title: "تحديث سياسة الخصوصية",
                              message: "قامت الإدارة بتحديث سياسة الخصوصية وشروط الاستخدام. يرجى مراجعتها والموافقة عليها للمتابعة.",
                              type: "system",
                              display_style: "banner",
                              target_scope: "all",
                              push_to_device: true,
                              is_active: true,
                            }),
                          }).catch(() => {});
                          loadData();
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-bold"
                      >
                        نشر تحديث إلزامي (v{Number(settings.privacy_policy_version || 1) + 1}) + إرسال إشعار للعملاء
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ==================== CUSTOMER DETAILS SLIDE-OVER DRAWER (10-user-details.png) ==================== */}
      {drawerUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end" onClick={() => setDrawerUser(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-white h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">تفاصيل العميل</h2>
                <button onClick={() => setDrawerUser(null)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"><X className="w-4 h-4" /></button>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0D1117] text-[#10B981] font-semibold flex items-center justify-center text-base">
                  {(drawerUser.full_name || "م").charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{drawerUser.full_name || "مستخدم"}</h3>
                  <p className="text-[11px] text-slate-400">{drawerUser.user_code} · {drawerUser.email}</p>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1.5">تغيير الباقة إلى</label>
                  <select value={drawerPlan} onChange={(e) => setDrawerPlan(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 font-semibold">
                    <option value="free">Free</option>
                    <option value="monthly">Plus شهري</option>
                    <option value="yearly">Plus سنوي</option>
                    <option value="lifetime">Plus مدى الحياة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1.5">ملاحظة إدارية</label>
                  <input value={drawerNote} onChange={(e) => setDrawerNote(e.target.value)} placeholder="سبب التعديل..." className="w-full p-3 rounded-xl border border-slate-200" />
                </div>
                <button
                  onClick={async () => {
                    await fetch("/api/admin/subscriptions", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "update_plan", userId: drawerUser.id, billingCycle: drawerPlan, status: "approved" }),
                    });
                    setDrawerUser(null);
                    setNotice("تم تحديث باقة العميل بنجاح ✓");
                    loadData();
                  }}
                  className="w-full py-3 rounded-xl bg-[#10B981] text-[#0D1117] font-semibold"
                >
                  حفظ التعديل
                </button>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h4 className="text-xs font-semibold">الوصول للحساب</h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/subscriptions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "moderate_user", userId: drawerUser.id, accountStatus: drawerUser.account_status === "suspended" ? "active" : "suspended", suspendDays: 7, banReason: drawerNote || "مراجعة الحساب" }),
                      });
                      setDrawerUser(null);
                      loadData();
                    }}
                    className="py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    {drawerUser.account_status === "suspended" ? "فك الإيقاف" : "إيقاف مؤقت"}
                  </button>
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/subscriptions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ action: "moderate_user", userId: drawerUser.id, accountStatus: drawerUser.account_status === "banned" ? "active" : "banned", banReason: drawerNote || "مخالفة الشروط" }),
                      });
                      setDrawerUser(null);
                      loadData();
                    }}
                    className="py-2.5 rounded-xl bg-[#C8433E] text-white text-xs font-semibold"
                  >
                    {drawerUser.account_status === "banned" ? "فك الحظر" : "حظر الحساب"}
                  </button>
                </div>
                {drawerUser.role !== "admin" && (
                  <button
                    onClick={async () => {
                      const confirmed = window.confirm(`هل أنت متأكد من حذف حساب «${drawerUser.full_name || drawerUser.email}» وجميع بياناته نهائياً؟ لا يمكن التراجع عن هذه الخطوة.`);
                      if (!confirmed) return;
                      const res = await fetch("/api/admin/users/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ userId: drawerUser.id }),
                      });
                      const json = await res.json().catch(() => ({}));
                      if (res.ok) {
                        setDrawerUser(null);
                        setNotice("تم حذف حساب العميل وجميع بياناته نهائياً ✓");
                        loadData();
                      } else {
                        setError(json?.error || "تعذر حذف الحساب.");
                      }
                    }}
                    className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition"
                  >
                    حذف الحساب نهائياً
                  </button>
                )}
                <p className="text-[11px] text-slate-400 bg-[#F7F8FA] p-3 rounded-xl">تغيير الاشتراك لا يغيّر معاملات العميل المسجلة.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EMERGENCY CONFIRMATION MODAL (10-confirm.png) ==================== */}
      {emergencyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setEmergencyModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl text-center">
            <h3 className="text-lg font-semibold">
              {emergencyModal === "maintenance"
                ? settings.maintenance_mode ? "إيقاف وضع الصيانة؟" : "تفعيل وضع الصيانة للجميع؟"
                : settings.force_update_enabled ? "إيقاف التحديث الإجباري؟" : "تفعيل التحديث الإجباري للكل؟"}
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {emergencyModal === "maintenance"
                ? "سيظهر تنبيه الصيانة لكل المستخدمين ولن يتمكنوا من استخدام التطبيق حتى إيقافه."
                : "سيُطلب من جميع المستخدمين تحديث التطبيق من Google Play قبل المتابعة."}
            </p>
            <div className="text-right">
              <label className="block text-[11px] text-slate-500 mb-1">سبب الإجراء</label>
              <input value={emergencyReason} onChange={(e) => setEmergencyReason(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs" />
            </div>
            <div className="space-y-2 pt-1">
              <button
                onClick={async () => {
                  const nextSettings =
                    emergencyModal === "maintenance"
                      ? { ...settings, maintenance_mode: !settings.maintenance_mode, maintenance_message: emergencyReason }
                      : { ...settings, force_update_enabled: !settings.force_update_enabled };
                  await saveSettingsPayload(nextSettings, "تم تطبيق إجراء الطوارئ فوراً ✓");
                  setEmergencyModal(null);
                }}
                className="w-full py-3 rounded-xl bg-[#C8433E] text-white text-xs font-semibold"
              >
                {emergencyModal === "maintenance" ? "تأكيد تفعيل الصيانة" : "تأكيد التحديث الإجباري"}
              </button>
              <button onClick={() => setEmergencyModal(null)} className="w-full py-3 rounded-xl bg-[#F7F8FA] text-slate-700 text-xs font-semibold">
                رجوع بدون تغيير
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
