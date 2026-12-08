// @ts-nocheck
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Users,
  CreditCard,
  RefreshCw,
  Tag,
  CheckCircle2,
  LayoutDashboard,
  Sliders,
  AlertTriangle,
  BarChart3,
  Image as ImageIcon,
  Download,
  X,
  Bell,
  Search,
  Clock,
  ShieldCheck,
  Wallet,
  Calendar,
  Plane,
  Mic,
  MessageSquare,
  Copy,
  Menu,
  Sun,
  Moon,
  Sparkles,
  Crown,
  Smartphone,
  UserCheck,
  History,
} from "lucide-react";
import { normalizePlan } from "@/lib/plan-limits";
import { MizanLogo } from "@/components/MizanLogo";
import { IconGoldBar, IconAdvisor, IconScanAI, IconBars } from "@/components/MizanIcons";

type AdminSection =
  | "overview"
  | "features"
  | "users"
  | "payments"
  | "broadcast"
  | "promos"
  | "analytics";

function ToggleSwitch({
  checked,
  onChange,
  isDark = false,
}: {
  checked: boolean;
  onChange: () => void;
  isDark?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`w-12 h-6.5 rounded-full p-0.5 transition-all flex items-center shrink-0 ${
        checked
          ? "bg-[#2563EB] justify-start shadow-[0_2px_10px_rgba(37,99,235,0.35)]"
          : isDark
          ? "bg-slate-700 justify-end"
          : "bg-slate-200 justify-end"
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-white shadow-sm transition-transform" />
    </button>
  );
}

export default function AdminPage() {
  const [section, setSection] = useState<AdminSection>("overview");
  const [analyticsSubTab, setAnalyticsSubTab] = useState<"audience" | "control">("audience");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const [payments, setPayments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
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
  const [savingSettings, setSavingSettings] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Quick Global Search Popover
  const [quickQuery, setQuickQuery] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);

  // Users & Drawer State
  const [search, setSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState<"all" | "plus" | "blocked">("all");
  const [drawerUser, setDrawerUser] = useState<any>(null);
  const [drawerPlan, setDrawerPlan] = useState("free");
  const [drawerNote, setDrawerNote] = useState("");

  // Direct Admin Plan Grant State (No Google Play subscription required)
  const [grantIdentifier, setGrantIdentifier] = useState("");
  const [grantCycle, setGrantCycle] = useState<"monthly" | "yearly" | "lifetime" | "free">("yearly");
  const [grantNote, setGrantNote] = useState("");
  const [grantBusy, setGrantBusy] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState<"all" | "google_play" | "admin" | "pending">("all");

  // Presets State
  const [newPresetName, setNewPresetName] = useState("");
  const [newPresetNameAr, setNewPresetNameAr] = useState("");
  const [newPresetAmount, setNewPresetAmount] = useState("");

  // Legacy Payment Review State
  const [reviewPayment, setReviewPayment] = useState<any>(null);
  const [reviewDuration, setReviewDuration] = useState("yearly");

  // Emergency Confirmation Modal
  const [emergencyModal, setEmergencyModal] = useState<null | "maintenance" | "force_update">(null);
  const [emergencyReason, setEmergencyReason] = useState("تحديث خدمات التطبيق");

  // Promo Form
  const [promoCode, setPromoCode] = useState("");
  const [promoType, setPromoType] = useState<"discount_percent" | "activate_plus">("discount_percent");
  const [promoDiscount, setPromoDiscount] = useState("20");
  const [promoDays, setPromoDays] = useState("30");
  const [promoMaxUses, setPromoMaxUses] = useState("100");
  const [creatingPromo, setCreatingPromo] = useState(false);

  // Broadcast Form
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

  useEffect(() => {
    try {
      const saved = localStorage.getItem("mizan_admin_theme");
      if (saved === "dark") setIsDark(true);
    } catch {}
    loadData();
  }, []);

  function toggleAdminTheme() {
    const next = !isDark;
    setIsDark(next);
    try {
      localStorage.setItem("mizan_admin_theme", next ? "dark" : "light");
    } catch {}
  }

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
      setAuditLogs(Array.isArray(data.auditLogs) ? data.auditLogs : []);
      setNotifications(Array.isArray(bcData.notifications) ? bcData.notifications : []);
      if (data.settings) setSettings((prev: any) => ({ ...prev, ...data.settings }));
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء الاتصال بالسيرفر.");
    } finally {
      setLoading(false);
    }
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
      if (data.settings) setSettings((prev: any) => ({ ...prev, ...data.settings }));
      setNotice(successMsg);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleDirectAdminGrant(e: any) {
    e.preventDefault();
    if (!grantIdentifier.trim()) {
      setError("أدخل البريد الإلكتروني أو كود العميل (MZ-XXXXX) أولاً.");
      return;
    }
    setGrantBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_plan",
          identifier: grantIdentifier.trim(),
          billingCycle: grantCycle,
          note: grantNote.trim() || "منح إداري مباشر من لوحة التحكم",
          status: "approved",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "تعذر تحويل باقة الحساب.");
        return;
      }
      setNotice(
        grantCycle === "free"
          ? `تم إرجاع الحساب (${grantIdentifier.trim()}) إلى الباقة المجانية Free ✓`
          : `تم منح باقة Plus (${
              grantCycle === "lifetime" ? "مدى الحياة VIP" : grantCycle === "yearly" ? "سنوي" : "شهري"
            }) للحساب (${grantIdentifier.trim()}) بدون اشتراك متجر بلاي ✓`
      );
      setGrantIdentifier("");
      setGrantNote("");
      loadData();
    } finally {
      setGrantBusy(false);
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
      ["User ID", "Name", "Email", "Plan", "Cycle", "Source", "Status", "Country", "Age", "Gender", "AI Used"],
      ...users.map((u) => [
        u.user_code || "",
        (u.full_name || "").replace(/,/g, " "),
        u.email || "",
        u.plan || "free",
        u.plan_billing_cycle || "free",
        u.plan_source || "free",
        u.account_status || "active",
        u.country || "",
        u.age || "",
        u.gender || "",
        u.ai_requests_used || 0,
      ]),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" })
    );
    a.download = `mizan-users-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  }

  const plusUsers = users.filter(
    (u) => normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle) === "plus"
  );
  const freeCount = Math.max(0, users.length - plusUsers.length);
  const pendingPayments = payments.filter((p) => p.status === "pending");
  const googlePlayActivations = payments.filter((p) =>
    String(p.method || "").toLowerCase().includes("google play")
  );
  const adminGrantActivations = payments.filter(
    (p) =>
      String(p.method || "").includes("إداري") ||
      String(p.method || "").toLowerCase().includes("admin")
  );
  const totalAi = users.reduce((s, u) => s + (Number(u.ai_requests_used) || 0), 0);
  const conversionRate =
    users.length > 0 ? ((plusUsers.length / users.length) * 100).toFixed(1) : "0.0";

  const demographics = useMemo(() => {
    const countries: Record<string, number> = {};
    const genders = { male: 0, female: 0, unspecified: 0 };
    const ages: Record<string, number> = { "18-24": 0, "25-34": 0, "35-45": 0, أخرى: 0 };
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
      sortedCountries: Object.entries(countries)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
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
    if (filterPlan === "blocked")
      return u.account_status === "banned" || u.account_status === "suspended";
    return true;
  });

  const filteredPayments = payments.filter((p) => {
    const m = String(p.method || "").toLowerCase();
    if (paymentFilter === "google_play") return m.includes("google play");
    if (paymentFilter === "admin") return m.includes("admin") || String(p.method || "").includes("إداري");
    if (paymentFilter === "pending") return p.status === "pending";
    return true;
  });

  const quickMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return users
      .filter(
        (u) =>
          (u.full_name || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q) ||
          (u.user_code || "").toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [quickQuery, users]);

  const navItems: { id: AdminSection; label: string; icon: any; badge?: number }[] = [
    { id: "overview", label: "نظرة عامة", icon: LayoutDashboard },
    { id: "users", label: "العملاء والحسابات", icon: Users, badge: users.length },
    {
      id: "payments",
      label: "اشتراكات Play والمنح اليدوي",
      icon: CreditCard,
      badge: pendingPayments.length || undefined,
    },
    { id: "features", label: "تشغيل وإيقاف الميزات", icon: Sliders },
    { id: "broadcast", label: "الإشعارات والعروض", icon: Bell },
    { id: "promos", label: "أكواد الخصم والتفعيل", icon: Tag },
    { id: "analytics", label: "التحليلات والإعدادات", icon: BarChart3 },
  ];

  const totalCount = Math.max(1, users.length);

  // Theme tokens matching Figma Redesign 2.0
  const pageBg = isDark ? "bg-[#0B0F14] text-slate-100" : "bg-[#F2F4F8] text-[#0B1220]";
  const cardCls = isDark
    ? "bg-[#121821] border border-[#1F2937] shadow-[0_8px_24px_rgba(0,0,0,0.28)] rounded-[26px]"
    : "bg-white border border-slate-200/70 shadow-[0_8px_28px_rgba(10,18,33,0.05)] rounded-[26px]";
  const subBoxCls = isDark
    ? "bg-[#17202D] border border-[#243244] rounded-2xl"
    : "bg-[#F6F8FC] border border-slate-200/80 rounded-2xl";
  const inputCls = isDark
    ? "bg-[#0E141C] border border-[#243244] text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
    : "bg-[#F8FAFD] border border-slate-200 text-[#0B1220] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none";
  const mutedText = isDark ? "text-slate-400" : "text-slate-500";
  const tableHeadCls = isDark
    ? "bg-[#161E2A] text-slate-400 border-b border-[#1F2937]"
    : "bg-[#F7F9FC] text-slate-500 border-b border-slate-100";
  const tableDivideCls = isDark ? "divide-[#1F2937]" : "divide-slate-100";

  return (
    <div dir="rtl" className={`min-h-screen ${pageBg} flex flex-col lg:flex-row transition-colors`}>
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Floating Royal-Blue Gradient RTL Sidebar (Figma Redesign 2.0) */}
      <aside
        className={`${
          mobileMenuOpen ? "flex" : "hidden lg:flex"
        } fixed lg:sticky top-0 lg:top-4 inset-y-0 right-0 z-40 w-72 lg:w-[276px] lg:my-4 lg:mr-4 lg:h-[calc(100vh-2rem)] lg:rounded-[30px] bg-gradient-to-b from-[#0A2E9E] via-[#1B49C8] to-[#061547] text-white p-5 flex-col justify-between gap-6 shrink-0 overflow-y-auto shadow-[0_18px_45px_rgba(15,52,166,0.32)] border border-white/15`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div>
              <MizanLogo variant="horizontal" size="sm" isDark={true} isAr={true} />
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/12 border border-white/15 text-[10px] text-blue-100 font-semibold">
                <Crown className="w-3 h-3 text-[#E5C07B]" />
                <span>لوحة التحكم الرئيسية · v2.0</span>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-2 rounded-xl bg-white/15 text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setSection(item.id);
                    setReviewPayment(null);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-xs transition-all ${
                    active
                      ? "bg-white text-[#1238B8] font-extrabold shadow-[0_6px_18px_rgba(0,0,0,0.18)]"
                      : "text-blue-100/85 hover:bg-white/12 hover:text-white font-semibold"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#2563EB]" : ""}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        active ? "bg-[#2563EB]/12 text-[#1238B8]" : "bg-white/15 text-white"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-white/15">
          <button
            onClick={() => saveSettingsPayload(settings, "تم إرسال تحديث فوري لجميع أجهزة العملاء ✓")}
            disabled={savingSettings}
            className="w-full py-2.5 px-3.5 rounded-2xl bg-[#10B981] hover:opacity-95 text-[#06131F] text-xs font-extrabold flex items-center justify-center gap-2 transition shadow-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${savingSettings ? "animate-spin" : ""}`} />
            <span>مزامنة فورية لكل الأجهزة</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={loadData}
              className="py-2.5 px-3 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>تحديث</span>
            </button>
            <Link
              href="/dashboard"
              className="py-2.5 px-3 rounded-2xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>التطبيق</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Floating Utility Header Bar */}
        <header
          className={`sticky top-0 z-20 backdrop-blur-xl px-5 sm:px-8 py-3.5 flex items-center justify-between gap-3 border-b ${
            isDark
              ? "bg-[#0B0F14]/85 border-[#1F2937]"
              : "bg-[#F2F4F8]/85 border-slate-200/80"
          }`}
        >
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className={`lg:hidden p-2.5 rounded-2xl border ${
                isDark ? "bg-[#121821] border-[#1F2937]" : "bg-white border-slate-200"
              }`}
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Global Instant User Search with Autocomplete Popover */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3" />
              <input
                value={quickQuery}
                onFocus={() => setQuickOpen(true)}
                onBlur={() => setTimeout(() => setQuickOpen(false), 180)}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  setQuickOpen(true);
                }}
                placeholder="بحث فوري عن عميل بالاسم أو البريد أو MZ-ID..."
                className={`w-full ps-10 pe-4 py-2.5 rounded-2xl text-xs font-medium ${
                  isDark
                    ? "bg-[#121821] border border-[#1F2937] text-white placeholder:text-slate-500"
                    : "bg-white border border-slate-200/80 text-[#0B1220] placeholder:text-slate-400 shadow-xs"
                } focus:outline-none focus:border-[#2563EB]`}
              />
              {quickOpen && quickMatches.length > 0 && (
                <div
                  className={`absolute top-12 inset-x-0 z-50 p-2 rounded-2xl border shadow-2xl ${
                    isDark ? "bg-[#121821] border-[#243244]" : "bg-white border-slate-200"
                  }`}
                >
                  <p className={`px-3 py-1 text-[10px] font-bold ${mutedText}`}>
                    نتائج سريعة — اضغط لفتح ملف العميل وتعديل باقته
                  </p>
                  {quickMatches.map((u) => {
                    const eff = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onMouseDown={() => {
                          setDrawerUser(u);
                          setDrawerPlan(eff === "free" ? "free" : u.plan_billing_cycle || "lifetime");
                          setDrawerNote("");
                          setQuickOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-xl text-right flex items-center justify-between gap-2 text-xs transition ${
                          isDark ? "hover:bg-white/5" : "hover:bg-slate-50"
                        }`}
                      >
                        <div>
                          <p className="font-bold">{u.full_name || "مستخدم"}</p>
                          <p className={`text-[10px] ${mutedText}`}>
                            {u.user_code} · {u.email}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            eff === "plus"
                              ? "bg-[#10B981]/15 text-[#10B981]"
                              : "bg-slate-500/10 text-slate-500"
                          }`}
                        >
                          {eff === "plus" ? "PLUS" : "FREE"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex px-3 py-1.5 rounded-full text-[11px] font-bold items-center gap-1.5 ${
                isDark
                  ? "bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30"
                  : "bg-[#10B981]/12 text-[#065F46] border border-[#10B981]/25"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              Supabase & Play متصل
            </span>

            {/* Light / Dark Mode Switcher */}
            <button
              onClick={toggleAdminTheme}
              title={isDark ? "التحويل للوضع النهاري" : "التحويل للوضع الليلي"}
              className={`px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition ${
                isDark
                  ? "bg-[#121821] border-[#1F2937] text-[#E5C07B] hover:bg-[#17202D]"
                  : "bg-white border-slate-200/80 text-slate-700 hover:bg-slate-50 shadow-xs"
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-[#2563EB]" />}
              <span className="hidden md:inline">{isDark ? "نهاري" : "ليلي"}</span>
            </button>

            <div
              className={`flex items-center gap-2 ps-1.5 pe-3 py-1 rounded-full border ${
                isDark ? "bg-[#121821] border-[#1F2937]" : "bg-white border-slate-200/80 shadow-xs"
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#2563EB] to-[#0F2F9C] text-white text-xs font-extrabold flex items-center justify-center">
                م
              </div>
              <span className="text-xs font-bold hidden sm:inline">Super Admin</span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-6xl w-full mx-auto space-y-6">
          {notice && (
            <div className="p-4 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/35 text-[#10B981] text-xs font-bold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> {notice}
              </span>
              <button onClick={() => setNotice("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-500/12 border border-rose-500/35 text-rose-500 text-xs font-bold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
              </span>
              <button onClick={() => setError("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ==================== 1. OVERVIEW ==================== */}
          {section === "overview" && (
            <div className="space-y-6">
              {/* Royal-Blue Kiwe-Style Hero Header */}
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6 sm:p-7 shadow-[0_16px_38px_rgba(37,99,235,0.24)] flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>مركز القيادة والتحكم اللحظي · Mizan AI 2.0</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold">
                    الصورة الكاملة، في مكان واحد.
                  </h1>
                  <p className="text-xs text-blue-100/90">
                    {new Date().toLocaleDateString("ar-EG", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    · الدفع في التطبيق تلقائي عبر Google Play مع صلاحية المنح اليدوي الكاملة من هنا.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => setSection("payments")}
                    className="px-4 py-2.5 rounded-2xl bg-white text-[#1238B8] hover:bg-blue-50 text-xs font-extrabold flex items-center gap-2 shadow-md transition"
                  >
                    <UserCheck className="w-4 h-4 text-[#2563EB]" />
                    <span>منح باقة لحساب يدوياً</span>
                  </button>
                  <button
                    onClick={exportUsersCSV}
                    className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold flex items-center gap-2 backdrop-blur-md transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>تصدير العملاء CSV</span>
                  </button>
                </div>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className={`${cardCls} p-5 space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${mutedText}`}>إجمالي العملاء</span>
                    <div className="w-10 h-10 rounded-2xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold money-val">
                    {users.length.toLocaleString()}
                  </div>
                  <p className="text-[11px] font-bold text-[#10B981]">نشط ومحدث لحظياً</p>
                </div>

                <div className={`${cardCls} p-5 space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${mutedText}`}>مشتركو Plus</span>
                    <div className="w-10 h-10 rounded-2xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center">
                      <Crown className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold money-val">
                    {plusUsers.length.toLocaleString()}
                  </div>
                  <p className="text-[11px] font-bold text-[#10B981]">
                    نسبة التحويل {conversionRate}%
                  </p>
                </div>

                <div className={`${cardCls} p-5 space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${mutedText}`}>تفعيلات Google Play</span>
                    <div className="w-10 h-10 rounded-2xl bg-[#00875F]/15 text-[#00875F] flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold money-val">
                    {googlePlayActivations.length}
                  </div>
                  <p className={`text-[11px] font-semibold ${mutedText}`}>
                    + {adminGrantActivations.length} منح إداري مباشر
                  </p>
                </div>

                <div className={`${cardCls} p-5 space-y-2.5`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${mutedText}`}>استهلاك Gemini AI</span>
                    <div className="w-10 h-10 rounded-2xl bg-[#E5C07B]/20 text-[#D99B26] flex items-center justify-center">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="text-3xl font-extrabold money-val">
                    {totalAi.toLocaleString()}
                  </div>
                  <p className="text-[11px] font-bold text-[#2563EB]">المستشار + OCR + الصوت</p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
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
                    <div className={`lg:col-span-2 ${cardCls} p-6 space-y-4`}>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-extrabold">نمو التسجيلات الجديدة</h3>
                        <span className={`text-xs font-semibold ${mutedText}`}>آخر 7 أيام</span>
                      </div>
                      <div className="h-44 flex items-end justify-between gap-3 pt-4" dir="ltr">
                        {days.map((d, i) => {
                          const hPct =
                            d.count > 0 ? Math.max(18, Math.round((d.count / maxD) * 100)) : 12;
                          return (
                            <div
                              key={i}
                              className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                            >
                              <span className={`text-[11px] font-bold ${mutedText} money-val`}>
                                {d.count}
                              </span>
                              <div
                                className="w-full rounded-t-xl bg-gradient-to-t from-[#1D4ED8] to-[#60A5FA] transition-all"
                                style={{ height: `${hPct}%` }}
                              />
                              <span className={`text-[11px] font-semibold ${mutedText}`}>
                                {d.letter}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <p className={`text-[11px] ${mutedText} text-end`}>
                        إجمالي التسجيلات آخر أسبوع: <strong>{weekSum}</strong> مستخدم
                      </p>
                    </div>
                  );
                })()}

                {(() => {
                  const r = 40;
                  const circ = 2 * Math.PI * r;
                  const plusFrac = plusUsers.length / totalCount;
                  const plusDash = plusFrac * circ;
                  return (
                    <div className={`${cardCls} p-6 flex flex-col justify-between space-y-4`}>
                      <h3 className="text-sm font-extrabold">توزيع الباقات الحالية</h3>
                      <div className="flex items-center justify-between gap-4 my-auto">
                        <div className="space-y-3 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-[#2563EB]" />
                            <span className={mutedText}>
                              Plus · <strong className="money-val">{plusUsers.length}</strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-slate-300" />
                            <span className={mutedText}>
                              Free · <strong className="money-val">{freeCount}</strong>
                            </span>
                          </div>
                        </div>
                        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                          <svg width="128" height="128" viewBox="0 0 100 100" className="-rotate-90">
                            <circle
                              cx="50"
                              cy="50"
                              r={r}
                              fill="none"
                              stroke={isDark ? "#1F2937" : "#E2E8F0"}
                              strokeWidth="11"
                            />
                            <circle
                              cx="50"
                              cy="50"
                              r={r}
                              fill="none"
                              stroke="#2563EB"
                              strokeWidth="11"
                              strokeLinecap="round"
                              strokeDasharray={`${plusDash} ${circ}`}
                            />
                          </svg>
                          <div className="absolute text-center">
                            <div className="text-lg font-extrabold money-val">{users.length}</div>
                            <div className={`text-[10px] ${mutedText}`}>مستخدم</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Latest Subscriptions & Grants Feed */}
              <div className={`${cardCls} p-6 space-y-4`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold">آخر تفعيلات الاشتراكات (Google Play والمنح اليدوي)</h3>
                    <p className={`text-[11px] ${mutedText}`}>
                      توثيق فوري لكل اشتراك تم عبر متجر جوجل بلاي أو تم منحه يدوياً من الإدارة.
                    </p>
                  </div>
                  <button
                    onClick={() => setSection("payments")}
                    className="text-xs font-extrabold text-[#2563EB] hover:underline"
                  >
                    إدارة الباقات والمنح اليدوي ←
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right">
                    <thead className={tableHeadCls}>
                      <tr>
                        <th className="py-3 px-4 font-bold">العميل</th>
                        <th className="py-3 px-4 font-bold">مصدر التفعيل</th>
                        <th className="py-3 px-4 font-bold">الدورة / المبلغ</th>
                        <th className="py-3 px-4 font-bold">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${tableDivideCls}`}>
                      {payments.slice(0, 5).map((p) => {
                        const isPlay = String(p.method || "").toLowerCase().includes("google play");
                        const isAdminGrant =
                          String(p.method || "").includes("إداري") ||
                          String(p.method || "").toLowerCase().includes("admin");
                        return (
                          <tr key={p.id}>
                            <td className="py-3.5 px-4 font-bold">{p.user_email}</td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                                  isPlay
                                    ? "bg-[#00875F]/15 text-[#00875F]"
                                    : isAdminGrant
                                    ? "bg-[#2563EB]/15 text-[#2563EB]"
                                    : "bg-slate-500/10 text-slate-500"
                                }`}
                              >
                                {isPlay
                                  ? "تلقائي · Google Play"
                                  : isAdminGrant
                                  ? "منح إداري محمي"
                                  : p.method}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-semibold money-val">
                              {p.billing_cycle || "plus"} · {Number(p.amount) > 0 ? `${p.amount} EGP` : "مجاني / إداري"}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                  p.status === "pending"
                                    ? "bg-amber-500/15 text-amber-600"
                                    : p.status === "approved"
                                    ? "bg-[#10B981]/15 text-[#10B981]"
                                    : "bg-rose-500/15 text-rose-500"
                                }`}
                              >
                                {p.status === "pending"
                                  ? "قيد المراجعة"
                                  : p.status === "approved"
                                  ? "مفعّل ✓"
                                  : "مرفوض"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {payments.length === 0 && (
                        <tr>
                          <td colSpan={4} className={`py-6 text-center ${mutedText}`}>
                            لا توجد سجلات تفعيل بعد.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Emergency Controls Footer */}
              <div className={`${cardCls} p-5 flex flex-wrap items-center justify-between gap-3`}>
                <div>
                  <p className="text-xs font-extrabold">بروتوكول الطوارئ والأمان</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    جميع إجراءات الطوارئ تتطلب تأكيداً مزدوجاً وكتابة السبب في سجل العمليات (Audit Log).
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => {
                      setEmergencyReason("يتوفر تحديث مهم للتطبيق عبر Google Play");
                      setEmergencyModal("force_update");
                    }}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
                      settings.force_update_enabled
                        ? "bg-amber-500/15 border-amber-500/40 text-amber-600"
                        : subBoxCls
                    }`}
                  >
                    {settings.force_update_enabled ? "إيقاف التحديث الإجباري" : "تفعيل التحديث الإجباري"}
                  </button>
                  <button
                    onClick={() => {
                      setEmergencyReason(settings.maintenance_message || "تحديث خدمات التطبيق");
                      setEmergencyModal("maintenance");
                    }}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
                      settings.maintenance_mode
                        ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                        : subBoxCls
                    }`}
                  >
                    {settings.maintenance_mode ? "إيقاف وضع الصيانة" : "وضع الصيانة الشامل"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. FEATURE FLAGS ==================== */}
          {section === "features" && (
            <div className="space-y-6">
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">كل ميزة، تحت السيطرة الفورية.</h1>
                  <p className="text-xs text-blue-100 mt-1">
                    فعّل أو أوقف أي ميزة في تطبيق الموبايل لحظياً عبر Supabase Realtime بدون انتظار تحديث متجر بلاي.
                  </p>
                </div>
                <button
                  disabled={savingSettings}
                  onClick={() => saveSettingsPayload(settings, "تم حفظ حالة الميزات وتطبيقها فوراً ✓")}
                  className="px-5 py-3 rounded-2xl bg-[#10B981] text-[#06131F] text-xs font-extrabold hover:opacity-95 shadow-md transition"
                >
                  {savingSettings ? "جارٍ الحفظ..." : "حفظ وتطبيق فوري ✓"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { key: "ai_advisor", title: "المستشار المالي الذكي AI", icon: IconAdvisor },
                  { key: "voice_entry", title: "الإدخال الصوتي الفوري", icon: Mic },
                  { key: "receipt_ocr", title: "مسح الفواتير بالكاميرا OCR", icon: IconScanAI },
                  { key: "live_rates", title: "نبض السوق (ذهب وعملات)", icon: IconBars },
                  { key: "wallets", title: "المحافظ والتحويل الداخلي", icon: Wallet },
                  { key: "debts_split", title: "الديون وتقسيم الفاتورة", icon: Users },
                  { key: "obligations", title: "الأقساط والاشتراكات الذكية", icon: Calendar },
                  { key: "savings_zakat", title: "محفظة الأصول والزكاة", icon: IconGoldBar },
                  { key: "tools_gameya", title: "الجمعيات ومواعيد القبض", icon: Users },
                  { key: "challenges", title: "تحدي أيام بدون صرف", icon: CheckCircle2 },
                  { key: "travel_budgets", title: "التحليلات والتقويم الحراري", icon: Plane },
                  { key: "simulator", title: "محاكي القرارات المالية", icon: IconBars },
                  { key: "referrals", title: "نظام الدعوات والمكافآت", icon: Tag },
                ].map((feat) => {
                  const Icon = feat.icon;
                  const flags = settings.feature_flags || {};
                  const enabled = flags[feat.key] !== false;
                  return (
                    <div
                      key={feat.key}
                      className={`${cardCls} p-5 flex items-start justify-between gap-3`}
                    >
                      <div className="space-y-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#2563EB]/15 to-[#10B981]/10 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-[#2563EB]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold">{feat.title}</h3>
                          <span
                            className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              enabled
                                ? "bg-[#10B981]/15 text-[#10B981]"
                                : "bg-slate-500/15 text-slate-500"
                            }`}
                          >
                            {enabled ? "مفعّلة في التطبيق" : "متوقفة مؤقتاً"}
                          </span>
                        </div>
                      </div>
                      <ToggleSwitch
                        isDark={isDark}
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

          {/* ==================== 3. USERS & SUBSCRIPTIONS ==================== */}
          {section === "users" && (
            <div className="space-y-5">
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">العملاء والحسابات ({users.length})</h1>
                  <p className="text-xs text-blue-100 mt-1">
                    اضغط على أي حساب لفتح درج الإدارة وتحويل باقته لأي فئة (Free / شهري / سنوي / VIP) بدون متجر بلاي.
                  </p>
                </div>
                <button
                  onClick={exportUsersCSV}
                  className="px-4 py-2.5 rounded-2xl bg-white text-[#1238B8] text-xs font-extrabold flex items-center gap-2 shadow-md"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل قاعدة العملاء CSV</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث بالاسم أو البريد أو User ID..."
                    className={`w-full ps-10 pe-4 py-3 rounded-2xl text-xs font-medium ${inputCls}`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  {[
                    { id: "all", label: "كل العملاء" },
                    { id: "plus", label: "مشتركو Plus" },
                    { id: "blocked", label: "موقوفون" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFilterPlan(f.id as any)}
                      className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition ${
                        filterPlan === f.id
                          ? "bg-[#2563EB] border-[#2563EB] text-white shadow-sm"
                          : subBoxCls
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`${cardCls} overflow-x-auto`}>
                <table className="w-full text-xs text-right">
                  <thead className={tableHeadCls}>
                    <tr>
                      <th className="py-3.5 px-4 font-bold">العميل</th>
                      <th className="py-3.5 px-4 font-bold">User ID</th>
                      <th className="py-3.5 px-4 font-bold">الباقة والمصدر</th>
                      <th className="py-3.5 px-4 font-bold">البلد</th>
                      <th className="py-3.5 px-4 font-bold">الحالة</th>
                      <th className="py-3.5 px-4 font-bold">إدارة سريعة</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${tableDivideCls}`}>
                    {filteredUsers.map((u) => {
                      const effPlan = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
                      const isBlocked =
                        u.account_status === "banned" || u.account_status === "suspended";
                      const src = u.plan_source || "";
                      return (
                        <tr
                          key={u.id}
                          className={isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50/70"}
                        >
                          <td className="py-3.5 px-4">
                            <p className="font-extrabold">{u.full_name || "مستخدم"}</p>
                            <p className={`text-[11px] ${mutedText}`}>{u.email}</p>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] font-bold text-[#2563EB]">
                            {u.user_code || "MZ-NEW"}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                                  effPlan === "plus"
                                    ? "bg-[#10B981]/15 text-[#10B981]"
                                    : "bg-slate-500/10 text-slate-500"
                                }`}
                              >
                                {effPlan === "plus"
                                  ? `Plus ${
                                      u.plan_billing_cycle === "yearly"
                                        ? "سنوي"
                                        : u.plan_billing_cycle === "monthly"
                                        ? "شهري"
                                        : "مدى الحياة"
                                    }`
                                  : "Free"}
                              </span>
                              {effPlan === "plus" && (
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    src === "google_play"
                                      ? "bg-[#00875F]/15 text-[#00875F]"
                                      : "bg-[#2563EB]/15 text-[#2563EB]"
                                  }`}
                                >
                                  {src === "google_play" ? "Google Play" : "منح إداري"}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className={`py-3.5 px-4 ${mutedText}`}>{u.country || "—"}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={
                                isBlocked
                                  ? "text-rose-500 font-extrabold"
                                  : "text-[#10B981] font-bold"
                              }
                            >
                              {u.account_status === "banned"
                                ? "محظور"
                                : u.account_status === "suspended"
                                ? "موقوف مؤقتاً"
                                : "نشط"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => {
                                setDrawerUser(u);
                                setDrawerPlan(
                                  effPlan === "free" ? "free" : u.plan_billing_cycle || "lifetime"
                                );
                                setDrawerNote("");
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#2563EB]/12 text-[#2563EB] hover:bg-[#2563EB] hover:text-white text-xs font-extrabold transition"
                            >
                              تحويل الباقة · إدارة
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className={`text-[11px] ${mutedText}`}>
                عرض {filteredUsers.length} من أصل {users.length} عميل
              </p>
            </div>
          )}

          {/* ==================== 4. GOOGLE PLAY AUTO-BILLING + DIRECT ADMIN PLAN GRANT ==================== */}
          {section === "payments" && !reviewPayment && (
            <div className="space-y-6">
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold">
                  <Smartphone className="w-3.5 h-3.5 text-[#34D399]" />
                  <span>Google Play Billing التلقائي + المنح الإداري المحمي</span>
                </div>
                <h1 className="text-2xl font-extrabold">
                  اشتراكات التطبيق تلقائية عبر متجر بلاي — والتحويل اليدوي متاح لك بالكامل.
                </h1>
                <p className="text-xs text-blue-100">
                  أي عميل يشترك داخل التطبيق يتم تفعيله تلقائياً عبر Google Play، ويمكنك من هنا تحويل أي حساب لأي باقة مجاناً أو يدوياً مع حمايته من الإلغاء التلقائي.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Direct Admin Plan Grant Form */}
                <form
                  onSubmit={handleDirectAdminGrant}
                  className={`lg:col-span-7 ${cardCls} p-6 space-y-4`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold">
                          منح أو تحويل باقة أي حساب يدوياً (بدون متجر بلاي)
                        </h3>
                        <p className={`text-[11px] ${mutedText}`}>
                          يتم وسم الباقة كـ «منح إداري محمي» حتى لا تتأثر بمزامنة Google Play على هاتف العميل.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold mb-1.5 ${mutedText}`}>
                      البريد الإلكتروني للعميل أو الكود (MZ-XXXXX)
                    </label>
                    <input
                      list="mizan-admin-users-list"
                      value={grantIdentifier}
                      onChange={(e) => setGrantIdentifier(e.target.value)}
                      placeholder="مثال: omar@example.com أو MZ-10492"
                      className={`w-full px-4 py-3 rounded-2xl text-xs font-semibold ${inputCls}`}
                    />
                    <datalist id="mizan-admin-users-list">
                      {users.slice(0, 150).map((u) => (
                        <option key={u.id} value={u.email}>
                          {u.full_name} ({u.user_code})
                        </option>
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-[11px] font-bold mb-1.5 ${mutedText}`}>
                        الباقة الجديدة المطلوبة
                      </label>
                      <select
                        value={grantCycle}
                        onChange={(e) => setGrantCycle(e.target.value as any)}
                        className={`w-full px-3.5 py-3 rounded-2xl text-xs font-extrabold ${inputCls}`}
                      >
                        <option value="yearly">Plus سنوي (365 يوم)</option>
                        <option value="monthly">Plus شهري (30 يوم)</option>
                        <option value="lifetime">Plus مدى الحياة VIP</option>
                        <option value="free">إرجاع إلى الباقة المجانية (Free)</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block text-[11px] font-bold mb-1.5 ${mutedText}`}>
                        ملاحظة إدارية (تُحفظ في السجل)
                      </label>
                      <input
                        value={grantNote}
                        onChange={(e) => setGrantNote(e.target.value)}
                        placeholder="مثال: عميل VIP / تفعيل مباشر"
                        className={`w-full px-3.5 py-3 rounded-2xl text-xs ${inputCls}`}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={grantBusy}
                    className="w-full py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold shadow-[0_8px_20px_rgba(37,99,235,0.3)] transition disabled:opacity-50"
                  >
                    {grantBusy ? "جارٍ التنفيذ..." : "تحويل وتفعيل الباقة فوراً ✓"}
                  </button>
                </form>

                {/* Google Play Billing SKUs Status Card */}
                <div className={`lg:col-span-5 ${cardCls} p-6 space-y-4 flex flex-col justify-between`}>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-[#00875F]/15 text-[#00875F] text-[11px] font-extrabold">
                        Google Play Billing · نشط
                      </span>
                      <ShieldCheck className="w-5 h-5 text-[#00875F]" />
                    </div>
                    <h3 className="text-sm font-extrabold">معرّفات باقات متجر جوجل بلاي</h3>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                      يتصل تطبيق فلاتر تلقائياً بمتجر Google Play عبر هذه المعرّفات ويفعّل الاشتراك فور إتمام الدفع:
                    </p>

                    <div className="space-y-2 text-xs">
                      {[
                        {
                          sku: "mizan_plus_monthly",
                          label: "اشتراك شهري",
                          price: `${settings.plus_monthly_price} EGP`,
                        },
                        {
                          sku: "mizan_plus_yearly",
                          label: "اشتراك سنوي",
                          price: `${settings.plus_yearly_price} EGP`,
                        },
                        {
                          sku: "mizan_plus_lifetime",
                          label: "مدى الحياة VIP",
                          price: `${settings.plus_lifetime_price} EGP`,
                        },
                      ].map((item) => (
                        <div
                          key={item.sku}
                          className={`${subBoxCls} px-3.5 py-2.5 flex items-center justify-between`}
                        >
                          <div>
                            <p className="font-bold">{item.label}</p>
                            <p className={`text-[10px] font-mono ${mutedText}`}>{item.sku}</p>
                          </div>
                          <span className="font-extrabold text-[#00875F] money-val">
                            {item.price}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className={`text-[10px] ${mutedText}`}>
                    مسار التحقق الفوري: <code className="font-mono">/api/payments/google-play/verify</code>
                  </p>
                </div>
              </div>

              {/* Unified Activation & Payments History */}
              <div className={`${cardCls} p-6 space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-extrabold">سجل التفعيلات والاشتراكات</h3>
                    <p className={`text-[11px] ${mutedText}`}>
                      يعرض جميع عمليات Google Play التلقائية، المنح الإداري، وأي طلبات سابقة.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: "all", label: `الكل (${payments.length})` },
                      { id: "google_play", label: `Google Play (${googlePlayActivations.length})` },
                      { id: "admin", label: `منح إداري (${adminGrantActivations.length})` },
                      ...(pendingPayments.length > 0
                        ? [{ id: "pending", label: `طلبات سابقة معلّقة (${pendingPayments.length})` }]
                        : []),
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setPaymentFilter(tab.id as any)}
                        className={`px-3.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                          paymentFilter === tab.id
                            ? "bg-[#2563EB] border-[#2563EB] text-white"
                            : subBoxCls
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right">
                    <thead className={tableHeadCls}>
                      <tr>
                        <th className="py-3 px-4 font-bold">العميل</th>
                        <th className="py-3 px-4 font-bold">المصدر / الطريقة</th>
                        <th className="py-3 px-4 font-bold">المبلغ</th>
                        <th className="py-3 px-4 font-bold">المرجع / ملاحظة</th>
                        <th className="py-3 px-4 font-bold">الحالة / الإجراء</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${tableDivideCls}`}>
                      {filteredPayments.map((p) => {
                        const isPlay = String(p.method || "").toLowerCase().includes("google play");
                        const isAdminGrant =
                          String(p.method || "").includes("إداري") ||
                          String(p.method || "").toLowerCase().includes("admin");
                        return (
                          <tr key={p.id}>
                            <td className="py-3.5 px-4">
                              <p className="font-bold">{p.user_email}</p>
                              <p className={`text-[10px] font-mono ${mutedText}`}>
                                {p.created_at ? new Date(p.created_at).toLocaleDateString("ar-EG") : ""}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                                  isPlay
                                    ? "bg-[#00875F]/15 text-[#00875F]"
                                    : isAdminGrant
                                    ? "bg-[#2563EB]/15 text-[#2563EB]"
                                    : "bg-slate-500/10 text-slate-500"
                                }`}
                              >
                                {isPlay
                                  ? "Google Play تلقائي"
                                  : isAdminGrant
                                  ? "منح إداري مباشر"
                                  : p.method}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold money-val">
                              {Number(p.amount) > 0 ? `${p.amount} EGP` : "إداري (0)"}
                            </td>
                            <td className={`py-3.5 px-4 font-mono text-[11px] ${mutedText}`}>
                              {p.reference_number || p.product_id || "—"}
                            </td>
                            <td className="py-3.5 px-4">
                              {p.status === "pending" ? (
                                <button
                                  onClick={() => setReviewPayment(p)}
                                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-600 font-extrabold"
                                >
                                  مراجعة وتفعيل
                                </button>
                              ) : (
                                <span
                                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                    p.status === "approved"
                                      ? "bg-[#10B981]/15 text-[#10B981]"
                                      : "bg-rose-500/15 text-rose-500"
                                  }`}
                                >
                                  {p.status === "approved" ? "مفعّل ✓" : "مرفوض"}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredPayments.length === 0 && (
                        <tr>
                          <td colSpan={5} className={`py-8 text-center ${mutedText}`}>
                            لا توجد سجلات مطابقة لهذا الفلتر.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === "payments" && reviewPayment && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-extrabold">مراجعة طلب سابق</h1>
                  <p className={`text-xs ${mutedText} mt-1`}>{reviewPayment.user_email}</p>
                </div>
                <button
                  onClick={() => setReviewPayment(null)}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold ${subBoxCls}`}
                >
                  رجوع للسجل
                </button>
              </div>
              <div className={`${cardCls} p-6 max-w-xl space-y-4`}>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className={`block mb-1 ${mutedText}`}>العميل</label>
                    <div className={`p-3 ${subBoxCls} font-bold`}>{reviewPayment.user_email}</div>
                  </div>
                  <div>
                    <label className={`block mb-1 ${mutedText}`}>مدة التفعيل</label>
                    <select
                      value={reviewDuration}
                      onChange={(e) => setReviewDuration(e.target.value)}
                      className={`w-full p-3 rounded-2xl font-bold ${inputCls}`}
                    >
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
                        body: JSON.stringify({
                          action: "update_plan",
                          paymentId: reviewPayment.id,
                          userId: reviewPayment.user_id,
                          billingCycle: reviewDuration,
                          status: "approved",
                        }),
                      });
                      setReviewPayment(null);
                      setNotice("تم قبول الطلب وتفعيل الباقة بنجاح ✓");
                      loadData();
                    }}
                    className="flex-1 py-3 rounded-2xl bg-[#10B981] text-[#06131F] text-xs font-extrabold"
                  >
                    قبول وتفعيل الباقة
                  </button>
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/subscriptions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "update_plan",
                          paymentId: reviewPayment.id,
                          userId: reviewPayment.user_id,
                          status: "rejected",
                        }),
                      });
                      setReviewPayment(null);
                      setNotice("تم رفض الطلب.");
                      loadData();
                    }}
                    className={`px-5 py-3 rounded-2xl text-xs font-bold ${subBoxCls}`}
                  >
                    رفض الطلب
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 5. BROADCAST ==================== */}
          {section === "broadcast" && (
            <div className="space-y-5">
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6">
                <h1 className="text-2xl font-extrabold">
                  {bcForm.display_style === "popup"
                    ? "عرض ترويجي مصوّر لجمهور محدد."
                    : "إشعارات فورية تصل لمركز إشعارات التطبيق وشاشة الهاتف."}
                </h1>
                <p className="text-xs text-blue-100 mt-1">
                  اختر الجمهور المستهدف، أضف كود خصم أو صورة عرض، وشاهد المعاينة الحية قبل الإرسال.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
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
                      setBcForm({
                        title: "",
                        message: "",
                        type: "offer",
                        display_style: bcForm.display_style,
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
                      setNotice("تم نشر وإرسال الإشعار بنجاح ✓");
                      loadData();
                    }
                    setSendingBc(false);
                  }}
                  className={`lg:col-span-7 ${cardCls} p-6 space-y-4`}
                >
                  <div className={`grid grid-cols-2 p-1 ${subBoxCls}`}>
                    <button
                      type="button"
                      onClick={() => setBcForm({ ...bcForm, display_style: "banner" })}
                      className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                        bcForm.display_style === "banner"
                          ? "bg-[#2563EB] text-white shadow-sm"
                          : mutedText
                      }`}
                    >
                      شريط Banner داخل التطبيق
                    </button>
                    <button
                      type="button"
                      onClick={() => setBcForm({ ...bcForm, display_style: "popup" })}
                      className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                        bcForm.display_style === "popup"
                          ? "bg-[#2563EB] text-white shadow-sm"
                          : mutedText
                      }`}
                    >
                      بطاقة Popup احتفالية
                    </button>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                      عنوان الإشعار
                    </label>
                    <input
                      value={bcForm.title}
                      onChange={(e) => setBcForm({ ...bcForm, title: e.target.value })}
                      placeholder="ملخص الشهر جاهز — راجع تقريرك المالي الآن!"
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                      تفاصيل الرسالة (اختياري)
                    </label>
                    <input
                      value={bcForm.message}
                      onChange={(e) => setBcForm({ ...bcForm, message: e.target.value })}
                      placeholder="خصم خاص على الباقة السنوية عبر Google Play..."
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        الجمهور المستهدف
                      </label>
                      <select
                        value={bcForm.target_scope}
                        onChange={(e) => setBcForm({ ...bcForm, target_scope: e.target.value })}
                        className={`w-full px-3 py-2.5 rounded-2xl text-xs font-bold ${inputCls}`}
                      >
                        <option value="all">جميع المستخدمين</option>
                        <option value="free">مستخدمو Free فقط</option>
                        <option value="plus">مشتركو Plus فقط</option>
                        <option value="user">مستخدم محدد (بريد أو MZ-ID)</option>
                      </select>
                    </div>
                    {bcForm.target_scope === "user" ? (
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          البريد أو User ID
                        </label>
                        <input
                          value={bcForm.targetIdentifier}
                          onChange={(e) =>
                            setBcForm({ ...bcForm, targetIdentifier: e.target.value })
                          }
                          placeholder="MZ-10001 أو البريد"
                          className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                        />
                      </div>
                    ) : (
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          كود الخصم المرفق
                        </label>
                        <input
                          value={bcForm.promo_code}
                          onChange={(e) =>
                            setBcForm({ ...bcForm, promo_code: e.target.value.toUpperCase() })
                          }
                          placeholder="MIZAN20"
                          className={`w-full px-3.5 py-2.5 rounded-2xl text-xs uppercase font-bold ${inputCls}`}
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        نص زر الإجراء
                      </label>
                      <input
                        value={bcForm.cta_label}
                        onChange={(e) => setBcForm({ ...bcForm, cta_label: e.target.value })}
                        placeholder="اكتشف Plus"
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        صورة العرض (اختياري)
                      </label>
                      <label
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs flex items-center justify-between cursor-pointer ${inputCls}`}
                      >
                        <span className="truncate">
                          {bcForm.image_url ? "تم إرفاق التصميم ✓" : "اختيار صورة التصميم"}
                        </span>
                        <ImageIcon className="w-4 h-4 text-slate-400" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleImageUpload}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        بداية الظهور
                      </label>
                      <input
                        type="datetime-local"
                        value={bcForm.starts_at}
                        onChange={(e) => setBcForm({ ...bcForm, starts_at: e.target.value })}
                        className={`w-full px-3 py-2 rounded-2xl text-xs ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        نهاية الظهور
                      </label>
                      <input
                        type="datetime-local"
                        value={bcForm.ends_at}
                        onChange={(e) => setBcForm({ ...bcForm, ends_at: e.target.value })}
                        className={`w-full px-3 py-2 rounded-2xl text-xs ${inputCls}`}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div>
                      <p className="text-xs font-extrabold">إرسال إشعار فوري على الهاتف (OS Push)</p>
                      <p className={`text-[11px] ${mutedText}`}>
                        يظهر في شريط إشعارات أندرويد ومركز إشعارات ميزان.
                      </p>
                    </div>
                    <ToggleSwitch
                      isDark={isDark}
                      checked={bcForm.push_to_device !== false}
                      onChange={() =>
                        setBcForm({
                          ...bcForm,
                          push_to_device: !(bcForm.push_to_device !== false),
                        })
                      }
                    />
                  </div>

                  <button
                    disabled={sendingBc}
                    className="w-full py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold shadow-md transition"
                  >
                    {sendingBc ? "جارٍ الإرسال..." : "نشر وجدولة الإشعار الآن ✓"}
                  </button>
                </form>

                {/* Live Phone Mockup Preview */}
                <div className={`lg:col-span-5 ${cardCls} p-6 space-y-5`}>
                  <h3 className="text-sm font-extrabold">معاينة حية على شاشة التطبيق</h3>
                  <div className="rounded-[26px] bg-gradient-to-b from-[#0A2E9E] via-[#2563EB] to-[#F2F4F8] p-4 space-y-3 border border-blue-400/30">
                    <div className="flex items-center justify-between text-white text-[10px] font-bold px-1">
                      <span>Mizan AI 2.0</span>
                      <span>9:41</span>
                    </div>
                    {bcForm.display_style === "banner" ? (
                      <div className="p-3.5 rounded-2xl bg-white/95 text-[#0B1220] text-xs font-bold shadow-lg flex items-center justify-between gap-2">
                        <span>{bcForm.title || "ملخص الشهر جاهز — شوف الصورة كاملة."}</span>
                        <X className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-[#0B1220] text-white p-5 space-y-3 text-center shadow-2xl">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-extrabold">
                          MIZAN PLUS
                        </span>
                        <div className="flex justify-center">
                          <MizanLogo variant="horizontal" size="sm" isDark={true} isAr={true} />
                        </div>
                        <h4 className="text-base font-extrabold leading-snug">
                          {bcForm.title || "مساحة أكبر لفهم فلوسك."}
                        </h4>
                        <p className="text-[11px] text-slate-300">
                          {bcForm.message || "عرض حصري لمشتركي ميزان AI."}
                        </p>
                        {bcForm.promo_code && (
                          <div className="p-2.5 rounded-xl bg-white/10 border border-white/15 text-xs font-mono flex items-center justify-between">
                            <span>{bcForm.promo_code}</span>
                            <Copy className="w-3.5 h-3.5 text-slate-300" />
                          </div>
                        )}
                        <div className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold">
                          {bcForm.cta_label || "اكتشف Plus"}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-200/50">
                    <h4 className={`text-xs font-extrabold ${mutedText}`}>آخر الإشعارات المرسلة</h4>
                    {notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between gap-2 text-xs py-1.5"
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">{n.title}</p>
                          <p className={`text-[10px] ${mutedText}`}>
                            {n.display_style} · {n.target_scope}
                          </p>
                        </div>
                        <button
                          onClick={async () => {
                            await fetch("/api/admin/notifications", {
                              method: "DELETE",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: n.id }),
                            });
                            loadData();
                          }}
                          className="text-rose-500 hover:underline text-[11px] font-bold shrink-0"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 6. PROMOS ==================== */}
          {section === "promos" && (
            <div className="space-y-5">
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6">
                <h1 className="text-2xl font-extrabold">أكواد التفعيل والخصم المحدودة</h1>
                <p className="text-xs text-blue-100 mt-1">
                  أنشئ أكواد تمنح أيام Plus مجانية أو خصومات ترويجية لعملائك بحدود استخدام دقيقة.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!promoCode.trim()) return;
                    setCreatingPromo(true);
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
                    if (res.ok) {
                      setPromoCode("");
                      setNotice("تم إنشاء الكود بنجاح ✓");
                      loadData();
                    }
                    setCreatingPromo(false);
                  }}
                  className={`lg:col-span-4 ${cardCls} p-6 space-y-4`}
                >
                  <h3 className="text-sm font-extrabold">إنشاء كود جديد</h3>
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>الكود</label>
                    <input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="WELCOME20"
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-xs uppercase font-extrabold ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                      نوع المكافأة
                    </label>
                    <select
                      value={promoType}
                      onChange={(e) => setPromoType(e.target.value as any)}
                      className={`w-full px-3 py-2.5 rounded-2xl text-xs font-bold ${inputCls}`}
                    >
                      <option value="activate_plus">تفعيل باقة Plus مجاناً</option>
                      <option value="discount_percent">خصم نسبة مئوية %</option>
                    </select>
                  </div>
                  {promoType === "discount_percent" ? (
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        نسبة الخصم %
                      </label>
                      <input
                        type="number"
                        value={promoDiscount}
                        onChange={(e) => setPromoDiscount(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                        مدة تفعيل Plus
                      </label>
                      <select
                        value={promoDays}
                        onChange={(e) => setPromoDays(e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-2xl text-xs font-bold ${inputCls}`}
                      >
                        <option value="7">7 أيام</option>
                        <option value="30">شهر كامل (30 يوم)</option>
                        <option value="365">سنة كاملة (365 يوم)</option>
                        <option value="0">مدى الحياة VIP</option>
                      </select>
                    </div>
                  )}
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                      الحد الأقصى للاستخدام
                    </label>
                    <input
                      type="number"
                      value={promoMaxUses}
                      onChange={(e) => setPromoMaxUses(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                    />
                  </div>
                  <button
                    disabled={creatingPromo}
                    className="w-full py-3.5 rounded-2xl bg-[#2563EB] text-white text-xs font-extrabold shadow-md"
                  >
                    {creatingPromo ? "..." : "إنشاء الكود الآن"}
                  </button>
                </form>

                <div className={`lg:col-span-8 ${cardCls} p-6 space-y-4 overflow-x-auto`}>
                  <h3 className="text-sm font-extrabold">الأكواد الفعّالة ({promos.length})</h3>
                  <table className="w-full text-xs text-right">
                    <thead className={tableHeadCls}>
                      <tr>
                        <th className="py-3 px-3 font-bold">الكود</th>
                        <th className="py-3 px-3 font-bold">الاستخدام</th>
                        <th className="py-3 px-3 font-bold">الحالة</th>
                        <th className="py-3 px-3 font-bold">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${tableDivideCls}`}>
                      {promos.map((pr) => (
                        <tr key={pr.id}>
                          <td className="py-3 px-3 font-extrabold font-mono text-[#2563EB]">
                            {pr.code}
                          </td>
                          <td className="py-3 px-3 money-val font-semibold">
                            {pr.used_count} / {pr.max_uses}
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[10px] font-bold">
                              {pr.used_count >= pr.max_uses ? "مكتمل" : "نشط"}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              onClick={async () => {
                                await fetch("/api/admin/promos", {
                                  method: "DELETE",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: pr.id }),
                                });
                                loadData();
                              }}
                              className="text-rose-500 font-extrabold hover:underline"
                            >
                              حذف
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 7. ANALYTICS, SETTINGS & AUDIT LOG ==================== */}
          {section === "analytics" && (
            <div className="space-y-6">
              <div className="rounded-[28px] bg-gradient-to-l from-[#07268A] via-[#1D4ED8] to-[#3B76F6] text-white p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold">
                    {analyticsSubTab === "audience"
                      ? "تحليلات الجمهور والديموغرافيا"
                      : "إعدادات الأسعار، AdMob، الخصوصية وسجل الأمان"}
                  </h1>
                  <p className="text-xs text-blue-100 mt-1">
                    كل تعديل تحفظه هنا ينعكس لحظياً على تطبيق أندرويد وواجهة الويب.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="grid grid-cols-2 p-1 rounded-2xl bg-white/15 border border-white/20">
                    <button
                      onClick={() => setAnalyticsSubTab("audience")}
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                        analyticsSubTab === "audience"
                          ? "bg-white text-[#1238B8]"
                          : "text-blue-100"
                      }`}
                    >
                      تحليلات الجمهور
                    </button>
                    <button
                      onClick={() => setAnalyticsSubTab("control")}
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                        analyticsSubTab === "control"
                          ? "bg-white text-[#1238B8]"
                          : "text-blue-100"
                      }`}
                    >
                      إعدادات التحكم
                    </button>
                  </div>
                  <button
                    onClick={() => saveSettingsPayload(settings, "تم حفظ التغييرات وتطبيقها فوراً ✓")}
                    disabled={savingSettings}
                    className="px-4 py-2.5 rounded-2xl bg-[#10B981] text-[#06131F] text-xs font-extrabold shadow-md"
                  >
                    {savingSettings ? "..." : "حفظ التغييرات ✓"}
                  </button>
                </div>
              </div>

              {analyticsSubTab === "audience" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <h3 className="text-sm font-extrabold">توزيع الدول</h3>
                    {demographics.sortedCountries.map(([c, cnt]) => {
                      const pct = Math.round((cnt / totalCount) * 100);
                      return (
                        <div key={c} className="space-y-1.5 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>{c}</span>
                            <span className="money-val text-[#2563EB]">{pct}%</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
                            <div
                              className="h-full bg-[#2563EB] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className={`${cardCls} p-6 space-y-4`}>
                    <h3 className="text-sm font-extrabold">الفئات العمرية</h3>
                    {Object.entries(demographics.ages).map(([k, cnt]) => {
                      const pct = Math.round((cnt / totalCount) * 100);
                      return (
                        <div key={k} className="space-y-1.5 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>{k}</span>
                            <span className="money-val text-[#10B981]">{pct}%</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
                            <div
                              className="h-full bg-[#10B981] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className={`${cardCls} p-6 space-y-4`}>
                    <h3 className="text-sm font-extrabold">الجنس</h3>
                    {[
                      { label: "ذكر", cnt: demographics.genders.male },
                      { label: "أنثى", cnt: demographics.genders.female },
                      { label: "غير محدد", cnt: demographics.genders.unspecified },
                    ].map((g) => {
                      const pct = Math.round((g.cnt / totalCount) * 100);
                      return (
                        <div key={g.label} className="space-y-1.5 text-xs">
                          <div className="flex justify-between font-bold">
                            <span>{g.label}</span>
                            <span className="money-val text-[#2563EB]">{pct}%</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-500/15 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-l from-[#2563EB] to-[#10B981] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {analyticsSubTab === "control" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className={`lg:col-span-7 ${cardCls} p-6 space-y-4`}>
                      <h3 className="text-sm font-extrabold">
                        الأسعار المرجعية لباقات Google Play والدعوات
                      </h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            الاشتراك الشهري
                          </label>
                          <input
                            type="number"
                            value={settings.plus_monthly_price}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                plus_monthly_price: Number(e.target.value),
                              })
                            }
                            className={`w-full px-3 py-2.5 rounded-2xl text-xs font-extrabold ${inputCls}`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            الاشتراك السنوي
                          </label>
                          <input
                            type="number"
                            value={settings.plus_yearly_price}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                plus_yearly_price: Number(e.target.value),
                              })
                            }
                            className={`w-full px-3 py-2.5 rounded-2xl text-xs font-extrabold ${inputCls}`}
                          />
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            مدى الحياة VIP
                          </label>
                          <input
                            type="number"
                            value={settings.plus_lifetime_price}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                plus_lifetime_price: Number(e.target.value),
                              })
                            }
                            className={`w-full px-3 py-2.5 rounded-2xl text-xs font-extrabold ${inputCls}`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          مكافأة الدعوة المكتملة (أيام Plus)
                        </label>
                        <input
                          type="number"
                          value={settings.referral_reward_days}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              referral_reward_days: Number(e.target.value),
                            })
                          }
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs font-extrabold ${inputCls}`}
                        />
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs font-extrabold">تفعيل الدعوات والمكافآت</span>
                        <ToggleSwitch
                          isDark={isDark}
                          checked={settings.referrals_enabled !== false}
                          onChange={() =>
                            setSettings({
                              ...settings,
                              referrals_enabled: !(settings.referrals_enabled !== false),
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className={`lg:col-span-5 ${cardCls} p-6 space-y-4`}>
                      <h3 className="text-sm font-extrabold">الإصدار والوصول</h3>
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          أقل إصدار مسموح للتطبيق
                        </label>
                        <input
                          value={settings.min_app_version || "1.0.0"}
                          onChange={(e) =>
                            setSettings({ ...settings, min_app_version: e.target.value })
                          }
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs font-extrabold ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          رابط التحديث على متجر Google Play
                        </label>
                        <input
                          value={settings.force_update_url || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, force_update_url: e.target.value })
                          }
                          placeholder="https://play.google.com/store/apps/details?id=com.mizanai.mizan_ai"
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs ${inputCls}`}
                        />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-extrabold">السماح بإنشاء حسابات جديدة</span>
                        <ToggleSwitch
                          isDark={isDark}
                          checked={settings.allow_new_signups !== false}
                          onChange={() =>
                            setSettings({
                              ...settings,
                              allow_new_signups: !(settings.allow_new_signups !== false),
                            })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-extrabold">وضع الصيانة</p>
                          <p className={`text-[10px] ${mutedText}`}>يوقف الدخول مؤقتاً غير الأدمن.</p>
                        </div>
                        <ToggleSwitch
                          isDark={isDark}
                          checked={Boolean(settings.maintenance_mode)}
                          onChange={() => {
                            setEmergencyReason(settings.maintenance_message || "تحديث خدمات التطبيق");
                            setEmergencyModal("maintenance");
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Google AdMob Control Panel */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-extrabold">
                          التحكم في إعلانات جوجل (Google AdMob)
                        </h3>
                        <p className={`text-[11px] ${mutedText} mt-0.5`}>
                          تظهر لمستخدمي الباقة المجانية فقط وتختفي تلقائياً لمشتركي Plus.
                        </p>
                      </div>
                      <ToggleSwitch
                        isDark={isDark}
                        checked={settings.ads_enabled_global !== false}
                        onChange={() =>
                          setSettings({
                            ...settings,
                            ads_enabled_global: !(settings.ads_enabled_global !== false),
                          })
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className={`${subBoxCls} p-4 space-y-3`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-extrabold">إعلان بانر أسفل التطبيق</p>
                            <p className={`text-[10px] ${mutedText}`}>
                              شريط إعلاني هادئ أسفل الشاشة.
                            </p>
                          </div>
                          <ToggleSwitch
                            isDark={isDark}
                            checked={settings.ads_banner_enabled !== false}
                            onChange={() =>
                              setSettings({
                                ...settings,
                                ads_banner_enabled: !(settings.ads_banner_enabled !== false),
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            أماكن ظهور البانر
                          </label>
                          <select
                            value={settings.ads_banner_placement || "all"}
                            onChange={(e) =>
                              setSettings({ ...settings, ads_banner_placement: e.target.value })
                            }
                            className={`w-full px-3 py-2 rounded-xl text-xs font-bold ${inputCls}`}
                          >
                            <option value="all">كل الشاشات الرئيسية</option>
                            <option value="home">الرئيسية فقط</option>
                            <option value="transactions">المعاملات فقط</option>
                          </select>
                        </div>
                      </div>

                      <div className={`${subBoxCls} p-4 space-y-3`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-extrabold">إعلان كامل الشاشة (Interstitial)</p>
                            <p className={`text-[10px] ${mutedText}`}>يظهر حسب المؤقت بالدقائق.</p>
                          </div>
                          <ToggleSwitch
                            isDark={isDark}
                            checked={settings.ads_interstitial_enabled !== false}
                            onChange={() =>
                              setSettings({
                                ...settings,
                                ads_interstitial_enabled: !(
                                  settings.ads_interstitial_enabled !== false
                                ),
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                            الفاصل الزمني (بالدقائق)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={settings.ads_interstitial_interval_min ?? 5}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                ads_interstitial_interval_min: Math.max(
                                  1,
                                  Number(e.target.value) || 5
                                ),
                              })
                            }
                            className={`w-full px-3 py-2 rounded-xl text-xs font-extrabold ${inputCls}`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          AdMob Banner Unit ID
                        </label>
                        <input
                          value={settings.admob_banner_id || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, admob_banner_id: e.target.value })
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx"
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs font-mono ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          AdMob Interstitial Unit ID
                        </label>
                        <input
                          value={settings.admob_interstitial_id || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, admob_interstitial_id: e.target.value })
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/xxxxxxxxxx"
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs font-mono ${inputCls}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Support & Quick Subscription Presets */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <h3 className="text-sm font-extrabold">الدعم وروابط السياسات</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          البريد الإلكتروني للدعم
                        </label>
                        <input
                          value={settings.support_contact || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, support_contact: e.target.value })
                          }
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          واتساب الدعم
                        </label>
                        <input
                          value={settings.support_whatsapp || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, support_whatsapp: e.target.value })
                          }
                          placeholder="+20..."
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                          رابط سياسة الخصوصية الخارجي
                        </label>
                        <input
                          value={settings.privacy_policy_url || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, privacy_policy_url: e.target.value })
                          }
                          className={`w-full px-3 py-2.5 rounded-2xl text-xs ${inputCls}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quick Subscription Presets */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-extrabold">
                          قوالب الاشتراكات الجاهزة وأسعارها في التطبيق
                        </h3>
                        <p className={`text-[11px] ${mutedText}`}>
                          تظهر داخل قسم «الأقساط والاشتراكات» في تطبيق فلاتر تلقائياً.
                        </p>
                      </div>
                      <button
                        disabled={savingSettings}
                        onClick={() =>
                          saveSettingsPayload(
                            settings,
                            "تم حفظ قائمة الاشتراكات السريعة والأسعار ✓"
                          )
                        }
                        className="px-4 py-2 rounded-2xl bg-[#2563EB] text-white text-xs font-extrabold shrink-0"
                      >
                        حفظ القوالب
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                      <input
                        placeholder="الاسم بالعربي (مثال: شاهد VIP)"
                        value={newPresetNameAr}
                        onChange={(e) => setNewPresetNameAr(e.target.value)}
                        className={`px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                      />
                      <input
                        placeholder="Name EN (e.g. Shahid VIP)"
                        value={newPresetName}
                        onChange={(e) => setNewPresetName(e.target.value)}
                        className={`px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                      />
                      <input
                        type="number"
                        placeholder="السعر الشهري"
                        value={newPresetAmount}
                        onChange={(e) => setNewPresetAmount(e.target.value)}
                        className={`px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Number(newPresetAmount);
                          if ((!newPresetName.trim() && !newPresetNameAr.trim()) || !amt) return;
                          const nextList = [
                            ...(Array.isArray(settings.subscription_presets)
                              ? settings.subscription_presets
                              : []),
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
                        className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold ${subBoxCls}`}
                      >
                        + إضافة اشتراك سريع
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(Array.isArray(settings.subscription_presets)
                        ? settings.subscription_presets
                        : []
                      ).map((pr: any, idx: number) => (
                        <div
                          key={idx}
                          className={`flex flex-wrap items-center gap-2 p-2.5 ${subBoxCls}`}
                        >
                          <input
                            value={pr.nameAr || ""}
                            onChange={(e) => {
                              const list = [...settings.subscription_presets];
                              list[idx] = { ...list[idx], nameAr: e.target.value };
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className={`flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl text-xs ${inputCls}`}
                            placeholder="الاسم عربي"
                          />
                          <input
                            value={pr.name || ""}
                            onChange={(e) => {
                              const list = [...settings.subscription_presets];
                              list[idx] = { ...list[idx], name: e.target.value };
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className={`flex-1 min-w-[120px] px-2.5 py-1.5 rounded-xl text-xs ${inputCls}`}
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
                            className={`w-24 px-2.5 py-1.5 rounded-xl text-xs font-extrabold ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const list = settings.subscription_presets.filter(
                                (_: any, i: number) => i !== idx
                              );
                              setSettings({ ...settings, subscription_presets: list });
                            }}
                            className="px-2.5 py-1.5 rounded-xl text-rose-500 text-xs font-extrabold"
                          >
                            حذف
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mandatory Privacy Policy Consent Publisher */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div>
                      <h3 className="text-sm font-extrabold">
                        سياسة الخصوصية وشروط الاستخدام (إصدار v{settings.privacy_policy_version || 1})
                      </h3>
                      <p className={`text-[11px] ${mutedText}`}>
                        عند النشر كتحديث إلزامي، تظهر شاشة الموافقة لجميع العملاء عند فتح التطبيق مع إشعار فوري.
                      </p>
                    </div>
                    <textarea
                      rows={7}
                      value={settings.privacy_policy_text || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, privacy_policy_text: e.target.value })
                      }
                      placeholder="اكتب نص سياسة الخصوصية الكامل هنا..."
                      className={`w-full p-3.5 rounded-2xl text-xs leading-6 ${inputCls}`}
                    />
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        disabled={savingSettings}
                        onClick={() =>
                          saveSettingsPayload(settings, "تم حفظ نص سياسة الخصوصية ✓")
                        }
                        className={`px-4 py-2.5 rounded-2xl text-xs font-bold ${subBoxCls}`}
                      >
                        حفظ النص فقط
                      </button>
                      <button
                        disabled={savingSettings}
                        onClick={async () => {
                          const nextVer = Number(settings.privacy_policy_version || 1) + 1;
                          const nextSettings = { ...settings, privacy_policy_version: nextVer };
                          await saveSettingsPayload(
                            nextSettings,
                            `تم نشر سياسة الخصوصية (إصدار v${nextVer}) وإرسال إشعار للعملاء ✓`
                          );
                          await fetch("/api/admin/notifications", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              title: "تحديث سياسة الخصوصية",
                              message:
                                "قامت الإدارة بتحديث سياسة الخصوصية وشروط الاستخدام. يرجى مراجعتها والموافقة عليها للمتابعة.",
                              type: "notification",
                              display_style: "banner",
                              target_scope: "all",
                              push_to_device: true,
                              is_active: true,
                            }),
                          }).catch(() => {});
                          loadData();
                        }}
                        className="px-4 py-2.5 rounded-2xl bg-[#2563EB] text-white text-xs font-extrabold shadow-md"
                      >
                        نشر تحديث إلزامي (v{Number(settings.privacy_policy_version || 1) + 1}) + إشعار للجميع
                      </button>
                    </div>
                  </div>

                  {/* Admin Audit Log Card */}
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-[#2563EB]" />
                      <h3 className="text-sm font-extrabold">سجل عمليات الإدارة والأمان (Audit Log)</h3>
                    </div>
                    {auditLogs.length === 0 ? (
                      <p className={`text-xs ${mutedText}`}>
                        سيظهر هنا سجل التحويلات الإدارية وإجراءات الطوارئ فور تشغيل ملف الترقية{" "}
                        <code className="font-mono">supabase-v16-google-play-and-redesign.sql</code>.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {auditLogs.slice(0, 10).map((log) => (
                          <div
                            key={log.id}
                            className={`${subBoxCls} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2`}
                          >
                            <div>
                              <span className="font-extrabold">{log.action}</span>
                              {log.target && (
                                <span className={`mx-1.5 font-mono text-[11px] text-[#2563EB]`}>
                                  ({log.target})
                                </span>
                              )}
                              {log.reason && (
                                <p className={`text-[11px] ${mutedText}`}>{log.reason}</p>
                              )}
                            </div>
                            <span className={`text-[10px] font-mono ${mutedText}`}>
                              {log.created_at
                                ? new Date(log.created_at).toLocaleString("ar-EG")
                                : ""}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ==================== CUSTOMER DETAILS SLIDE-OVER DRAWER ==================== */}
      {drawerUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex justify-end"
          onClick={() => setDrawerUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl ${
              isDark ? "bg-[#121821] text-white" : "bg-white text-[#0B1220]"
            }`}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold">ملف العميل وتحويل الباقة</h2>
                <button
                  onClick={() => setDrawerUser(null)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${subBoxCls}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-gradient-to-l from-[#07268A] to-[#2563EB] text-white p-4 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 font-extrabold flex items-center justify-center text-lg">
                  {(drawerUser.full_name || "م").charAt(0)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold truncate">
                    {drawerUser.full_name || "مستخدم"}
                  </h3>
                  <p className="text-[11px] text-blue-100 truncate">
                    {drawerUser.user_code} · {drawerUser.email}
                  </p>
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className={`block font-bold mb-1.5 ${mutedText}`}>
                    تحويل الباقة فوراً (بدون اشتراك متجر بلاي)
                  </label>
                  <select
                    value={drawerPlan}
                    onChange={(e) => setDrawerPlan(e.target.value)}
                    className={`w-full p-3.5 rounded-2xl font-extrabold ${inputCls}`}
                  >
                    <option value="free">الباقة المجانية (Free)</option>
                    <option value="monthly">Plus شهري (30 يوم)</option>
                    <option value="yearly">Plus سنوي (365 يوم)</option>
                    <option value="lifetime">Plus مدى الحياة VIP</option>
                  </select>
                </div>
                <div>
                  <label className={`block font-bold mb-1.5 ${mutedText}`}>ملاحظة إدارية</label>
                  <input
                    value={drawerNote}
                    onChange={(e) => setDrawerNote(e.target.value)}
                    placeholder="سبب التعديل أو المنح..."
                    className={`w-full p-3.5 rounded-2xl ${inputCls}`}
                  />
                </div>
                <button
                  onClick={async () => {
                    await fetch("/api/admin/subscriptions", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        action: "update_plan",
                        userId: drawerUser.id,
                        billingCycle: drawerPlan,
                        note: drawerNote,
                        status: "approved",
                      }),
                    });
                    setDrawerUser(null);
                    setNotice("تم تحويل وتحديث باقة العميل بنجاح ✓");
                    loadData();
                  }}
                  className="w-full py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-extrabold shadow-md transition"
                >
                  حفظ وتطبيق الباقة فوراً ✓
                </button>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-500/20">
                <h4 className="text-xs font-extrabold">حالة الوصول والأمان</h4>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/subscriptions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "moderate_user",
                          userId: drawerUser.id,
                          accountStatus:
                            drawerUser.account_status === "suspended" ? "active" : "suspended",
                          suspendDays: 7,
                          banReason: drawerNote || "مراجعة الحساب",
                        }),
                      });
                      setDrawerUser(null);
                      loadData();
                    }}
                    className={`py-2.5 rounded-2xl text-xs font-bold ${subBoxCls}`}
                  >
                    {drawerUser.account_status === "suspended" ? "فك الإيقاف" : "إيقاف مؤقت (7 أيام)"}
                  </button>
                  <button
                    onClick={async () => {
                      await fetch("/api/admin/subscriptions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          action: "moderate_user",
                          userId: drawerUser.id,
                          accountStatus:
                            drawerUser.account_status === "banned" ? "active" : "banned",
                          banReason: drawerNote || "مخالفة الشروط",
                        }),
                      });
                      setDrawerUser(null);
                      loadData();
                    }}
                    className="py-2.5 rounded-2xl bg-rose-600 text-white text-xs font-extrabold"
                  >
                    {drawerUser.account_status === "banned" ? "فك الحظر" : "حظر الحساب"}
                  </button>
                </div>
                {drawerUser.role !== "admin" && (
                  <button
                    onClick={async () => {
                      const confirmed = window.confirm(
                        `هل أنت متأكد من حذف حساب «${
                          drawerUser.full_name || drawerUser.email
                        }» وجميع بياناته نهائياً؟ لا يمكن التراجع عن هذه الخطوة.`
                      );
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
                    className="w-full py-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 text-xs font-extrabold transition"
                  >
                    حذف الحساب وجميع بياناته نهائياً
                  </button>
                )}
                <p className={`text-[11px] ${mutedText} p-3 ${subBoxCls}`}>
                  تحويل الباقة من الإدارة محمي ولا يمسح معاملات أو محافظ العميل المسجلة.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EMERGENCY SAFETY CONFIRMATION MODAL ==================== */}
      {emergencyModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEmergencyModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`${cardCls} p-6 max-w-md w-full space-y-4 shadow-2xl text-center`}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold">
              {emergencyModal === "maintenance"
                ? settings.maintenance_mode
                  ? "إيقاف وضع الصيانة؟"
                  : "تفعيل وضع الصيانة الشامل؟"
                : settings.force_update_enabled
                ? "إيقاف التحديث الإجباري؟"
                : "تفعيل التحديث الإجباري للجميع؟"}
            </h3>
            <p className={`text-xs ${mutedText} leading-relaxed`}>
              {emergencyModal === "maintenance"
                ? "سيظهر تنبيه الصيانة لكل المستخدمين على الموبايل والويب ولن يتمكنوا من الدخول حتى إيقافه."
                : "سيُطلب من جميع المستخدمين تحديث التطبيق من متجر Google Play قبل المتابعة."}
            </p>
            <div className="text-right">
              <label className={`block text-[11px] font-bold mb-1 ${mutedText}`}>
                سبب الإجراء (يُوثّق في سجل الأمان)
              </label>
              <input
                value={emergencyReason}
                onChange={(e) => setEmergencyReason(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-2xl text-xs ${inputCls}`}
              />
            </div>
            <div className="space-y-2 pt-1">
              <button
                onClick={async () => {
                  const nextSettings =
                    emergencyModal === "maintenance"
                      ? {
                          ...settings,
                          maintenance_mode: !settings.maintenance_mode,
                          maintenance_message: emergencyReason,
                        }
                      : { ...settings, force_update_enabled: !settings.force_update_enabled };
                  await saveSettingsPayload(nextSettings, "تم تطبيق إجراء الطوارئ فوراً ✓");
                  setEmergencyModal(null);
                }}
                className="w-full py-3 rounded-2xl bg-rose-600 text-white text-xs font-extrabold"
              >
                {emergencyModal === "maintenance"
                  ? "تأكيد تغيير وضع الصيانة"
                  : "تأكيد تغيير التحديث الإجباري"}
              </button>
              <button
                onClick={() => setEmergencyModal(null)}
                className={`w-full py-3 rounded-2xl text-xs font-bold ${subBoxCls}`}
              >
                تراجع بدون تغيير
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
