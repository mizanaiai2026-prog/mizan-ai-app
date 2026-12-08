"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Coins,
  Crown,
  Image as ImageIcon,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Sun,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePlan } from "@/lib/plan-limits";
import { MizanMark } from "@/components/MizanLogo";

type NavTab =
  | "overview"
  | "users"
  | "billing"
  | "features"
  | "notifications"
  | "system";

function BlueToggle({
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
      aria-pressed={checked}
      className={`w-[46px] h-[26px] rounded-full p-[3px] transition-colors flex items-center shrink-0 ${
        checked
          ? "bg-[#2563EB] justify-end"
          : isDark
          ? "bg-[#263244] justify-start"
          : "bg-[#D5DCE6] justify-start"
      }`}
    >
      <span className="w-[20px] h-[20px] rounded-full bg-white shadow-sm transition-transform" />
    </button>
  );
}

export default function MizanAdminPortal() {
  const router = useRouter();
  const [tab, setTab] = useState<NavTab>("overview");
  const [isDark, setIsDark] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Live Backend State
  const [adminProfile, setAdminProfile] = useState<{
    id: string;
    email: string;
    full_name: string;
  }>({ id: "", email: "", full_name: "مسؤول النظام" });
  const [users, setUsers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [promos, setPromos] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({
    plus_monthly_price: 75,
    plus_yearly_price: 490,
    plus_lifetime_price: 1490,
    maintenance_mode: false,
    maintenance_message: "التطبيق في صيانة قصيرة لتحديث الخدمات — سنعود خلال دقائق.",
    announcement_text: "",
    ads_enabled_global: true,
    ads_banner_enabled: true,
    ads_banner_placement: "all",
    ads_interstitial_enabled: false,
    ads_interstitial_interval_min: 5,
    admob_banner_id: "",
    admob_interstitial_id: "",
    ai_enabled_global: true,
    referrals_enabled: true,
    referral_reward_days: 7,
    live_rates_enabled: true,
    allow_new_signups: true,
    force_update_enabled: false,
    force_update_url: "https://play.google.com/store/apps/details?id=com.mizanai.mizan_ai",
    min_app_version: "1.0.0",
    support_contact: "support@mizan-ai.app",
    support_whatsapp: "",
    privacy_policy_url: "",
    privacy_policy_text: "",
    privacy_policy_version: 1,
    subscription_presets: [],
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
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Top Global Search
  const [globalQuery, setGlobalQuery] = useState("");
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  // Tab 2: Users Master-Detail State (Matches Admin 02)
  const [userFilter, setUserFilter] = useState<"all" | "plus" | "free" | "blocked">("all");
  const [userSearch, setUserSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedTargetPlan, setSelectedTargetPlan] = useState<
    "free" | "monthly" | "yearly" | "lifetime"
  >("yearly");
  const [selectedAdminNote, setSelectedAdminNote] = useState(
    "منح إداري مباشر — بدون اشتراك متجر بلاي"
  );
  const [updatingUser, setUpdatingUser] = useState(false);

  // Tab 3: Direct Manual Grant & Billing Feed (Matches Admin 03)
  const [grantIdentity, setGrantIdentity] = useState("");
  const [grantPlan, setGrantPlan] = useState<"yearly" | "monthly" | "lifetime" | "free">("yearly");
  const [grantNote, setGrantNote] = useState("تجاوز Google Play — تفعيل إداري مجاني");
  const [grantBusy, setGrantBusy] = useState(false);
  const [billingFilter, setBillingFilter] = useState<"all" | "google_play" | "admin">("all");

  // Promo Generator (Inside Billing Tab)
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoDays, setNewPromoDays] = useState("30");
  const [newPromoMax, setNewPromoMax] = useState("100");
  const [promoBusy, setPromoBusy] = useState(false);

  // Tab 4: Quick Subscription Presets
  const [showAddPreset, setShowAddPreset] = useState(false);
  const [presetNameAr, setPresetNameAr] = useState("");
  const [presetNameEn, setPresetNameEn] = useState("");
  const [presetPrice, setPresetPrice] = useState("");

  // Tab 5: Notifications & Top Announcement (Matches Admin 05)
  const [notifForm, setNotifForm] = useState({
    title: "",
    message: "",
    target_scope: "all" as "all" | "free" | "plus" | "user",
    targetIdentifier: "",
    display_style: "banner" as "banner" | "popup",
    cta_label: "افتح الآن",
    promo_code: "",
    image_url: "",
    push_to_device: true,
  });
  const [sendingNotif, setSendingNotif] = useState(false);

  // Admin 09: High-Safety Confirmation Modals (Maintenance / Force Update / Delete User)
  const [safetyModal, setSafetyModal] = useState<
    null | { kind: "maintenance" | "force_update" | "delete_user"; targetUser?: any }
  >(null);
  const [safetyReason, setSafetyReason] = useState("");
  const [deleteConfirmWord, setDeleteConfirmWord] = useState("");

  useEffect(() => {
    try {
      if (localStorage.getItem("mizan_admin_v2_theme") === "dark") {
        setIsDark(true);
      }
    } catch {}
    fetchPortalData();
  }, []);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    try {
      localStorage.setItem("mizan_admin_v2_theme", next ? "dark" : "light");
    } catch {}
  }

  async function fetchPortalData() {
    setLoading(true);
    setError("");
    try {
      const [subRes, notifRes] = await Promise.all([
        fetch("/api/admin/subscriptions", { cache: "no-store" }),
        fetch("/api/admin/notifications", { cache: "no-store" }),
      ]);
      const subJson = await subRes.json().catch(() => ({}));
      const notifJson = await notifRes.json().catch(() => ({}));

      if (!subRes.ok) {
        if (subRes.status === 401 || subRes.status === 403) {
          router.replace("/login");
          return;
        }
        setError(subJson?.error || "تعذر تحميل بيانات لوحة التحكم.");
        return;
      }

      if (subJson.adminProfile) setAdminProfile(subJson.adminProfile);
      const loadedUsers = Array.isArray(subJson.users) ? subJson.users : [];
      setUsers(loadedUsers);
      setPayments(Array.isArray(subJson.payments) ? subJson.payments : []);
      setPromos(Array.isArray(subJson.promos) ? subJson.promos : []);
      setAuditLogs(Array.isArray(subJson.auditLogs) ? subJson.auditLogs : []);
      setNotifications(Array.isArray(notifJson.notifications) ? notifJson.notifications : []);
      if (subJson.settings) {
        setSettings((prev: any) => ({
          ...prev,
          ...subJson.settings,
          feature_flags: {
            ...(prev.feature_flags || {}),
            ...(subJson.settings.feature_flags || {}),
          },
        }));
      }

      if (loadedUsers.length > 0 && !selectedUserId) {
        const first = loadedUsers[0];
        setSelectedUserId(first.id);
        const eff = normalizePlan(first.plan, first.plan_expires_at, first.plan_billing_cycle);
        setSelectedTargetPlan(
          eff === "free" ? "yearly" : (first.plan_billing_cycle as any) || "yearly"
        );
      }
    } catch {
      setError("تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت.");
    } finally {
      setLoading(false);
    }
  }

  async function persistSettings(nextSettings: any, msg = "تم حفظ ونشر الإعدادات فوراً ✓") {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || "تعذر حفظ الإعدادات.");
        return;
      }
      if (json.settings) {
        setSettings((prev: any) => ({ ...prev, ...json.settings }));
      }
      setNotice(msg);
      fetchPortalData();
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  // Computed Analytics & Counts
  const plusUsers = useMemo(
    () =>
      users.filter(
        (u) => normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle) === "plus"
      ),
    [users]
  );
  const freeUsersCount = Math.max(0, users.length - plusUsers.length);
  const blockedUsers = useMemo(
    () =>
      users.filter((u) => u.account_status === "banned" || u.account_status === "suspended"),
    [users]
  );

  const yearlyCount = plusUsers.filter((u) => u.plan_billing_cycle === "yearly").length;
  const monthlyCount = plusUsers.filter((u) => u.plan_billing_cycle === "monthly").length;
  const lifetimeCount = plusUsers.filter(
    (u) => !u.plan_billing_cycle || u.plan_billing_cycle === "lifetime"
  ).length;

  const conversionRate =
    users.length > 0 ? ((plusUsers.length / users.length) * 100).toFixed(1) : "0.0";

  const estimatedMrr = useMemo(() => {
    const mPrice = Number(settings.plus_monthly_price) || 75;
    const yPrice = Number(settings.plus_yearly_price) || 490;
    return Math.round(monthlyCount * mPrice + yearlyCount * (yPrice / 12));
  }, [monthlyCount, yearlyCount, settings.plus_monthly_price, settings.plus_yearly_price]);

  const newThisWeek = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return users.filter((u) => u.created_at && new Date(u.created_at).getTime() >= weekAgo).length;
  }, [users]);

  const playActivationsCount = useMemo(
    () =>
      payments.filter((p) => String(p.method || "").toLowerCase().includes("google play")).length,
    [payments]
  );

  const monthlyGrowthBars = useMemo(() => {
    const arMonths = [
      "يناير",
      "فبراير",
      "مارس",
      "أبريل",
      "مايو",
      "يونيو",
      "يوليو",
      "أغسطس",
      "سبتمبر",
      "أكتوبر",
      "نوفمبر",
      "ديسمبر",
    ];
    const now = new Date();
    const list: { label: string; count: number; current: boolean }[] = [];
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const cnt = users.filter((u) => String(u.created_at || "").startsWith(ym)).length;
      list.push({
        label: arMonths[d.getMonth()],
        count: cnt,
        current: i === 0,
      });
    }
    return list;
  }, [users]);

  const audienceStats = useMemo(() => {
    const total = Math.max(1, users.length);
    const countryMap: Record<string, number> = {};
    const ageBuckets = { "25 - 34 سنة": 0, "18 - 24 سنة": 0, "35 - 45+ سنة": 0 };
    let totalAiCalls = 0;

    for (const u of users) {
      const c = (u.country || "").trim() || "مصر";
      countryMap[c] = (countryMap[c] || 0) + 1;
      const age = Number(u.age) || 0;
      if (age >= 18 && age <= 24) ageBuckets["18 - 24 سنة"] += 1;
      else if (age >= 35) ageBuckets["35 - 45+ سنة"] += 1;
      else ageBuckets["25 - 34 سنة"] += 1;
      totalAiCalls += Number(u.ai_requests_used) || 0;
    }

    const topCountries = Object.entries(countryMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, cnt]) => ({ name, pct: Math.round((cnt / total) * 100) }));

    const ages = Object.entries(ageBuckets).map(([label, cnt]) => ({
      label,
      pct: users.length > 0 ? Math.round((cnt / total) * 100) : 0,
    }));

    return { topCountries, ages, totalAiCalls };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (q) {
        const hay = `${u.full_name || ""} ${u.email || ""} ${u.user_code || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const eff = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
      if (userFilter === "plus") return eff === "plus";
      if (userFilter === "free") return eff === "free";
      if (userFilter === "blocked")
        return u.account_status === "banned" || u.account_status === "suspended";
      return true;
    });
  }, [users, userSearch, userFilter]);

  const selectedUser = useMemo(
    () =>
      users.find((u) => u.id === selectedUserId) ||
      filteredUsers[0] ||
      users[0] ||
      null,
    [users, selectedUserId, filteredUsers]
  );

  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    return users
      .filter((u) =>
        `${u.full_name || ""} ${u.email || ""} ${u.user_code || ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [globalQuery, users]);

  const filteredBillingRecords = useMemo(() => {
    return payments.filter((p) => {
      const method = String(p.method || "").toLowerCase();
      if (billingFilter === "google_play") return method.includes("google play");
      if (billingFilter === "admin")
        return method.includes("admin") || String(p.method || "").includes("إداري");
      return true;
    });
  }, [payments, billingFilter]);

  function selectClientRow(u: any) {
    setSelectedUserId(u.id);
    const eff = normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle);
    setSelectedTargetPlan(
      eff === "free" ? "yearly" : (u.plan_billing_cycle as any) || "lifetime"
    );
    setSelectedAdminNote("منح إداري مباشر — بدون اشتراك متجر بلاي");
  }

  async function applyPlanToSelectedClient() {
    if (!selectedUser) return;
    setUpdatingUser(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_plan",
          userId: selectedUser.id,
          billingCycle: selectedTargetPlan,
          note: selectedAdminNote,
          status: "approved",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || "تعذر تحديث باقة العميل.");
        return;
      }
      setNotice(
        `تم تحديث باقة «${selectedUser.full_name || selectedUser.email}» بنجاح بدون متجر بلاي ✓`
      );
      fetchPortalData();
    } finally {
      setUpdatingUser(false);
    }
  }

  async function handleDirectGrantForm(e: FormEvent) {
    e.preventDefault();
    if (!grantIdentity.trim()) {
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
          identifier: grantIdentity.trim(),
          billingCycle: grantPlan,
          note: grantNote.trim() || "منح إداري مباشر من لوحة التحكم",
          status: "approved",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json?.error || "لم يتم العثور على الحساب أو تعذر التفعيل.");
        return;
      }
      setNotice(`تم تفعيل الباقة للحساب (${grantIdentity.trim()}) كمنح إداري محمي ✓`);
      setGrantIdentity("");
      fetchPortalData();
    } finally {
      setGrantBusy(false);
    }
  }

  function handleBannerImageSelect(e: ChangeEvent<HTMLInputElement>) {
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
        setNotifForm((prev) => ({
          ...prev,
          image_url: canvas.toDataURL("image/jpeg", 0.82),
        }));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function exportAdminReportCSV() {
    const rows = [
      [
        "User Code",
        "Full Name",
        "Email",
        "Plan",
        "Billing Cycle",
        "Plan Source",
        "Status",
        "Country",
        "Age",
        "AI Requests",
        "Joined At",
      ],
      ...users.map((u) => [
        u.user_code || "",
        String(u.full_name || "").replace(/,/g, " "),
        u.email || "",
        normalizePlan(u.plan, u.plan_expires_at, u.plan_billing_cycle),
        u.plan_billing_cycle || "free",
        u.plan_source || "free",
        u.account_status || "active",
        u.country || "",
        u.age || "",
        u.ai_requests_used || 0,
        u.created_at ? String(u.created_at).slice(0, 10) : "",
      ]),
    ];
    const blob = new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `mizan-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  }

  // Exact Figma Redesign 2.0 Surface & Color Tokens (Light Admin 01 / Dark Admin 08)
  const canvasCls = isDark ? "bg-[#0B0F14] text-[#F8FAFC]" : "bg-[#F2F4F8] text-[#0B1220]";
  const cardCls = isDark
    ? "bg-[#121822] border border-[#1E293B] shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
    : "bg-white shadow-[0_8px_24px_rgba(10,18,33,0.06)]";
  const softRowCls = isDark ? "bg-[#192231]" : "bg-[#EEF1F6]";
  const brandSoftRowCls = isDark
    ? "bg-[#17284E] border border-[#2563EB]/40"
    : "bg-[#E8EFFF]";
  const mutedCls = isDark ? "text-[#94A3B8]" : "text-[#6B7280]";
  const pillSearchCls = isDark
    ? "bg-[#121822] border border-[#1E293B] text-white"
    : "bg-white shadow-[0_8px_24px_rgba(10,18,33,0.06)] text-[#0B1220]";

  const sidebarItems: { id: NavTab; label: string; icon: any }[] = [
    { id: "overview", label: "نظرة عامة والجمهور", icon: LayoutGrid },
    { id: "users", label: "العملاء والاشتراكات", icon: Users },
    { id: "billing", label: "اشتراكات Play والمنح اليدوي", icon: Crown },
    { id: "features", label: "الميزات والاشتراكات السريعة", icon: SlidersHorizontal },
    { id: "notifications", label: "الإشعارات والإعلانات", icon: Bell },
    { id: "system", label: "الأسعار، السياسات والصيانة", icon: Shield },
  ];

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Top Brand Lockup (Exact match to Figma Sidebar · RTL) */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <div className="w-[44px] h-[44px] rounded-[16px] bg-white/20 border-[1.5px] border-white/40 flex items-center justify-center shrink-0">
              <MizanMark size={28} withBadge={false} onBlue={true} />
            </div>
            <div>
              <p className="text-[20px] font-bold text-white tracking-[-0.2px] leading-tight">
                ميزان AI
              </p>
              <p className="text-[11px] font-medium text-white/70">لوحة التحكم · v2.0</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="lg:hidden w-8 h-8 rounded-xl bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="h-px bg-white/16 w-full" />

        {/* 6 Pill Navigation Tabs */}
        <nav className="space-y-1.5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileDrawerOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-[13px] rounded-full text-[13.5px] transition-all ${
                  active
                    ? isDark
                      ? "bg-[#0F1623] text-[#60A5FA] font-semibold shadow-md"
                      : "bg-white text-[#2563EB] font-semibold shadow-md"
                    : "text-white/85 hover:bg-white/10 font-medium"
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Super Admin Profile & Logout Pill */}
      <div className="bg-white/14 border border-white/22 rounded-[22px] px-[14px] py-[12px] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12.5px] font-semibold text-white truncate">
            {adminProfile.full_name || "مسؤول النظام"}
          </p>
          <p className="text-[11px] font-medium text-[#73FABF]">Super Admin ●</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          title="تسجيل الخروج"
          className="w-8 h-8 rounded-xl hover:bg-white/15 text-white/90 flex items-center justify-center shrink-0 transition"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div dir="rtl" className={`min-h-screen ${canvasCls} transition-colors`}>
      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs lg:hidden flex justify-start"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[280px] h-full bg-gradient-to-b from-[#082485] via-[#0F40C7] via-[55%] to-[#051442] p-5 shadow-2xl"
          >
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Centered Container Matching Figma 1440px Grid */}
      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-[28px] flex flex-col lg:flex-row gap-[22px] items-start">
        {/* Floating Royal-Blue RTL Sidebar (Desktop) */}
        <aside className="hidden lg:block sticky top-[28px] w-[264px] h-[calc(100vh-56px)] min-h-[760px] rounded-[32px] bg-gradient-to-b from-[#082485] via-[#0F40C7] via-[55%] to-[#051442] px-[18px] py-[24px] shadow-[0_12px_32px_rgba(10,18,33,0.16)] shrink-0">
          {SidebarContent}
        </aside>

        {/* Main Workspace Area */}
        <div className="flex-1 min-w-0 w-full space-y-[20px]">
          {/* Top Utility Bar (Search Pill + Theme Button + Supabase Sync Pill) */}
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-1 min-w-[240px] max-w-[460px]">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className={`lg:hidden w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 ${pillSearchCls}`}
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="relative flex-1">
                <div
                  className={`h-[44px] rounded-full px-[18px] flex items-center gap-2.5 ${pillSearchCls}`}
                >
                  <Search className="w-[18px] h-[18px] text-[#2563EB] shrink-0" />
                  <input
                    value={globalQuery}
                    onFocus={() => setGlobalSearchOpen(true)}
                    onBlur={() => setTimeout(() => setGlobalSearchOpen(false), 180)}
                    onChange={(e) => {
                      setGlobalQuery(e.target.value);
                      setGlobalSearchOpen(true);
                    }}
                    placeholder="بحث سريع عن عميل، بريد إلكتروني، أو اشتراك Google Play..."
                    className="w-full bg-transparent text-[12.5px] placeholder:text-[#6B7280] focus:outline-none"
                  />
                </div>

                {globalSearchOpen && globalResults.length > 0 && (
                  <div
                    className={`absolute top-[52px] inset-x-0 z-40 rounded-[24px] p-2.5 ${cardCls} border border-[#2563EB]/25`}
                  >
                    {globalResults.map((u) => {
                      const eff = normalizePlan(
                        u.plan,
                        u.plan_expires_at,
                        u.plan_billing_cycle
                      );
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onMouseDown={() => {
                            selectClientRow(u);
                            setTab("users");
                            setGlobalSearchOpen(false);
                            setGlobalQuery("");
                          }}
                          className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between text-right transition ${
                            isDark ? "hover:bg-white/5" : "hover:bg-[#F2F4F8]"
                          }`}
                        >
                          <div>
                            <p className="text-xs font-bold">{u.full_name || "مستخدم"}</p>
                            <p className={`text-[11px] ${mutedCls}`}>
                              {u.email} · {u.user_code}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold ${
                              eff === "plus"
                                ? "bg-[#E7F8F1] text-[#10B981]"
                                : `${softRowCls} ${mutedCls}`
                            }`}
                          >
                            {eff === "plus" ? "Plus" : "Free"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                title={isDark ? "الوضع النهاري" : "الوضع الليلي"}
                className={`w-[42px] h-[42px] rounded-full flex items-center justify-center transition ${pillSearchCls}`}
              >
                {isDark ? (
                  <Sun className="w-[18px] h-[18px] text-[#E5C07B]" />
                ) : (
                  <Moon className="w-[18px] h-[18px] text-[#0B1220]" />
                )}
              </button>

              <button
                type="button"
                onClick={fetchPortalData}
                className={`rounded-full px-4 py-[10px] text-[12px] font-medium flex items-center gap-2 transition ${pillSearchCls}`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[#10B981] ${loading ? "animate-spin" : ""}`}
                />
                <span className="text-[#10B981] font-semibold">
                  Supabase متصل · مزامنة فورية ●
                </span>
              </button>
            </div>
          </header>

          {/* Toast Alerts */}
          {notice && (
            <div className="rounded-[20px] px-5 py-3.5 bg-[#E7F8F1] border border-[#10B981]/30 text-[#065F46] text-xs font-bold flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                {notice}
              </span>
              <button type="button" onClick={() => setNotice("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {error && (
            <div className="rounded-[20px] px-5 py-3.5 bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-xs font-bold flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <button type="button" onClick={() => setError("")}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ==================== ADMIN 01 & 08: OVERVIEW & AUDIENCE ==================== */}
          {tab === "overview" && (
            <div className="space-y-[20px]">
              {/* Royal-Blue Hero Banner */}
              <div
                className="rounded-[30px] px-6 sm:px-[28px] py-[24px] text-white flex flex-wrap items-center justify-between gap-4"
                style={{
                  backgroundImage:
                    "linear-gradient(155deg, rgb(8, 51, 194) 4%, rgb(38, 99, 235) 52%, rgb(66, 138, 250) 91%)",
                }}
              >
                <div className="space-y-1">
                  <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.5px]">
                    الصورة الكاملة لميزان، في مكان واحد ✨
                  </h1>
                  <p className="text-[13.5px] text-white/85">
                    متابعة النمو، اشتراكات Google Play التلقائية، المنح الإداري، وديموغرافية الجمهور لحظياً
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportAdminReportCSV}
                  className={`px-[22px] py-[12px] rounded-full text-[13.5px] font-semibold transition ${
                    isDark
                      ? "bg-[#0B0F14] text-[#60A5FA] hover:bg-[#121822]"
                      : "bg-white text-[#2563EB] hover:bg-blue-50"
                  }`}
                >
                  تصدير تقرير الإدارة CSV
                </button>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-[16px]">
                <div
                  onClick={() => setTab("users")}
                  className={`${cardCls} rounded-[26px] p-[20px] cursor-pointer space-y-2.5 transition hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-[40px] h-[40px] rounded-[14px] bg-[#E8EFFF] text-[#2563EB] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-[#2563EB]">
                      ▲ +{newThisWeek} هذا الأسبوع
                    </span>
                  </div>
                  <p className="text-[28px] font-bold tracking-[-0.5px] tabular-nums">
                    {users.length.toLocaleString()} عميل
                  </p>
                  <p className={`text-[12px] ${mutedCls}`}>إجمالي المستخدمين</p>
                </div>

                <div
                  onClick={() => {
                    setUserFilter("plus");
                    setTab("users");
                  }}
                  className={`${cardCls} rounded-[26px] p-[20px] cursor-pointer space-y-2.5 transition hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-[40px] h-[40px] rounded-[14px] bg-[#E7F8F1] text-[#10B981] flex items-center justify-center">
                      <Crown className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-[#10B981]">
                      {conversionRate}% معدل التحويل
                    </span>
                  </div>
                  <p className="text-[28px] font-bold tracking-[-0.5px] tabular-nums">
                    {plusUsers.length.toLocaleString()} مشترك
                  </p>
                  <p className={`text-[12px] ${mutedCls}`}>مشتركو Mizan Plus</p>
                </div>

                <div
                  onClick={() => setTab("system")}
                  className={`${cardCls} rounded-[26px] p-[20px] cursor-pointer space-y-2.5 transition hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-[40px] h-[40px] rounded-[14px] bg-[#FEF6E6] text-[#C9A04E] flex items-center justify-center">
                      <Coins className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-[#C9A04E]">
                      تقديري شهرياً
                    </span>
                  </div>
                  <p className="text-[28px] font-bold tracking-[-0.5px] tabular-nums">
                    {estimatedMrr.toLocaleString()} ج.م
                  </p>
                  <p className={`text-[12px] ${mutedCls}`}>إيرادات الشهر (MRR)</p>
                </div>

                <div
                  onClick={() => setTab("billing")}
                  className={`${cardCls} rounded-[26px] p-[20px] cursor-pointer space-y-2.5 transition hover:-translate-y-0.5`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-[40px] h-[40px] rounded-[14px] bg-[#E8EFFF] text-[#2563EB] flex items-center justify-center">
                      <Bell className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold text-[#10B981]">
                      مفعّلة تلقائياً 100%
                    </span>
                  </div>
                  <p className="text-[28px] font-bold tracking-[-0.5px] tabular-nums">
                    +{playActivationsCount} اشتراك
                  </p>
                  <p className={`text-[12px] ${mutedCls}`}>تفعيلات Google Play</p>
                </div>
              </div>

              {/* Middle Row: Growth Chart + Active Plans Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px]">
                {/* New Users Growth Bar Chart */}
                <div className={`lg:col-span-8 ${cardCls} rounded-[28px] p-[22px] space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[19px] font-bold">نمو تسجيل العملاء الجدد</h2>
                    <span className="text-[12px] font-medium text-[#10B981]">
                      آخر 8 شهور · تحديث حي من قاعدة البيانات
                    </span>
                  </div>
                  {(() => {
                    const maxVal = Math.max(1, ...monthlyGrowthBars.map((m) => m.count));
                    return (
                      <div className="h-[178px] flex items-end justify-between gap-3 pt-4">
                        {monthlyGrowthBars.map((m, idx) => {
                          const hPct =
                            m.count > 0
                              ? Math.max(22, Math.round((m.count / maxVal) * 100))
                              : 18;
                          return (
                            <div
                              key={idx}
                              className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                            >
                              <span className={`text-[11px] font-semibold tabular-nums ${mutedCls}`}>
                                {m.count}
                              </span>
                              <div
                                className={`w-full max-w-[44px] rounded-[12px] transition-all ${
                                  m.current
                                    ? "bg-[#2563EB]"
                                    : isDark
                                    ? "bg-[#192436]"
                                    : "bg-[#E8EFFF]"
                                }`}
                                style={{ height: `${hPct}%` }}
                              />
                              <span
                                className={`text-[11.5px] font-medium ${
                                  m.current ? "text-[#2563EB] font-bold" : mutedCls
                                }`}
                              >
                                {m.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Active Plan Distribution */}
                <div className={`lg:col-span-4 ${cardCls} rounded-[28px] p-[22px] space-y-4`}>
                  <h2 className="text-[19px] font-bold">توزيع الباقات النشطة</h2>
                  {[
                    {
                      label: "باقة Free المجانية",
                      count: freeUsersCount,
                      color: "bg-[#2563EB]",
                    },
                    {
                      label: "Plus سنوي (الأكثر طلباً)",
                      count: yearlyCount,
                      color: "bg-[#10B981]",
                    },
                    {
                      label: "Plus شهري",
                      count: monthlyCount,
                      color: "bg-[#D9A441]",
                    },
                    {
                      label: "Plus مدى الحياة VIP",
                      count: lifetimeCount,
                      color: "bg-[#E05252]",
                    },
                  ].map((row) => {
                    const total = Math.max(1, users.length);
                    const pct =
                      row.count > 0
                        ? Math.max(8, Math.round((row.count / total) * 100))
                        : 0;
                    return (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className={mutedCls}>{row.label}</span>
                          <span className="font-semibold tabular-nums">
                            {row.count.toLocaleString()} عميل
                          </span>
                        </div>
                        <div className={`h-[8px] rounded-full overflow-hidden ${softRowCls}`}>
                          <div
                            className={`h-full rounded-full ${row.color}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Row: 3 Audience & Feature Usage Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-[18px]">
                <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3`}>
                  <h3 className="text-[16px] font-bold">توزيع الجمهور حسب البلد</h3>
                  {(audienceStats.topCountries.length > 0
                    ? audienceStats.topCountries
                    : [{ name: "مصر", pct: 100 }]
                  ).map((c) => (
                    <div
                      key={c.name}
                      className={`${softRowCls} rounded-[14px] px-4 py-2.5 flex items-center justify-between text-[12.5px]`}
                    >
                      <span className="font-semibold">{c.name}</span>
                      <span className="font-bold text-[#2563EB] tabular-nums">{c.pct}%</span>
                    </div>
                  ))}
                </div>

                <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3`}>
                  <h3 className="text-[16px] font-bold">الفئات العمرية الأكثر نشاطاً</h3>
                  {audienceStats.ages.map((a) => (
                    <div
                      key={a.label}
                      className={`${softRowCls} rounded-[14px] px-4 py-2.5 flex items-center justify-between text-[12.5px]`}
                    >
                      <span className="font-semibold">{a.label}</span>
                      <span className="font-bold text-[#2563EB] tabular-nums">{a.pct}%</span>
                    </div>
                  ))}
                </div>

                <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3`}>
                  <h3 className="text-[16px] font-bold">مؤشرات الاستخدام والذكاء AI</h3>
                  <div
                    className={`${softRowCls} rounded-[14px] px-4 py-2.5 flex items-center justify-between text-[12.5px]`}
                  >
                    <span className="font-semibold">طلبات المستشار ومسح الفواتير AI</span>
                    <span className="font-bold text-[#2563EB] tabular-nums">
                      {audienceStats.totalAiCalls.toLocaleString()}
                    </span>
                  </div>
                  <div
                    className={`${softRowCls} rounded-[14px] px-4 py-2.5 flex items-center justify-between text-[12.5px]`}
                  >
                    <span className="font-semibold">أكواد التفعيل النشطة</span>
                    <span className="font-bold text-[#10B981] tabular-nums">
                      {promos.length}
                    </span>
                  </div>
                  <div
                    className={`${softRowCls} rounded-[14px] px-4 py-2.5 flex items-center justify-between text-[12.5px]`}
                  >
                    <span className="font-semibold">إشعارات وبانرات الإدارة</span>
                    <span className="font-bold text-[#2563EB] tabular-nums">
                      {notifications.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== ADMIN 02: USERS & CLIENT DETAILS ==================== */}
          {tab === "users" && (
            <div className="space-y-[20px]">
              <div
                className="rounded-[30px] px-6 sm:px-[28px] py-[24px] text-white flex flex-wrap items-center justify-between gap-4"
                style={{
                  backgroundImage:
                    "linear-gradient(155deg, rgb(8, 51, 194) 4%, rgb(38, 99, 235) 52%, rgb(66, 138, 250) 91%)",
                }}
              >
                <div className="space-y-1">
                  <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.5px]">
                    إدارة العملاء والاشتراكات
                  </h1>
                  <p className="text-[13.5px] text-white/85">
                    تحويل أي حساب لأي باقة (Free / شهري / سنوي / VIP مدى الحياة) فوراً من الإدارة بدون اشتراك متجر بلاي
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("billing")}
                  className="px-[22px] py-[12px] rounded-full bg-white text-[#2563EB] text-[13.5px] font-semibold hover:bg-blue-50 transition"
                >
                  + منح اشتراك Plus يدوي
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px] items-start">
                {/* Master List (Right in RTL) */}
                <div className={`lg:col-span-7 ${cardCls} rounded-[28px] p-[22px] space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { id: "all", label: `كل العملاء (${users.length})` },
                        { id: "plus", label: `Plus (${plusUsers.length})` },
                        { id: "free", label: `Free (${freeUsersCount})` },
                        { id: "blocked", label: `موقوف (${blockedUsers.length})` },
                      ].map((f) => {
                        const active = userFilter === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setUserFilter(f.id as any)}
                            className={`px-4 py-2 rounded-full text-[12px] font-semibold transition ${
                              active
                                ? isDark
                                  ? "bg-[#2563EB] text-white"
                                  : "bg-[#0B1220] text-white"
                                : `${softRowCls} ${mutedCls}`
                            }`}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="فلترة بالاسم أو البريد..."
                      className={`${softRowCls} px-3.5 py-2 rounded-full text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                    />
                  </div>

                  <div className="space-y-2.5 max-h-[600px] overflow-y-auto pe-1">
                    {filteredUsers.map((u) => {
                      const eff = normalizePlan(
                        u.plan,
                        u.plan_expires_at,
                        u.plan_billing_cycle
                      );
                      const isSelected = selectedUser?.id === u.id;
                      const isBlocked =
                        u.account_status === "banned" || u.account_status === "suspended";
                      const cycleLabel =
                        eff === "free"
                          ? "Free"
                          : u.plan_billing_cycle === "yearly"
                          ? "Plus سنوي"
                          : u.plan_billing_cycle === "monthly"
                          ? "Plus شهري"
                          : "Plus مدى الحياة";

                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => selectClientRow(u)}
                          className={`w-full rounded-[20px] px-4 py-3.5 flex items-center justify-between gap-3 text-right transition ${
                            isSelected
                              ? isDark
                                ? "bg-[#17284E] border-[1.5px] border-[#3B82F6]"
                                : "bg-[#E8EFFF] border-[1.5px] border-[#2563EB]"
                              : `${softRowCls} border border-transparent hover:border-[#2563EB]/30`
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[14px] font-bold truncate">
                              {u.full_name || "مستخدم ميزان"}
                            </p>
                            <p className={`text-[12px] ${mutedCls} truncate`}>
                              {u.email} · <span className="font-mono">{u.user_code}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                                eff === "plus"
                                  ? "bg-white text-[#2563EB] shadow-2xs"
                                  : "bg-white/70 text-[#6B7280]"
                              }`}
                            >
                              {cycleLabel}
                            </span>
                            <span
                              className={`text-[11.5px] font-bold ${
                                isBlocked ? "text-[#D94E4E]" : "text-[#10B981]"
                              }`}
                            >
                              {isBlocked ? "موقوف" : "نشط"}
                            </span>
                          </div>
                        </button>
                      );
                    })}

                    {filteredUsers.length === 0 && (
                      <p className={`py-10 text-center text-xs ${mutedCls}`}>
                        لا يوجد عملاء مطابقون للبحث الحالي.
                      </p>
                    )}
                  </div>
                </div>

                {/* Selected Client Details Panel (Left in RTL — Matches Admin 02) */}
                <div
                  className={`lg:col-span-5 ${cardCls} rounded-[28px] border-[1.5px] border-[#2563EB] p-[22px] space-y-4 sticky top-[28px]`}
                >
                  {selectedUser ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-[18px] font-bold">تفاصيل العميل المحدد</h2>
                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            selectedUser.account_status === "banned" ||
                            selectedUser.account_status === "suspended"
                              ? "bg-[#FFF1F2] text-[#BE123C]"
                              : "bg-[#E7F8F1] text-[#10B981]"
                          }`}
                        >
                          {selectedUser.account_status === "banned"
                            ? "محظور ●"
                            : selectedUser.account_status === "suspended"
                            ? "موقوف مؤقتاً ●"
                            : "حساب نشط ●"}
                        </span>
                      </div>

                      <div>
                        <p className="text-[14px] font-bold">
                          {selectedUser.full_name || "مستخدم"} · {selectedUser.email}
                        </p>
                        <p className={`text-[11.5px] ${mutedCls} mt-0.5`}>
                          الكود: <span className="font-mono">{selectedUser.user_code}</span> · تاريخ الانضمام:{" "}
                          {selectedUser.created_at
                            ? new Date(selectedUser.created_at).toLocaleDateString("ar-EG")
                            : "—"}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className={`block text-[11.5px] ${mutedCls}`}>
                          الباقة الحالية ومصدرها
                        </label>
                        <div className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 text-[12.5px] font-semibold`}>
                          {normalizePlan(
                            selectedUser.plan,
                            selectedUser.plan_expires_at,
                            selectedUser.plan_billing_cycle
                          ) === "plus"
                            ? `Plus (${selectedUser.plan_billing_cycle || "lifetime"}) · ${
                                selectedUser.plan_source === "google_play"
                                  ? "اشتراك Google Play تلقائي"
                                  : "منح إداري محمي"
                              }`
                            : "Free مجاني → جاهز للتحويل الإداري الفوري بدون دفع"}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className={`block text-[11.5px] ${mutedCls}`}>
                          تغيير الباقة إلى
                        </label>
                        <select
                          value={selectedTargetPlan}
                          onChange={(e) => setSelectedTargetPlan(e.target.value as any)}
                          className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-[13px] font-bold focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                        >
                          <option value="yearly">Plus سنوي (365 يوم)</option>
                          <option value="monthly">Plus شهري (30 يوم)</option>
                          <option value="lifetime">Plus مدى الحياة (VIP)</option>
                          <option value="free">إرجاع إلى باقة Free المجانية</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className={`block text-[11.5px] ${mutedCls}`}>
                          ملاحظة إدارية (تُحفظ في سجل الأمان)
                        </label>
                        <input
                          value={selectedAdminNote}
                          onChange={(e) => setSelectedAdminNote(e.target.value)}
                          placeholder="منح إداري مباشر — بدون اشتراك متجر بلاي"
                          className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-[12.5px] focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                        />
                      </div>

                      <button
                        type="button"
                        disabled={updatingUser}
                        onClick={applyPlanToSelectedClient}
                        className="w-full py-3.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-semibold shadow-[0_8px_20px_rgba(37,99,235,0.28)] transition disabled:opacity-60"
                      >
                        {updatingUser
                          ? "جارٍ التحويل..."
                          : "تحويل الباقة فوراً (منح إداري مجاني) ✓"}
                      </button>

                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus =
                              selectedUser.account_status === "suspended"
                                ? "active"
                                : "suspended";
                            await fetch("/api/admin/subscriptions", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "moderate_user",
                                userId: selectedUser.id,
                                accountStatus: nextStatus,
                                suspendDays: 7,
                                banReason: selectedAdminNote || "مراجعة الحساب",
                              }),
                            });
                            setNotice(
                              nextStatus === "active"
                                ? "تم فك الإيقاف عن الحساب ✓"
                                : "تم إيقاف الحساب مؤقتاً ✓"
                            );
                            fetchPortalData();
                          }}
                          className="py-2.5 rounded-full bg-[#FDECEC] text-[#C8433E] text-[12px] font-bold hover:opacity-90 transition"
                        >
                          {selectedUser.account_status === "suspended"
                            ? "فك الإيقاف"
                            : "إيقاف مؤقت"}
                        </button>

                        {selectedUser.role !== "admin" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSafetyReason("طلب رسمي أو مخالفة شروط الاستخدام");
                              setDeleteConfirmWord("");
                              setSafetyModal({
                                kind: "delete_user",
                                targetUser: selectedUser,
                              });
                            }}
                            className="py-2.5 rounded-full bg-[#D94E4E] text-white text-[12px] font-bold hover:opacity-95 transition"
                          >
                            حذف الحساب نهائياً
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className={`py-10 text-center text-xs ${mutedCls}`}>
                      اختر أي عميل من القائمة لعرض تفاصيله وتعديل باقته.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== ADMIN 03: PLAY BILLING & DIRECT ADMIN GRANTS ==================== */}
          {tab === "billing" && (
            <div className="space-y-[20px]">
              <div
                className="rounded-[30px] px-6 sm:px-[28px] py-[24px] text-white flex flex-wrap items-center justify-between gap-4"
                style={{
                  backgroundImage:
                    "linear-gradient(155deg, rgb(8, 51, 194) 4%, rgb(38, 99, 235) 52%, rgb(66, 138, 250) 91%)",
                }}
              >
                <div className="space-y-1">
                  <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.5px]">
                    اشتراكات Google Play التلقائية والمنح اليدوي
                  </h1>
                  <p className="text-[13.5px] text-white/85">
                    الدفع من التطبيق يتم تلقائياً عبر Google Play، مع صلاحية الإدارة لتحويل أي حساب لأي باقة مجاناً
                  </p>
                </div>
                <span className="px-[20px] py-[11px] rounded-full bg-white text-[#2563EB] text-[13px] font-semibold">
                  تفعيل فوري بدون إيصالات يدوية ✓
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px] items-start">
                {/* Subscription Log Feed (Right in RTL — Matches Admin 03) */}
                <div className={`lg:col-span-7 ${cardCls} rounded-[28px] p-[22px] space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[17px] font-bold">
                      سجل الاشتراكات (Google Play + المنح اليدوي)
                    </h2>
                    <span className="text-[12px] font-semibold text-[#10B981]">
                      لا يتطلب أي مراجعة يدوية ✓
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: "all", label: `الكل (${payments.length})` },
                      { id: "google_play", label: `تلقائي · Google Play (${playActivationsCount})` },
                      { id: "admin", label: "منح يدوي من الإدارة" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setBillingFilter(f.id as any)}
                        className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold transition ${
                          billingFilter === f.id
                            ? "bg-[#2563EB] text-white"
                            : `${softRowCls} ${mutedCls}`
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 max-h-[560px] overflow-y-auto pe-1">
                    {filteredBillingRecords.map((rec) => {
                      const isPlay = String(rec.method || "")
                        .toLowerCase()
                        .includes("google play");
                      return (
                        <div
                          key={rec.id}
                          className={`rounded-[20px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
                            isPlay ? softRowCls : brandSoftRowCls
                          }`}
                        >
                          <div className="space-y-0.5">
                            <p className="text-[13.5px] font-bold">
                              {rec.user_email} ·{" "}
                              {rec.billing_cycle === "yearly"
                                ? "Plus سنوي"
                                : rec.billing_cycle === "monthly"
                                ? "Plus شهري"
                                : rec.billing_cycle === "free"
                                ? "تحويل إلى Free"
                                : "Plus مدى الحياة VIP"}
                              {Number(rec.amount) > 0 ? ` · ${rec.amount} ج.م` : ""}
                            </p>
                            <p className={`text-[11.5px] ${mutedCls}`}>
                              {rec.reference_number || rec.product_id || rec.method} ·{" "}
                              {rec.created_at
                                ? new Date(rec.created_at).toLocaleDateString("ar-EG")
                                : ""}
                            </p>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                              isPlay
                                ? "bg-[#E7F8F1] text-[#10B981]"
                                : "bg-white text-[#2563EB]"
                            }`}
                          >
                            {isPlay ? "تلقائي · Google Play" : "منح يدوي من الإدارة"}
                          </span>
                        </div>
                      );
                    })}

                    {filteredBillingRecords.length === 0 && (
                      <p className={`py-10 text-center text-xs ${mutedCls}`}>
                        لا توجد عمليات اشتراك مسجلة بعد.
                      </p>
                    )}
                  </div>
                </div>

                {/* Left Column: Direct Admin Grant Card + Google Play API Status + Gift Promos */}
                <div className="lg:col-span-5 space-y-[16px]">
                  <form
                    onSubmit={handleDirectGrantForm}
                    className={`${cardCls} rounded-[28px] border-[1.5px] border-[#2563EB] p-[20px] space-y-3.5`}
                  >
                    <h3 className="text-[16px] font-bold text-[#2563EB]">
                      منح أو تغيير باقة حساب يدوياً (بدون متجر بلاي)
                    </h3>
                    <p className={`text-[12px] leading-relaxed ${mutedCls}`}>
                      يتيح للإدارة ترقية أي مستخدم أو إهدائه أي باقة مباشرة بدون الحاجة لاشتراك أو دفع داخل التطبيق:
                    </p>

                    <div className="space-y-1">
                      <label className={`block text-[11px] font-medium ${mutedCls}`}>
                        البريد الإلكتروني أو كود الحساب (MZ-XXXXX)
                      </label>
                      <input
                        list="mizan-portal-users"
                        value={grantIdentity}
                        onChange={(e) => setGrantIdentity(e.target.value)}
                        placeholder="karim.t@outlook.com أو MZ-10420"
                        className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-[12.5px] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                      />
                      <datalist id="mizan-portal-users">
                        {users.slice(0, 200).map((u) => (
                          <option key={u.id} value={u.email}>
                            {u.full_name} ({u.user_code})
                          </option>
                        ))}
                      </datalist>
                    </div>

                    <div className="space-y-1">
                      <label className={`block text-[11px] font-medium ${mutedCls}`}>
                        تحويل الباقة إلى
                      </label>
                      <select
                        value={grantPlan}
                        onChange={(e) => setGrantPlan(e.target.value as any)}
                        className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-[12.5px] font-bold focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                      >
                        <option value="yearly">Plus سنوي · 365 يوم (مجاناً)</option>
                        <option value="lifetime">Plus مدى الحياة VIP (مجاناً)</option>
                        <option value="monthly">Plus شهري · 30 يوم (مجاناً)</option>
                        <option value="free">إلغاء الترقية وإرجاع الحساب إلى Free</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className={`block text-[11px] font-medium ${mutedCls}`}>
                        المدة / الصلاحية والملاحظة
                      </label>
                      <input
                        value={grantNote}
                        onChange={(e) => setGrantNote(e.target.value)}
                        className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-[12px] focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={grantBusy}
                      className="w-full py-[13px] rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-semibold shadow-md transition disabled:opacity-60"
                    >
                      {grantBusy
                        ? "جارٍ التفعيل..."
                        : "تفعيل الباقة للحساب فوراً (منح إداري) ✓"}
                    </button>
                  </form>

                  {/* Google Play Billing API Card */}
                  <div className={`${cardCls} rounded-[26px] p-[18px] space-y-2.5`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-[15px] font-bold">ربط Google Play Billing API</h3>
                      <span className="text-[11px] font-semibold text-[#10B981]">
                        متصل وتلقائي ●
                      </span>
                    </div>
                    {[
                      {
                        sku: "mizan_plus_monthly",
                        price: settings.plus_monthly_price,
                      },
                      {
                        sku: "mizan_plus_yearly",
                        price: settings.plus_yearly_price,
                      },
                      {
                        sku: "mizan_plus_lifetime",
                        price: settings.plus_lifetime_price,
                      },
                    ].map((item) => (
                      <div
                        key={item.sku}
                        className={`${softRowCls} rounded-[12px] px-3 py-2 flex items-center justify-between text-[12px]`}
                      >
                        <span className="font-mono font-medium">
                          {item.sku} ({item.price} ج.م)
                        </span>
                        <span className="text-[11px] font-semibold text-[#10B981]">
                          مفعّل تلقائياً
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Compact Gift Promo Codes Generator */}
                  <div className={`${cardCls} rounded-[26px] p-[18px] space-y-3`}>
                    <h3 className="text-[15px] font-bold">أكواد الهدايا والتفعيل المجاني</h3>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        value={newPromoCode}
                        onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                        placeholder="VIP2026"
                        className={`${softRowCls} rounded-[12px] px-3 py-2 text-xs font-mono uppercase focus:outline-none`}
                      />
                      <select
                        value={newPromoDays}
                        onChange={(e) => setNewPromoDays(e.target.value)}
                        className={`${softRowCls} rounded-[12px] px-2.5 py-2 text-xs font-semibold focus:outline-none`}
                      >
                        <option value="7">7 أيام Plus</option>
                        <option value="30">30 يوم Plus</option>
                        <option value="365">سنة Plus</option>
                        <option value="0">مدى الحياة</option>
                      </select>
                      <button
                        type="button"
                        disabled={promoBusy}
                        onClick={async () => {
                          if (!newPromoCode.trim()) return;
                          setPromoBusy(true);
                          const res = await fetch("/api/admin/promos", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              code: newPromoCode.trim().toUpperCase(),
                              reward_type: "activate_plus",
                              discount_percent: 0,
                              duration_days: Number(newPromoDays),
                              max_uses: Number(newPromoMax) || 100,
                            }),
                          });
                          setPromoBusy(false);
                          if (res.ok) {
                            setNewPromoCode("");
                            setNotice("تم إنشاء كود الإهداء بنجاح ✓");
                            fetchPortalData();
                          }
                        }}
                        className="rounded-[12px] bg-[#2563EB] text-white text-xs font-bold"
                      >
                        + إنشاء كود
                      </button>
                    </div>
                    {promos.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {promos.map((pr) => (
                          <span
                            key={pr.id}
                            className={`${brandSoftRowCls} px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5`}
                          >
                            <span className="font-mono text-[#2563EB]">{pr.code}</span>
                            <span className={mutedCls}>
                              ({pr.used_count}/{pr.max_uses})
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch("/api/admin/promos", {
                                  method: "DELETE",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: pr.id }),
                                });
                                fetchPortalData();
                              }}
                              className="text-[#D94E4E] hover:opacity-80"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== ADMIN 04: FEATURE FLAGS, ADMOB & QUICK PRESETS ==================== */}
          {tab === "features" && (
            <div className="space-y-[20px]">
              <div
                className="rounded-[30px] px-6 sm:px-[28px] py-[24px] text-white flex flex-wrap items-center justify-between gap-4"
                style={{
                  backgroundImage:
                    "linear-gradient(155deg, rgb(8, 51, 194) 4%, rgb(38, 99, 235) 52%, rgb(66, 138, 250) 91%)",
                }}
              >
                <div className="space-y-1">
                  <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.5px]">
                    كل ميزة في التطبيق، تحت السيطرة
                  </h1>
                  <p className="text-[13.5px] text-white/85">
                    تحكم لحظي في مفاتيح الميزات (feature_flags)، إعلانات AdMob لمستخدمي Free، وقائمة الاشتراكات السريعة
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistSettings(settings)}
                  className="px-[22px] py-[12px] rounded-full bg-white text-[#2563EB] text-[13.5px] font-semibold hover:bg-blue-50 transition"
                >
                  {saving ? "جارٍ النشر..." : "حفظ ونشر الإعدادات فوراً"}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px] items-start">
                {/* Right Card: Global & Feature Flags */}
                <div className={`lg:col-span-6 ${cardCls} rounded-[28px] p-[22px] space-y-3`}>
                  <h2 className="text-[17px] font-bold mb-2">
                    مفاتيح الميزات العامة (feature_flags)
                  </h2>

                  {[
                    {
                      kind: "root",
                      key: "ai_enabled_global",
                      title: "الذكاء الاصطناعي الشامل (المستشار + OCR + الصوت)",
                    },
                    {
                      kind: "root",
                      key: "live_rates_enabled",
                      title: "أسعار الذهب والعملات الحية (Market Pulse)",
                    },
                    {
                      kind: "root",
                      key: "referrals_enabled",
                      title: "نظام دعوة الأصدقاء والمكافآت",
                    },
                    {
                      kind: "root",
                      key: "allow_new_signups",
                      title: "السماح بإنشاء حسابات جديدة في التطبيق",
                    },
                    {
                      kind: "flag",
                      key: "wallets",
                      title: "المحافظ البنكية والتحويل الداخلي",
                    },
                    {
                      kind: "flag",
                      key: "debts_split",
                      title: "تقسيم الفاتورة بالذكاء الاصطناعي والديون",
                    },
                    {
                      kind: "flag",
                      key: "obligations",
                      title: "الأقساط والاشتراكات الشهرية",
                    },
                    {
                      kind: "flag",
                      key: "savings_zakat",
                      title: "محفظة الذهب والأصول وحاسبة الزكاة",
                    },
                    {
                      kind: "flag",
                      key: "tools_gameya",
                      title: "الجمعيات ومواعيد القبض",
                    },
                    {
                      kind: "flag",
                      key: "simulator",
                      title: "محاكي القرارات المالية قبل الشراء",
                    },
                  ].map((item) => {
                    const isOn =
                      item.kind === "root"
                        ? settings[item.key] !== false
                        : settings.feature_flags?.[item.key] !== false;
                    return (
                      <div
                        key={item.key}
                        className={`${softRowCls} rounded-[18px] px-4 py-3 flex items-center justify-between gap-3`}
                      >
                        <div>
                          <p className="text-[13px] font-bold">{item.title}</p>
                          <p className="text-[11px] font-mono text-[#2563EB]">{item.key}</p>
                        </div>
                        <BlueToggle
                          isDark={isDark}
                          checked={isOn}
                          onChange={() => {
                            if (item.kind === "root") {
                              setSettings({ ...settings, [item.key]: !isOn });
                            } else {
                              setSettings({
                                ...settings,
                                feature_flags: {
                                  ...(settings.feature_flags || {}),
                                  [item.key]: !isOn,
                                },
                              });
                            }
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Left Stacked Cards: AdMob + Subscription Presets */}
                <div className="lg:col-span-6 space-y-[18px]">
                  <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3.5`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16.5px] font-bold">
                        إعدادات إعلانات AdMob (تختفي تلقائياً لـ Plus)
                      </h2>
                      <BlueToggle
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

                    <div className={`${softRowCls} rounded-[18px] p-4 space-y-2.5`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[13px] font-bold">
                            إعلان البانر السفلي (ads_banner_enabled)
                          </p>
                          <p className={`text-[11px] font-mono ${mutedCls}`}>
                            {settings.admob_banner_id || "ca-app-pub-3940256099942544/6300978111"}
                          </p>
                        </div>
                        <BlueToggle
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
                      <input
                        dir="ltr"
                        value={settings.admob_banner_id || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, admob_banner_id: e.target.value })
                        }
                        placeholder="Banner Unit ID (اختياري)"
                        className={`w-full rounded-xl px-3 py-2 text-xs font-mono ${
                          isDark ? "bg-[#0B0F14]" : "bg-white"
                        } focus:outline-none`}
                      />
                    </div>

                    <div className={`${softRowCls} rounded-[18px] p-4 space-y-2.5`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[13px] font-bold">
                            الإعلان البيني الكامل (ads_interstitial)
                          </p>
                          <p className={`text-[11px] ${mutedCls}`}>
                            كل {settings.ads_interstitial_interval_min || 5} دقائق لمستخدمي Free
                          </p>
                        </div>
                        <BlueToggle
                          isDark={isDark}
                          checked={settings.ads_interstitial_enabled === true}
                          onChange={() =>
                            setSettings({
                              ...settings,
                              ads_interstitial_enabled: !settings.ads_interstitial_enabled,
                            })
                          }
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          dir="ltr"
                          value={settings.admob_interstitial_id || ""}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              admob_interstitial_id: e.target.value,
                            })
                          }
                          placeholder="Interstitial Unit ID"
                          className={`col-span-2 rounded-xl px-3 py-2 text-xs font-mono ${
                            isDark ? "bg-[#0B0F14]" : "bg-white"
                          } focus:outline-none`}
                        />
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
                          placeholder="دقائق"
                          className={`rounded-xl px-3 py-2 text-xs font-bold ${
                            isDark ? "bg-[#0B0F14]" : "bg-white"
                          } focus:outline-none`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Quick Subscription Presets (Matches Admin 04) */}
                  <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3.5`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16.5px] font-bold">
                        الاشتراكات السريعة (subscription_presets)
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowAddPreset(!showAddPreset)}
                        className="text-[12px] font-bold text-[#2563EB] flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة اشتراك سريع</span>
                      </button>
                    </div>

                    {showAddPreset && (
                      <div className={`${softRowCls} rounded-2xl p-3 grid grid-cols-1 sm:grid-cols-4 gap-2`}>
                        <input
                          value={presetNameAr}
                          onChange={(e) => setPresetNameAr(e.target.value)}
                          placeholder="الاسم عربي"
                          className={`rounded-xl px-3 py-2 text-xs ${
                            isDark ? "bg-[#0B0F14]" : "bg-white"
                          }`}
                        />
                        <input
                          value={presetNameEn}
                          onChange={(e) => setPresetNameEn(e.target.value)}
                          placeholder="Name EN"
                          className={`rounded-xl px-3 py-2 text-xs ${
                            isDark ? "bg-[#0B0F14]" : "bg-white"
                          }`}
                        />
                        <input
                          type="number"
                          value={presetPrice}
                          onChange={(e) => setPresetPrice(e.target.value)}
                          placeholder="السعر ج.م"
                          className={`rounded-xl px-3 py-2 text-xs font-bold ${
                            isDark ? "bg-[#0B0F14]" : "bg-white"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const amt = Number(presetPrice);
                            if ((!presetNameAr.trim() && !presetNameEn.trim()) || !amt) return;
                            const nextList = [
                              ...(Array.isArray(settings.subscription_presets)
                                ? settings.subscription_presets
                                : []),
                              {
                                name: presetNameEn.trim() || presetNameAr.trim(),
                                nameAr: presetNameAr.trim() || presetNameEn.trim(),
                                amount: amt,
                              },
                            ];
                            setSettings({ ...settings, subscription_presets: nextList });
                            setPresetNameAr("");
                            setPresetNameEn("");
                            setPresetPrice("");
                            setShowAddPreset(false);
                          }}
                          className="rounded-xl bg-[#2563EB] text-white text-xs font-bold py-2"
                        >
                          إضافة ✓
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {[
                        { name: "Netflix", amount: 165, builtin: true },
                        { name: "Spotify", amount: 75, builtin: true },
                        { name: "Shahid", amount: 120, builtin: true },
                        { name: "ChatGPT", amount: 990, builtin: true },
                        ...(Array.isArray(settings.subscription_presets)
                          ? settings.subscription_presets.map((p: any, idx: number) => ({
                              ...p,
                              idx,
                              builtin: false,
                            }))
                          : []),
                      ].map((p: any, i: number) => (
                        <span
                          key={i}
                          className={`${brandSoftRowCls} px-3.5 py-1.5 rounded-full text-[12px] font-semibold text-[#2563EB] inline-flex items-center gap-1.5`}
                        >
                          <span>
                            {p.nameAr || p.name} · {p.amount} ج.م
                          </span>
                          {!p.builtin && (
                            <button
                              type="button"
                              onClick={() => {
                                const list = settings.subscription_presets.filter(
                                  (_: any, j: number) => j !== p.idx
                                );
                                setSettings({ ...settings, subscription_presets: list });
                              }}
                              className="text-[#D94E4E]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== ADMIN 05: NOTIFICATIONS & ANNOUNCEMENTS ==================== */}
          {tab === "notifications" && (
            <div className="space-y-[20px]">
              <div
                className="rounded-[30px] px-6 sm:px-[28px] py-[24px] text-white flex flex-wrap items-center justify-between gap-4"
                style={{
                  backgroundImage:
                    "linear-gradient(155deg, rgb(8, 51, 194) 4%, rgb(38, 99, 235) 52%, rgb(66, 138, 250) 91%)",
                }}
              >
                <div className="space-y-1">
                  <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.5px]">
                    الرسالة المناسبة، في وقتها 🔔
                  </h1>
                  <p className="text-[13.5px] text-white/85">
                    إرسال إشعارات الإدارة (notifications) أو تحديث شريط الإعلان العلوي (announcement_text) مع معاينة حية على شاشة الموبايل
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sendingNotif}
                  onClick={async () => {
                    if (!notifForm.title.trim() && !settings.announcement_text?.trim()) {
                      setError("أدخل عنوان الإشعار أو نص شريط الإعلان العلوي أولاً.");
                      return;
                    }
                    setSendingNotif(true);
                    try {
                      await fetch("/api/admin/settings", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(settings),
                      });
                      if (notifForm.title.trim()) {
                        await fetch("/api/admin/notifications", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            ...notifForm,
                            type: "offer",
                          }),
                        });
                        setNotifForm((prev) => ({
                          ...prev,
                          title: "",
                          message: "",
                          image_url: "",
                        }));
                      }
                      setNotice("تم نشر الإعلان وإرسال الإشعار لأجهزة العملاء فوراً ✓");
                      fetchPortalData();
                    } finally {
                      setSendingNotif(false);
                    }
                  }}
                  className="px-[22px] py-[12px] rounded-full bg-white text-[#2563EB] text-[13.5px] font-semibold hover:bg-blue-50 transition"
                >
                  {sendingNotif ? "جارٍ الإرسال..." : "جدولة وإرسال الإشعار الآن"}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px] items-start">
                {/* Composer Card (Right in RTL — Matches Admin 05) */}
                <div className={`lg:col-span-8 ${cardCls} rounded-[28px] p-[24px] space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[18px] font-bold">إنشاء إشعار أو إعلان علوي جديد</h2>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: "all", label: `كل المستخدمين (${users.length})` },
                        { id: "free", label: "مستخدمي Free فقط" },
                        { id: "plus", label: "مشتركي Plus فقط" },
                        { id: "user", label: "عميل محدد" },
                      ].map((aud) => (
                        <button
                          key={aud.id}
                          type="button"
                          onClick={() =>
                            setNotifForm({ ...notifForm, target_scope: aud.id as any })
                          }
                          className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold transition ${
                            notifForm.target_scope === aud.id
                              ? "bg-[#2563EB] text-white"
                              : `${softRowCls} ${mutedCls}`
                          }`}
                        >
                          {aud.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {notifForm.target_scope === "user" && (
                    <div className="space-y-1">
                      <label className={`block text-[11.5px] ${mutedCls}`}>
                        البريد الإلكتروني أو الكود (MZ-XXXXX)
                      </label>
                      <input
                        value={notifForm.targetIdentifier}
                        onChange={(e) =>
                          setNotifForm({ ...notifForm, targetIdentifier: e.target.value })
                        }
                        placeholder="omar@gmail.com أو MZ-10001"
                        className={`w-full ${softRowCls} rounded-[16px] px-4 py-3 text-[13px] focus:outline-none`}
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className={`block text-[11.5px] ${mutedCls}`}>
                      نص شريط الإعلان في الرئيسية (announcement_text)
                    </label>
                    <input
                      value={settings.announcement_text || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, announcement_text: e.target.value })
                      }
                      placeholder="🔥 خصم 40% على باقة Plus السنوية لفترة محدودة..."
                      className={`w-full ${softRowCls} rounded-[16px] px-4 py-3 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`block text-[11.5px] ${mutedCls}`}>
                      عنوان الإشعار المنبثق (notifications.title)
                    </label>
                    <input
                      value={notifForm.title}
                      onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                      placeholder="ملخص الشهر الجديد وصل ✨"
                      className={`w-full ${softRowCls} rounded-[16px] px-4 py-3 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className={`block text-[11.5px] ${mutedCls}`}>
                      محتوى الرسالة وتفاصيل الإشعار
                    </label>
                    <textarea
                      rows={2}
                      value={notifForm.message}
                      onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                      placeholder="افتح ملخصك المالي الآن وشوف حققت كام في مؤشر التوازن ووفرت قد إيه!"
                      className={`w-full ${softRowCls} rounded-[16px] px-4 py-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <input
                      value={notifForm.cta_label}
                      onChange={(e) =>
                        setNotifForm({ ...notifForm, cta_label: e.target.value })
                      }
                      placeholder="نص الزر (افتح الملخص الآن)"
                      className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs focus:outline-none`}
                    />
                    <input
                      value={notifForm.promo_code}
                      onChange={(e) =>
                        setNotifForm({
                          ...notifForm,
                          promo_code: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="كود خصم (اختياري)"
                      className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs font-mono uppercase focus:outline-none`}
                    />
                    <label
                      className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs flex items-center justify-between cursor-pointer`}
                    >
                      <span className="truncate">
                        {notifForm.image_url ? "تم إرفاق صورة ✓" : "صورة عرض (اختياري)"}
                      </span>
                      <ImageIcon className="w-4 h-4 text-[#2563EB]" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBannerImageSelect}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {notifications.length > 0 && (
                    <div className="pt-4 border-t border-slate-500/15 space-y-2">
                      <p className={`text-xs font-bold ${mutedCls}`}>
                        سجل الإشعارات النشطة ({notifications.length})
                      </p>
                      <div className="space-y-2 max-h-[210px] overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold truncate">{n.title}</p>
                              <p className={`text-[11px] ${mutedCls} truncate`}>
                                {n.message || n.target_scope}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch("/api/admin/notifications", {
                                  method: "DELETE",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: n.id }),
                                });
                                fetchPortalData();
                              }}
                              className="text-[#D94E4E] hover:opacity-80 p-1 shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Phone Preview inside Mizan App (Left in RTL — Matches Admin 05) */}
                <div className={`lg:col-span-4 ${cardCls} rounded-[28px] p-[22px] space-y-4`}>
                  <p className="text-[14px] font-bold text-[#2563EB] text-center">
                    معاينة حية داخل تطبيق ميزان
                  </p>
                  <div className="rounded-[26px] p-4 min-h-[370px] bg-gradient-to-b from-[#0833C2] via-[#2563EB] to-[#DCE8FF] flex flex-col gap-3.5 shadow-inner">
                    {/* Top Gold Announcement Strip */}
                    <div className="rounded-[16px] bg-[#E8C47C] text-[#1E1607] px-3.5 py-2.5 text-[11.5px] font-bold leading-relaxed shadow-sm">
                      {settings.announcement_text ||
                        "🔥 خصم خاص على باقة Plus السنوية لفترة محدودة"}
                    </div>

                    {/* White In-App Notification Card */}
                    <div className="rounded-[22px] bg-white text-[#0B1220] p-5 shadow-xl space-y-3 text-right">
                      <h4 className="text-[16px] font-bold">
                        {notifForm.title || "ملخص الشهر الجديد وصل ✨"}
                      </h4>
                      <p className="text-[12px] text-[#6B7280] leading-relaxed">
                        {notifForm.message ||
                          "افتح ملخصك المالي الآن وشوف حققت كام في مؤشر التوازن ووفرت قد إيه!"}
                      </p>
                      {notifForm.image_url && (
                        <img
                          src={notifForm.image_url}
                          alt="Preview"
                          className="w-full h-28 object-cover rounded-xl"
                        />
                      )}
                      <div className="w-full py-2.5 rounded-full bg-[#2563EB] text-white text-[12.5px] font-semibold text-center">
                        {notifForm.cta_label || "افتح الملخص الآن"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== ADMIN 06 & 09: PRICING, MANDATORY POLICY, MAINTENANCE & AUDIT LOG ==================== */}
          {tab === "system" && (
            <div className="space-y-[20px]">
              <div
                className="rounded-[30px] px-6 sm:px-[28px] py-[24px] text-white flex flex-wrap items-center justify-between gap-4"
                style={{
                  backgroundImage:
                    "linear-gradient(155deg, rgb(8, 51, 194) 4%, rgb(38, 99, 235) 52%, rgb(66, 138, 250) 91%)",
                }}
              >
                <div className="space-y-1">
                  <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.5px]">
                    الأسعار، السياسات الإلزامية، وحماية النظام
                  </h1>
                  <p className="text-[13.5px] text-white/85">
                    إدارة أسعار باقات Plus، سياسة الخصوصية الإلزامية، التحديث الإجباري، وسجل تحركات الإدارة (Audit Log)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistSettings(settings, "تم حفظ إعدادات النظام بنجاح ✓")}
                  className="px-[22px] py-[12px] rounded-full bg-white text-[#2563EB] text-[13.5px] font-semibold hover:bg-blue-50 transition"
                >
                  {saving ? "جارٍ الحفظ..." : "حفظ إعدادات النظام"}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[18px] items-start">
                {/* Right Column: Pricing Boxes + Mandatory Privacy Policy */}
                <div className="lg:col-span-7 space-y-[18px]">
                  <div className={`${cardCls} rounded-[28px] p-[22px] space-y-4`}>
                    <h2 className="text-[17px] font-bold">
                      أسعار باقات Plus ومكافأة الدعوات (app_settings)
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        {
                          key: "plus_monthly_price",
                          label: "شهري",
                          unit: "ج.م",
                        },
                        {
                          key: "plus_yearly_price",
                          label: "سنوي",
                          unit: "ج.م",
                        },
                        {
                          key: "plus_lifetime_price",
                          label: "مدى الحياة",
                          unit: "ج.م",
                        },
                        {
                          key: "referral_reward_days",
                          label: "مكافأة الدعوة",
                          unit: "أيام Plus",
                        },
                      ].map((box) => (
                        <div
                          key={box.key}
                          className={`${softRowCls} rounded-[18px] p-3.5 text-center space-y-1.5`}
                        >
                          <p className={`text-[11.5px] ${mutedCls}`}>{box.label}</p>
                          <input
                            type="number"
                            value={settings[box.key] ?? 0}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                [box.key]: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full bg-transparent text-center text-[18px] font-bold text-[#2563EB] tabular-nums focus:outline-none"
                          />
                          <p className="text-[11px] font-semibold text-[#2563EB]">{box.unit}</p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <input
                        value={settings.support_contact || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, support_contact: e.target.value })
                        }
                        placeholder="بريد الدعم الفني"
                        className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs focus:outline-none`}
                      />
                      <input
                        value={settings.support_whatsapp || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, support_whatsapp: e.target.value })
                        }
                        placeholder="رقم واتساب الدعم (+20...)"
                        className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs focus:outline-none`}
                      />
                    </div>
                  </div>

                  {/* Mandatory Privacy Policy Consent Gate Publisher */}
                  <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3.5`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-[17px] font-bold">سياسة الخصوصية الإلزامية</h2>
                      <span
                        className={`${brandSoftRowCls} px-3 py-1 rounded-full text-[11.5px] font-mono font-semibold text-[#2563EB]`}
                      >
                        privacy_policy_version = {settings.privacy_policy_version || 1}
                      </span>
                    </div>
                    <p className={`text-[12px] ${mutedCls}`}>
                      رفع رقم الإصدار يُظهر بوابة الموافقة (ConsentGateScreen) إجبارياً لكل المستخدمين عند الفتح القادم للتطبيق:
                    </p>
                    <textarea
                      rows={5}
                      value={settings.privacy_policy_text || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, privacy_policy_text: e.target.value })
                      }
                      placeholder="يلتزم تطبيق ميزان AI بحماية بياناتك المالية محلياً وسحابياً، مع حفظ الصور والبصمة على جهازك فقط..."
                      className={`w-full ${softRowCls} rounded-[18px] p-4 text-[12.5px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#2563EB]`}
                    />
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => persistSettings(settings, "تم حفظ نص سياسة الخصوصية ✓")}
                        className={`px-4 py-2.5 rounded-full text-xs font-bold ${softRowCls}`}
                      >
                        حفظ النص فقط
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={async () => {
                          const nextVersion = Number(settings.privacy_policy_version || 1) + 1;
                          await persistSettings(
                            { ...settings, privacy_policy_version: nextVersion },
                            `تم نشر سياسة الخصوصية الإلزامية (إصدار v${nextVersion}) ✓`
                          );
                        }}
                        className="px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition"
                      >
                        رفع الإصدار إلى v{Number(settings.privacy_policy_version || 1) + 1} وإلزام الجميع بالموافقة
                      </button>
                    </div>
                  </div>
                </div>

                {/* Left Column: Force Update + Full Maintenance Mode */}
                <div className="lg:col-span-5 space-y-[18px]">
                  <div className={`${cardCls} rounded-[28px] p-[22px] space-y-3.5`}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16.5px] font-bold">التحديث الإجباري للتطبيق</h2>
                      <BlueToggle
                        isDark={isDark}
                        checked={Boolean(settings.force_update_enabled)}
                        onChange={() => {
                          setSafetyReason("تحديث أمني مهم متاح على متجر Google Play");
                          setSafetyModal({ kind: "force_update" });
                        }}
                      />
                    </div>

                    <div className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs`}>
                      <span className={mutedCls}>أقل إصدار مسموح (min_app_version)</span>
                      <input
                        dir="ltr"
                        value={settings.min_app_version || "1.0.0"}
                        onChange={(e) =>
                          setSettings({ ...settings, min_app_version: e.target.value })
                        }
                        className="w-24 bg-transparent text-left font-mono font-bold text-[#2563EB] focus:outline-none"
                      />
                    </div>

                    <div className={`${softRowCls} rounded-[14px] px-3.5 py-2.5 space-y-1 text-xs`}>
                      <span className={`block ${mutedCls}`}>رابط المتجر (force_update_url)</span>
                      <input
                        dir="ltr"
                        value={settings.force_update_url || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, force_update_url: e.target.value })
                        }
                        placeholder="https://play.google.com/store/apps/details?id=..."
                        className="w-full bg-transparent text-left font-mono text-[#2563EB] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Maintenance Mode Card (Matches Admin 06 Rose Card) */}
                  <div
                    className={`rounded-[28px] p-[22px] space-y-3 border ${
                      isDark
                        ? "bg-[#221419] border-[#7F1D1D]"
                        : "bg-[#FFF5F5] border-[#F3B5B5]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16.5px] font-bold text-[#D94E4E]">
                        وضع الصيانة الشامل (maintenance)
                      </h2>
                      <BlueToggle
                        isDark={isDark}
                        checked={Boolean(settings.maintenance_mode)}
                        onChange={() => {
                          setSafetyReason(
                            settings.maintenance_message ||
                              "ترقية قاعدة بيانات Supabase وتحديث الخدمات"
                          );
                          setSafetyModal({ kind: "maintenance" });
                        }}
                      />
                    </div>
                    <p className={`text-[12px] leading-relaxed ${mutedCls}`}>
                      عند التفعيل تظهر شاشة الصيانة المؤقتة لجميع المستخدمين مع استثناء حسابات Super Admin تلقائياً للاختبار الآمن.
                    </p>
                    <input
                      value={settings.maintenance_message || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, maintenance_message: e.target.value })
                      }
                      placeholder="رسالة الصيانة للمستخدمين..."
                      className={`w-full rounded-[14px] px-3.5 py-2.5 text-xs ${
                        isDark ? "bg-[#140C0F] text-white" : "bg-white text-[#0B1220]"
                      } focus:outline-none`}
                    />
                  </div>
                </div>
              </div>

              {/* Admin 09: Full-Width Admin Audit Log Card */}
              <div className={`${cardCls} rounded-[28px] p-[24px] space-y-3.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[18px] font-bold">
                    سجل تحركات الإدارة (Admin Audit Log)
                  </h2>
                  <span
                    className={`${brandSoftRowCls} px-3.5 py-1 rounded-full text-[11.5px] font-semibold text-[#2563EB]`}
                  >
                    قاعدة الحماية: plan_source = admin_grant لا يُلغى بواسطة مزامنة Google Play ✓
                  </span>
                </div>

                {auditLogs.length === 0 ? (
                  <p className={`text-xs py-4 ${mutedCls}`}>
                    تُسجّل هنا تلقائياً جميع عمليات المنح الإداري وتعديلات النظام فور تنفيذها.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {auditLogs.slice(0, 12).map((log) => (
                      <div
                        key={log.id}
                        className={`${softRowCls} rounded-[18px] px-4 py-3 flex flex-wrap items-center justify-between gap-2`}
                      >
                        <div>
                          <p className="text-[13px] font-bold text-[#2563EB]">
                            {log.action}{" "}
                            {log.target ? (
                              <span className="font-mono text-xs">({log.target})</span>
                            ) : null}
                          </p>
                          <p className={`text-[11.5px] ${mutedCls}`}>
                            بواسطة: {log.admin_email || "Super Admin"}
                            {log.reason ? ` · السبب: ${log.reason}` : ""}
                          </p>
                        </div>
                        <span className={`text-[11px] ${mutedCls}`}>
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
      </div>

      {/* ==================== ADMIN 09: HIGH-SAFETY CONFIRMATION MODALS ==================== */}
      {safetyModal && (
        <div
          onClick={() => setSafetyModal(null)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[500px] rounded-[28px] p-6 space-y-4 shadow-2xl border-2 ${
              isDark ? "bg-[#121822]" : "bg-white"
            } ${
              safetyModal.kind === "delete_user"
                ? "border-[#D94E4E]"
                : "border-[#D9A441]"
            }`}
          >
            {safetyModal.kind === "delete_user" ? (
              <>
                <h3 className="text-[18px] font-bold text-[#D94E4E]">
                  🗑️ تأكيد حذف حساب عميل نهائياً
                </h3>
                <p className={`text-[12.5px] leading-relaxed ${mutedCls}`}>
                  سيتم حذف حساب «
                  {safetyModal.targetUser?.full_name || safetyModal.targetUser?.email}» وجميع بياناته المالية من Supabase بلا رجعة. اكتب سبب الإجراء وكلمة{" "}
                  <strong className="text-[#D94E4E]">DELETE</strong> أو{" "}
                  <strong className="text-[#D94E4E]">حذف</strong> للتأكيد:
                </p>
                <input
                  value={safetyReason}
                  onChange={(e) => setSafetyReason(e.target.value)}
                  placeholder="السبب للسجل الأمني..."
                  className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs focus:outline-none`}
                />
                <input
                  value={deleteConfirmWord}
                  onChange={(e) => setDeleteConfirmWord(e.target.value)}
                  placeholder='اكتب "DELETE" أو "حذف"'
                  className="w-full rounded-[14px] px-3.5 py-2.5 text-xs bg-[#FDECEC] text-[#BE123C] font-bold focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={
                      deleteConfirmWord.trim().toUpperCase() !== "DELETE" &&
                      deleteConfirmWord.trim() !== "حذف"
                    }
                    onClick={async () => {
                      const target = safetyModal.targetUser;
                      if (!target) return;
                      const res = await fetch("/api/admin/users/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ userId: target.id, reason: safetyReason }),
                      });
                      setSafetyModal(null);
                      if (res.ok) {
                        setNotice("تم حذف حساب العميل وجميع بياناته نهائياً ✓");
                        setSelectedUserId("");
                        fetchPortalData();
                      } else {
                        const j = await res.json().catch(() => ({}));
                        setError(j?.error || "تعذر حذف الحساب.");
                      }
                    }}
                    className="py-3 rounded-full bg-[#D94E4E] text-white text-xs font-bold disabled:opacity-40"
                  >
                    حذف الحساب نهائياً
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafetyModal(null)}
                    className={`py-3 rounded-full text-xs font-bold ${softRowCls}`}
                  >
                    إلغاء
                  </button>
                </div>
              </>
            ) : (
              <>
                <h3 className="text-[18px] font-bold text-[#C9962B]">
                  ⚠️{" "}
                  {safetyModal.kind === "maintenance"
                    ? settings.maintenance_mode
                      ? "تأكيد إيقاف وضع الصيانة الشامل"
                      : "تأكيد تفعيل وضع الصيانة الشامل"
                    : settings.force_update_enabled
                    ? "تأكيد إيقاف التحديث الإجباري"
                    : "تأكيد تفعيل التحديث الإجباري للكل"}
                </h3>
                <p className={`text-[12.5px] leading-relaxed ${mutedCls}`}>
                  {safetyModal.kind === "maintenance"
                    ? `سيؤثر هذا الإجراء فوراً على جميع المستخدمين (${users.length} عميل) مع استثناء حسابات Super Admin.`
                    : "سيُلزم جميع مستخدمي التطبيق بالتحديث من متجر Google Play قبل المتابعة."}
                </p>
                <input
                  value={safetyReason}
                  onChange={(e) => setSafetyReason(e.target.value)}
                  placeholder="السبب لتوثيقه في سجل تحركات الإدارة..."
                  className={`w-full ${softRowCls} rounded-[14px] px-3.5 py-2.5 text-xs focus:outline-none`}
                />
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      const next =
                        safetyModal.kind === "maintenance"
                          ? {
                              ...settings,
                              maintenance_mode: !settings.maintenance_mode,
                              maintenance_message:
                                safetyReason || settings.maintenance_message,
                            }
                          : {
                              ...settings,
                              force_update_enabled: !settings.force_update_enabled,
                            };
                      setSafetyModal(null);
                      await persistSettings(next, "تم تطبيق الإجراء وتوثيقه في سجل الأمان ✓");
                    }}
                    className="py-3 rounded-full bg-[#0B1220] text-white text-xs font-bold"
                  >
                    تأكيد التنفيذ
                  </button>
                  <button
                    type="button"
                    onClick={() => setSafetyModal(null)}
                    className={`py-3 rounded-full text-xs font-bold ${softRowCls}`}
                  >
                    تراجع
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
