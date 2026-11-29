// @ts-nocheck
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  ArrowLeftRight,
  Bot,
  LayoutGrid,
  Plus,
  Wallet,
  Users,
  CalendarClock,
  PiggyBank,
  Sliders,
  UserCog,
  Crown,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Download,
  Sparkles,
  LogOut,
  X,
  Lock,
  Trash2,
  Send,
  Mic,
  Camera,
  ShieldCheck,
  Tag,
  CheckCircle2,
  Repeat,
  RefreshCw,
  User,
  KeyRound,
  Database,
  AlertTriangle,
  Ban,
  Rocket,
  Copy,
  Hash,
  Bell,
  Fingerprint,
  FileText,
  Plane,
  Trophy,
  Gift,
  WifiOff,
  Scale,
  Split,
  Megaphone,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Zap,
  ExternalLink,
  ArrowUpRight,
  ArrowDownLeft,
  Globe,
  Utensils,
  Car,
  Receipt,
  Home as HomeIcon,
  GraduationCap,
  HeartPulse,
  ShoppingBag,
  Coffee,
  CreditCard,
  Package,
  Briefcase,
  Laptop,
  TrendingUp,
  Info,
  FileCheck2,
  Cloud,
  Tv,
  Music,
  Dumbbell,
  Wifi,
  Mail,
  Landmark,
  Smartphone,
  MessageCircle,
  Lightbulb,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePlan, isAccountBlocked } from "@/lib/plan-limits";
import { initAdsForUser, maybeShowInterstitialAd } from "@/lib/admob";
import { requestAndScheduleReminders, syncHomeWidgetData, fireDeviceNotification } from "@/lib/native-features";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";
import { MotionIntro } from "@/components/MotionIntro";
import { MizanLogo } from "@/components/MizanLogo";
import { registerDeviceBiometric, verifyDeviceBiometric, hasRegisteredBiometric } from "@/lib/biometric";

type Lang = "ar" | "en";
type Theme = "light" | "dark";
type ViewId =
  | "home"
  | "transactions"
  | "copilot"
  | "hub"
  | "wallets"
  | "debts"
  | "obligations"
  | "savings"
  | "tools"
  | "simulator"
  | "plus"
  | "profile"
  | "legal"
  | "about";
type SettingsSubTab = "account" | "subscription" | "notifications" | "security" | "privacy" | "danger";

const APP_VERSION = "1.0.0";

const EXPENSE_CATS = [
  { id: "أكل وشرب", en: "Food & Dining", color: "bg-amber-500/15 text-amber-500", icon: Utensils },
  { id: "مواصلات", en: "Transport", color: "bg-blue-500/15 text-blue-500", icon: Car },
  { id: "فواتير وإنترنت", en: "Bills & Internet", color: "bg-purple-500/15 text-purple-500", icon: Receipt },
  { id: "سكن وإيجار", en: "Housing & Rent", color: "bg-pink-500/15 text-pink-500", icon: HomeIcon },
  { id: "تعليم وتطوير", en: "Education", color: "bg-emerald-500/15 text-emerald-500", icon: GraduationCap },
  { id: "صحة وعلاج", en: "Health & Medical", color: "bg-rose-500/15 text-rose-500", icon: HeartPulse },
  { id: "تسوق وملابس", en: "Shopping", color: "bg-teal-500/15 text-teal-500", icon: ShoppingBag },
  { id: "ترفيه وقهوة", en: "Coffee & Leisure", color: "bg-orange-500/15 text-orange-500", icon: Coffee },
  { id: "أقساط وديون", en: "Installments & Debts", color: "bg-slate-500/15 text-slate-400", icon: CreditCard },
  { id: "أخرى", en: "Other", color: "bg-indigo-500/15 text-indigo-500", icon: Package },
];

const INCOME_CATS = [
  { id: "مرتب شهري", en: "Monthly Salary", color: "bg-emerald-500/15 text-emerald-500", icon: Briefcase },
  { id: "عمل حر ومشاريع", en: "Freelance & Projects", color: "bg-blue-500/15 text-blue-500", icon: Laptop },
  { id: "تحصيل ديون", en: "Debt Collection", color: "bg-teal-500/15 text-teal-500", icon: Users },
  { id: "بونص وحوافز", en: "Bonus & Incentives", color: "bg-amber-500/15 text-amber-500", icon: Gift },
  { id: "أرباح استثمار", en: "Investment Returns", color: "bg-indigo-500/15 text-indigo-500", icon: TrendingUp },
];

// قوالب الاشتراكات الشهيرة السريعة (ميزة حصرية لباقة Plus)
const PRO_SUB_PRESETS = [
  { name: "Adobe Creative Cloud", amount: 950, cycle: "monthly", icon: Sparkles, color: "bg-rose-500/15 text-rose-500" },
  { name: "ChatGPT Plus", amount: 1000, cycle: "monthly", icon: Bot, color: "bg-emerald-500/15 text-emerald-500" },
  { name: "Google One / AI", amount: 350, cycle: "monthly", icon: Cloud, color: "bg-blue-500/15 text-blue-500" },
  { name: "Netflix", amount: 165, cycle: "monthly", icon: Tv, color: "bg-red-500/15 text-red-500" },
  { name: "Spotify", amount: 70, cycle: "monthly", icon: Music, color: "bg-green-500/15 text-green-500" },
  { name: "YouTube Premium", amount: 90, cycle: "monthly", icon: Tv, color: "bg-rose-600/15 text-rose-500" },
  { name: "Gym Membership", nameAr: "اشتراك جيم", amount: 750, cycle: "monthly", icon: Dumbbell, color: "bg-amber-500/15 text-amber-500" },
  { name: "Home Internet", nameAr: "إنترنت منزلي", amount: 420, cycle: "monthly", icon: Wifi, color: "bg-indigo-500/15 text-indigo-500" },
];

const POPULAR_BANKS = [
  "البنك الأهلي المصري (NBE)",
  "بنك مصر (Banque Misr)",
  "البنك التجاري الدولي (CIB)",
  "بنك QNB",
  "بنك الإسكندرية (AlexBank)",
  "مصرف أبوظبي الإسلامي (ADIB)",
  "بنك القاهرة",
  "مصرف الراجحي",
  "البنك الأهلي السعودي (SNB)",
  "بنك الإمارات دبي الوطني",
];

const POPULAR_EWALLETS = [
  "فودافون كاش (Vodafone Cash)",
  "إنستاباي (InstaPay)",
  "أورنج كاش (Orange Cash)",
  "اتصالات كاش (e& Money)",
  "وي باي (WE Pay)",
  "تيلدا (Telda)",
  "كليفر (Klivvr)",
];

const ARAB_COUNTRIES = [
  "مصر", "السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "عمان",
  "الأردن", "المغرب", "الجزائر", "تونس", "العراق", "لبنان", "فلسطين", "أخرى",
];

function createZeroAppData(lang: Lang = "ar") {
  return {
    settings: {
      lang,
      theme: "dark" as Theme,
      privacyMode: false,
      biometricLock: false,
      appPin: "",
      onboardingCompleted: false,
      baseCurrency: "EGP",
      phone: "",
      bio: "",
      monthlyIncomeTarget: 0,
      monthlyWorkHours: 160,
      reservedSavingsMonthly: 0,
      usdRate: 49.5,
      eurRate: 53.2,
      gold21Rate: 3895,
      gold24Rate: 4450,
      dismissedNotifIds: [],
      notifDailyReminder: true,
      notifDailyTime: "21:00",
      notifBillsReminder: true,
      notifBudgetAlert: true,
      notifAdminOffers: true,
    },
    wallets: [{ id: "w_cash", name: lang === "en" ? "Cash Wallet" : "المحفظة الرئيسية", balance: 0, currency: "EGP" }],
    transactions: [],
    recurring: [],
    debts: [],
    installments: [],
    subscriptions: [],
    goals: [],
    assets: [],
    gameyas: [],
    challenges: [],
    trips: [],
    quickPresets: [
      { id: "qp1", label: lang === "en" ? "Coffee" : "قهوة", amount: 45, category: "ترفيه وقهوة", emoji: "☕" },
      { id: "qp2", label: lang === "en" ? "Transport" : "مواصلات", amount: 35, category: "مواصلات", emoji: "🚗" },
      { id: "qp3", label: lang === "en" ? "Lunch" : "غدا", amount: 120, category: "أكل وشرب", emoji: "🍔" },
    ],
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [pinAttempt, setPinAttempt] = useState("");
  const [view, setView] = useState<ViewId>("home");
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>("account");

  const [profile, setProfile] = useState<any>(null);
  const [globalSettings, setGlobalSettings] = useState<any>(null);
  const [adminNotifications, setAdminNotifications] = useState<any[]>([]);
  const [data, setData] = useState<any>(createZeroAppData("ar"));
  const [toast, setToast] = useState("");
  const [undoSnapshot, setUndoSnapshot] = useState<any>(null);
  const [showIntro, setShowIntro] = useState(true);
  const [pullDist, setPullDist] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullStartY, setPullStartY] = useState<number | null>(null);

  // Bottom Sheets & Modals
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showConsentGate, setShowConsentGate] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [savingConsent, setSavingConsent] = useState(false);
  const [showCancelSubModal, setShowCancelSubModal] = useState(false);
  const [showResetDataModal, setShowResetDataModal] = useState(false);
  const [navDir, setNavDir] = useState<"next" | "prev" | "fade">("fade");
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);
  const [swipeStartY, setSwipeStartY] = useState<number | null>(null);
  const [walletQuickType, setWalletQuickType] = useState<"bank" | "ewallet" | "cash">("bank");
  const [selectedBank, setSelectedBank] = useState(POPULAR_BANKS[0]);
  const [selectedEwallet, setSelectedEwallet] = useState(POPULAR_EWALLETS[0]);
  const [cancellingSub, setCancellingSub] = useState(false);
  const [showWrapped, setShowWrapped] = useState(false);
  const [showAddSheet, setShowAddSheet] = useState(false);
  const [addSheetTab, setAddSheetTab] = useState<"manual" | "ai">("manual");
  const [onboardForm, setOnboardForm] = useState({ currency: "EGP", currentBalance: "", monthlyIncome: "", monthlySavings: "" });

  // Account Form
  const [accountName, setAccountName] = useState("");
  const [accountCountry, setAccountCountry] = useState("");
  const [accountAge, setAccountAge] = useState("");
  const [accountGender, setAccountGender] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  // AI / Voice / OCR
  const [aiBarText, setAiBarText] = useState("");
  const [aiBarBusy, setAiBarBusy] = useState(false);
  const [recording, setRecording] = useState(false);

  // Filters
  const [txSearch, setTxSearch] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState("all");

  // Forms
  const [txForm, setTxForm] = useState({ type: "expense", amount: "", walletId: "w_cash", category: "أكل وشرب", notes: "" });
  const [recForm, setRecForm] = useState({ type: "income", amount: "", category: "مرتب شهري", notes: "" });
  const [walletForm, setWalletForm] = useState({ name: "", balance: "0", currency: "EGP" });
  const [transferForm, setTransferForm] = useState({ fromId: "w_cash", toId: "w_cash", amount: "" });
  const [debtForm, setDebtForm] = useState({ direction: "owe", person: "", totalAmount: "", notes: "" });
  const [splitForm, setSplitForm] = useState({ title: "", total: "", friends: "" });
  const [insForm, setInsForm] = useState({ name: "", monthlyAmount: "", totalMonths: "12" });
  const [subForm, setSubForm] = useState({ name: "", amount: "", cycle: "monthly" });
  const [goalForm, setGoalForm] = useState({ name: "", targetAmount: "", savedAmount: "0" });
  const [assetForm, setAssetForm] = useState({ type: "gold21", name: "", quantity: "", purchasePricePerUnit: "" });
  const [gameyaForm, setGameyaForm] = useState({ name: "", monthlyShare: "", totalMembers: "10", payoutMonth: "5", paidMonths: "0" });
  const [challengeForm, setChallengeForm] = useState({ title: "", targetDays: "7" });
  const [tripForm, setTripForm] = useState({ name: "", budget: "", spent: "0" });

  // Simulator
  const [sim, setSim] = useState({ name: "", price: 20000, mode: "installment" as "cash" | "installment", downPayment: 4000, months: 12 });
  const [simAiReply, setSimAiReply] = useState("");
  const [simAiBusy, setSimAiBusy] = useState(false);

  // Copilot Chat
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [chatBusy, setChatBusy] = useState(false);

  // Plus, Promo & Referral
  const [promoCode, setPromoCode] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoMsg, setPromoMsg] = useState("");
  const [refInput, setRefInput] = useState("");
  const [refBusy, setRefBusy] = useState(false);
  const [refMsg, setRefMsg] = useState("");
  const [upgradeBusy, setUpgradeBusy] = useState(false);

  const lang: Lang = data?.settings?.lang === "en" ? "en" : "ar";
  const theme: Theme = data?.settings?.theme === "light" ? "light" : "dark";
  const isDark = theme === "dark";
  const isAr = lang === "ar";
  const isPlus = normalizePlan(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle) === "plus";
  const cur = data?.settings?.baseCurrency || "EGP";
  const isFeatureOn = (key: string) => {
    const flags = globalSettings?.feature_flags;
    if (!flags || typeof flags !== "object") return true;
    return flags[key] !== false;
  };

  const showToast = (msg: string, prevDataForUndo?: any) => {
    setToast(msg);
    setUndoSnapshot(prevDataForUndo || null);
    setTimeout(() => {
      setToast((c) => (c === msg ? "" : c));
      setUndoSnapshot((u: any) => (u === prevDataForUndo ? null : u));
    }, 4200);
  };

  const MAIN_TABS: ViewId[] = ["home", "transactions", "copilot", "hub"];

  const navigateTo = (nextView: ViewId, dir: "next" | "prev" | "fade" = "fade") => {
    setNavDir(dir);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "instant" as any });
  };

  // Native Back handling
  useEffect(() => {
    const onPop = () => {
      if (showAddSheet) { setShowAddSheet(false); return; }
      if (showWrapped) { setShowWrapped(false); return; }
      if (view !== "home") { setView("home"); return; }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [showAddSheet, showWrapped, view]);

  useEffect(() => {
    if (isPlus && view === "plus") {
      setView("profile");
      setSettingsSubTab("subscription");
    }
  }, [isPlus, view]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    if (data?.settings?.privacyMode) document.body.classList.add("privacy-blur");
    else document.body.classList.remove("privacy-blur");
  }, [lang, isAr, data?.settings?.privacyMode]);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const goOnline = async () => {
      setIsOnline(true);
      const pending = localStorage.getItem("mizan_offline_pending");
      if (pending) {
        try {
          await fetch("/api/app-state", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appData: JSON.parse(pending) }) });
          localStorage.removeItem("mizan_offline_pending");
          showToast(isAr ? "تمت مزامنة بيانات الأوفلاين!" : "Offline data synced!");
        } catch {}
      }
    };
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => { window.removeEventListener("online", goOnline); window.removeEventListener("offline", goOffline); };
  }, [isAr]);

  async function fetchLiveRates(currentData: any) {
    try {
      const res = await fetch("/api/rates", { cache: "no-store" });
      if (!res.ok) return currentData;
      const rates = await res.json();
      return {
        ...currentData,
        settings: {
          ...currentData.settings,
          usdRate: rates.usdRate || currentData.settings.usdRate,
          eurRate: rates.eurRate || currentData.settings.eurRate,
          gold21Rate: rates.gold21Rate || currentData.settings.gold21Rate,
          gold24Rate: rates.gold24Rate || currentData.settings.gold24Rate,
        },
      };
    } catch {
      return currentData;
    }
  }

  async function loadAppState(silent = false) {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/app-state", { cache: "no-store" });
      if (res.status === 401) { router.replace("/login"); return; }
      const json = await res.json();
      if (json?.globalSettings) setGlobalSettings(json.globalSettings);
      if (Array.isArray(json?.notifications)) {
        setAdminNotifications(json.notifications);
        try {
          const pushedIds: string[] = JSON.parse(localStorage.getItem("mizan_pushed_notif_ids") || "[]");
          const newPushNotifs = json.notifications.filter((n: any) => n.push_to_device !== false && !pushedIds.includes(n.id));
          if (newPushNotifs.length > 0) {
            for (const n of newPushNotifs.slice(0, 2)) {
              fireDeviceNotification(n.title, n.message);
              pushedIds.push(n.id);
            }
            localStorage.setItem("mizan_pushed_notif_ids", JSON.stringify(pushedIds.slice(-50)));
          }
        } catch {}
      }
      if (json?.profile) {
        setProfile(json.profile);
        setAccountName(json.profile.full_name || "");
        if (!json.profile.accepted_terms_at) setShowConsentGate(true);
        setAccountCountry(json.profile.country || "");
        setAccountAge(json.profile.age ? String(json.profile.age) : "");
        setAccountGender(json.profile.gender || "");
        initAdsForUser(json.profile.plan, json.profile.plan_expires_at, json.profile.plan_billing_cycle, json?.globalSettings?.ads_enabled_global ?? true);
      }

      const def = createZeroAppData(json?.appData?.settings?.lang || "ar");
      let merged =
        json?.appData && Object.keys(json.appData).length > 0
          ? { ...def, ...json.appData, settings: { ...def.settings, ...(json.appData.settings || {}) } }
          : def;

      if (json?.globalSettings?.live_rates_enabled !== false) {
        merged = await fetchLiveRates(merged);
      }

      setData(merged);
      localStorage.setItem("mizan_cached_data", JSON.stringify(merged));
      if (!silent && merged.settings.biometricLock && (merged.settings.appPin || hasRegisteredBiometric())) setIsLocked(true);
      if (!merged.settings.onboardingCompleted) setShowOnboarding(true);
    } catch {
      const cached = localStorage.getItem("mizan_cached_data");
      if (cached) setData(JSON.parse(cached));
    } finally {
      if (!silent) setLoading(false);
    }
  }

  // تزامن فوري ومستمر مع لوحة الإدارة (كل 30 ثانية + عند فتح التطبيق أو العودة إليه)
  useEffect(() => {
    loadAppState();
    const onFocus = () => loadAppState(true);
    const onVis = () => { if (document.visibilityState === "visible") loadAppState(true); };
    const timer = setInterval(() => loadAppState(true), 30000);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  async function persistData(nextData: any, extraProfile?: { fullName?: string; country?: string; age?: any; gender?: string }) {
    setData(nextData);
    try { localStorage.setItem("mizan_cached_data", JSON.stringify(nextData)); } catch {}
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      localStorage.setItem("mizan_offline_pending", JSON.stringify(nextData));
      return;
    }
    await fetch("/api/app-state", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appData: nextData, ...extraProfile }) }).catch(() => {});
  }

  async function completeOnboarding(skip = false) {
    const balanceNum = skip ? 0 : Number(onboardForm.currentBalance) || 0;
    const incomeNum = skip ? 0 : Number(onboardForm.monthlyIncome) || 0;
    const savingsNum = skip ? 0 : Number(onboardForm.monthlySavings) || 0;
    const nextWallets = data.wallets.map((w: any, idx: number) =>
      idx === 0 ? { ...w, balance: balanceNum, currency: onboardForm.currency } : { ...w, currency: onboardForm.currency }
    );
    await persistData({
      ...data,
      wallets: nextWallets,
      settings: {
        ...data.settings,
        onboardingCompleted: true,
        baseCurrency: onboardForm.currency,
        monthlyIncomeTarget: incomeNum,
        reservedSavingsMonthly: savingsNum,
      },
    });
    setShowOnboarding(false);
    showToast(isAr ? "أهلاً بك في ميزان AI!" : "Welcome to Mizan AI!");
  }

  const visibleNotifs = useMemo(() => {
    const dismissed = data?.settings?.dismissedNotifIds || [];
    return adminNotifications.filter((n) => !dismissed.includes(n.id));
  }, [adminNotifications, data?.settings?.dismissedNotifIds]);

  const bannerNotifs = useMemo(() => visibleNotifs.filter((n) => n.display_style !== "popup"), [visibleNotifs]);
  const activePopupNotif = useMemo(() => visibleNotifs.find((n) => n.display_style === "popup") || null, [visibleNotifs]);

  const dismissNotif = (id: string) => {
    const dismissed = [...(data?.settings?.dismissedNotifIds || []), id];
    persistData({ ...data, settings: { ...data.settings, dismissedNotifIds: dismissed } });
  };

  const fmt = (amount: number, currency?: string) => {
    const c = currency || cur;
    const n = Math.round(Number(amount) || 0).toLocaleString("en-US");
    if (c === "USD") return `$${n}`;
    if (c === "EUR") return `€${n}`;
    const arMap: any = { EGP: "ج.م", SAR: "ر.س", AED: "د.إ" };
    return `${n} ${isAr ? arMap[c] || c : c}`;
  };

  const catInfo = (id: string) => {
    const f = [...EXPENSE_CATS, ...INCOME_CATS].find((c) => c.id === id);
    return { label: f ? (isAr ? f.id : f.en) : id, Icon: f?.icon || CreditCard, color: f?.color || "bg-slate-500/15 text-slate-400" };
  };

  const metrics = useMemo(() => {
    const totalLiquidity = (data.wallets || []).reduce((s: number, w: any) => s + (Number(w.balance) || 0), 0);
    const remInsMonth = (data.installments || []).filter((i: any) => !i.paidThisMonth && Number(i.paidMonths) < Number(i.totalMonths)).reduce((s: number, i: any) => s + Number(i.monthlyAmount || 0), 0);
    const monthlySubs = (data.subscriptions || []).reduce((s: number, x: any) => s + (x.cycle === "yearly" ? Number(x.amount || 0) / 12 : Number(x.amount || 0)), 0);
    const reserved = Number(data.settings?.reservedSavingsMonthly) || 0;
    const safeToSpend = totalLiquidity - (remInsMonth + monthlySubs + reserved);
    syncHomeWidgetData(safeToSpend, cur);

    let totalIncome = 0;
    let totalExpenses = 0;
    const expByCat: Record<string, number> = {};
    (data.transactions || []).forEach((t: any) => {
      const amt = Number(t.amount) || 0;
      if (t.type === "income") totalIncome += amt;
      else {
        totalExpenses += amt;
        expByCat[t.category] = (expByCat[t.category] || 0) + amt;
      }
    });

    const debtsOwe = (data.debts || []).filter((d: any) => d.direction === "owe").reduce((s: number, d: any) => s + Math.max(0, Number(d.totalAmount) - Number(d.paidAmount || 0)), 0);
    const debtsOwed = (data.debts || []).filter((d: any) => d.direction === "owed").reduce((s: number, d: any) => s + Math.max(0, Number(d.totalAmount) - Number(d.paidAmount || 0)), 0);
    const goalsSaved = (data.goals || []).reduce((s: number, g: any) => s + Number(g.savedAmount || 0), 0);
    const assetsVal = (data.assets || []).reduce((s: number, a: any) => {
      const rate = a.type === "gold21" ? data.settings.gold21Rate : a.type === "gold24" ? data.settings.gold24Rate : a.type === "usd" ? data.settings.usdRate : data.settings.eurRate;
      return s + Number(a.quantity || 0) * Number(rate || 1);
    }, 0);
    const remInsAll = (data.installments || []).reduce((s: number, i: any) => s + Math.max(0, Number(i.totalMonths) - Number(i.paidMonths || 0)) * Number(i.monthlyAmount || 0), 0);
    const netWorth = totalLiquidity + goalsSaved + assetsVal + debtsOwed - (debtsOwe + remInsAll);
    const effectiveIncome = totalIncome > 0 ? totalIncome : Number(data.settings?.monthlyIncomeTarget) || 0;
    const savingsRate = effectiveIncome > 0 ? Math.max(0, Math.round(((effectiveIncome - totalExpenses) / effectiveIncome) * 100)) : 0;
    const hasActivity = totalLiquidity > 0 || totalIncome > 0 || totalExpenses > 0;
    const healthScore = !hasActivity ? 0 : Math.min(99, Math.max(15, 50 + Math.round(savingsRate * 0.35) + (safeToSpend > 0 ? 15 : -15)));

    const nisabValue = Math.round(85 * (Number(data.settings?.gold24Rate) || 4450));
    const zakatableWealth = totalLiquidity + goalsSaved + assetsVal;
    const zakatDue = zakatableWealth >= nisabValue ? Math.round(zakatableWealth * 0.025) : 0;
    const budget503020 = { needs: Math.round(effectiveIncome * 0.5), wants: Math.round(effectiveIncome * 0.3), savings: Math.round(effectiveIncome * 0.2) };
    const hourlyWage = effectiveIncome > 0 ? effectiveIncome / Math.max(1, Number(data.settings?.monthlyWorkHours) || 160) : 0;

    return { totalLiquidity, safeToSpend, totalIncome, totalExpenses, debtsOwe, debtsOwed, goalsSaved, assetsVal, netWorth, savingsRate, healthScore, expByCat, remInsMonth, monthlySubs, effectiveIncome, nisabValue, zakatableWealth, zakatDue, budget503020, hourlyWage };
  }, [data, cur]);

  const simProjection = useMemo(() => {
    const monthlySurplus = Math.max(0, metrics.effectiveIncome - metrics.totalExpenses - metrics.monthlySubs - metrics.remInsMonth);
    const monthlyIns = sim.mode === "installment" ? Math.max(0, (sim.price - sim.downPayment) / Math.max(1, sim.months)) : 0;
    const immediateHit = sim.mode === "cash" ? sim.price : sim.downPayment;
    const workHoursCost = metrics.hourlyWage > 0 ? Math.round(sim.price / metrics.hourlyWage) : 0;
    const monthsArr = [1, 2, 3, 4, 5, 6].map((m) => {
      const withoutBuy = Math.round(metrics.safeToSpend + (m - 1) * monthlySurplus * 0.6);
      const totalDed = immediateHit + (sim.mode === "installment" ? monthlyIns * Math.min(m, sim.months) : 0);
      return { month: m, withoutBuy, withBuy: Math.round(withoutBuy - totalDed) };
    });
    const minAfter = Math.min(...monthsArr.map((x) => x.withBuy));
    const verdict = sim.price <= 0 ? "idle" : minAfter < 0 ? "danger" : minAfter < 3000 ? "caution" : "safe";
    return { monthlyIns, monthsArr, minAfter, verdict, workHoursCost };
  }, [sim, metrics]);

  async function logQuickPreset(preset: any) {
    const amt = Number(preset.amount) || 0;
    if (!amt) return;
    const wId = data.wallets[0]?.id || "w_cash";
    const newTx = { id: `tx_${Date.now()}`, type: "expense", amount: amt, currency: cur, walletId: wId, category: preset.category || "أخرى", date: new Date().toISOString().split("T")[0], notes: preset.label };
    const wallets = data.wallets.map((w: any) => (w.id === wId ? { ...w, balance: Number(w.balance) - amt } : w));
    await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] });
    showToast(isAr ? `تم تسجيل ${preset.label} (${fmt(amt)})` : `Logged ${preset.label}`);
    maybeShowInterstitialAd(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle, globalSettings?.ads_enabled_global ?? true);
  }

  async function handleSmartAiEntry(imageBase64?: string, imageMimeType?: string) {
    if (!isPlus) { setShowAddSheet(false); navigateTo("plus"); return; }
    if (!aiBarText.trim() && !imageBase64) return;
    setAiBarBusy(true);
    try {
      const res = await fetch("/api/ai/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: aiBarText, imageBase64, imageMimeType, lang }) });
      const json = await res.json();
      if (!res.ok) { showToast(json?.error || "Error"); return; }
      const items = Array.isArray(json.items) ? json.items : json.parsed ? [json.parsed] : [];
      if (items.length === 0) { showToast(isAr ? "لم يتم التعرف على مبلغ واضح." : "No amount found."); return; }
      const wId = data.wallets[0]?.id || "w_cash";
      let netDelta = 0;
      const newTxs = items.map((p: any, idx: number) => {
        const amt = Number(p.amount) || 0;
        netDelta += p.type === "income" ? amt : -amt;
        return { id: `tx_${Date.now()}_${idx}`, type: p.type === "income" ? "income" : "expense", amount: amt, currency: cur, walletId: wId, category: p.category || "أخرى", date: new Date().toISOString().split("T")[0], notes: p.note || aiBarText || "AI" };
      });
      const wallets = data.wallets.map((w: any) => (w.id === wId ? { ...w, balance: Number(w.balance) + netDelta } : w));
      await persistData({ ...data, wallets, transactions: [...newTxs, ...data.transactions] });
      setAiBarText("");
      setShowAddSheet(false);
      showToast(isAr ? `تم تسجيل ${newTxs.length} معاملة بالذكاء الاصطناعي!` : `Logged ${newTxs.length} item(s)!`);
    } finally { setAiBarBusy(false); }
  }

  function handleReceiptFile(e: any) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result || "").split(",")[1];
      if (base64) handleSmartAiEntry(base64, file.type);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function startVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { showToast(isAr ? "التسجيل الصوتي غير مدعوم هنا" : "Voice not supported"); return; }
    const rec = new SR();
    rec.lang = isAr ? "ar-EG" : "en-US";
    rec.onstart = () => setRecording(true);
    rec.onend = () => setRecording(false);
    rec.onresult = (e: any) => setAiBarText((prev) => `${prev ? prev + " " : ""}${e.results[0][0].transcript}`);
    rec.start();
  }

  async function handleRequestPlus(cycle: "monthly" | "yearly" | "lifetime") {
    setUpgradeBusy(true);
    const price = cycle === "lifetime" ? globalSettings?.plus_lifetime_price || 2499 : cycle === "yearly" ? globalSettings?.plus_yearly_price || 999 : globalSettings?.plus_monthly_price || 99;
    try {
      const res = await fetch("/api/payments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: `طلب اشتراك (${cycle === "lifetime" ? "مدى الحياة" : cycle === "yearly" ? "سنوي" : "شهري"})`,
          amount: price,
          billingCycle: cycle,
        }),
      });
      if (res.ok) {
        showToast(isAr ? "تم إرسال طلب التفعيل بنجاح — سيتم مراجعته وتفعيله من الإدارة." : "Activation request sent to Admin!");
      } else {
        const json = await res.json().catch(() => ({}));
        showToast(json?.error || "تعذر إرسال الطلب");
      }
    } finally {
      setUpgradeBusy(false);
    }
  }

  function exportProPDF() {
    if (!isPlus) {
      navigateTo("plus");
      showToast(isAr ? "تقارير PDF الاحترافية متاحة لباقة Plus فقط" : "PDF Reports are Plus only");
      return;
    }
    const win = window.open("", "_blank");
    if (!win) {
      showToast(isAr ? "يرجى السماح بفتح النوافذ لتصدير التقرير" : "Please allow popups to export PDF");
      return;
    }
    const dateStr = new Date().toLocaleDateString(isAr ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" });
    const topCats = Object.entries(metrics.expByCat || {})
      .sort((a: any, b: any) => b[1] - a[1])
      .slice(0, 6);
    const catBarsHtml = topCats.length
      ? topCats
          .map(([cat, val]: any) => {
            const pct = metrics.totalExpenses > 0 ? Math.round((val / metrics.totalExpenses) * 100) : 0;
            return `<div class="cat-row"><div class="cat-head"><span>${catInfo(cat).label}</span><strong>${fmt(val)} (${pct}%)</strong></div><div class="bar-bg"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
          })
          .join("")
      : `<p style="color:#64748b;font-size:12px">${isAr ? "لا توجد مصاريف مسجلة في هذه الفترة." : "No expenses recorded."}</p>`;

    const rowsHtml = (data.transactions || []).length
      ? (data.transactions || [])
          .slice(0, 60)
          .map(
            (t: any) => `<tr>
              <td class="mono">${t.date || "-"}</td>
              <td><span class="pill">${catInfo(t.category).label}</span></td>
              <td>${t.notes || "-"}</td>
              <td class="mono ${t.type === "income" ? "pos" : "neg"}">${t.type === "income" ? "+" : "-"}${fmt(t.amount, t.currency)}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:24px">${isAr ? "لا توجد معاملات مسجلة" : "No transactions"}</td></tr>`;

    win.document.write(`<!DOCTYPE html>
<html lang="${isAr ? "ar" : "en"}" dir="${isAr ? "rtl" : "ltr"}">
<head>
  <meta charset="UTF-8" />
  <title>${isAr ? "كشف الحساب المالي — ميزان" : "Financial Statement — Mizan"}</title>
  <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Alexandria', sans-serif; background: #ffffff; color: #14191f; padding: 36px; line-height: 1.6; }
    .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 22px; border-bottom: 2px solid #14191f; margin-bottom: 24px; }
    .brand { display: flex; align-items: center; gap: 14px; }
    .logo-box { width: 52px; height: 52px; border-radius: 14px; background: #14191f; display: flex; align-items: center; justify-content: center; }
    .brand h1 { font-size: 22px; font-weight: 800; color: #14191f; }
    .brand p { font-size: 11px; color: #64748b; }
    .meta { text-align: ${isAr ? "left" : "right"}; font-size: 11px; color: #475569; }
    .meta strong { color: #14191f; display: block; font-size: 13px; margin-bottom: 2px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 26px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px 16px; background: #f8fafc; }
    .kpi.dark { background: #14191f; color: #fff; border-color: #14191f; }
    .kpi span { font-size: 10px; color: #64748b; display: block; font-weight: 600; }
    .kpi.dark span { color: #94a3b8; }
    .kpi h2 { font-size: 18px; font-weight: 800; margin-top: 6px; font-variant-numeric: tabular-nums; }
    .kpi.dark h2 { color: #10b981; }
    .section-title { font-size: 13px; font-weight: 800; color: #14191f; margin: 22px 0 12px; display: flex; align-items: center; gap: 8px; }
    .section-title::before { content: ""; width: 4px; height: 16px; background: #10b981; border-radius: 4px; display: inline-block; }
    .cats-box { border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; margin-bottom: 24px; }
    .cat-row { margin-bottom: 10px; }
    .cat-row:last-child { margin-bottom: 0; }
    .cat-head { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 4px; }
    .bar-bg { height: 7px; background: #f1f5f9; border-radius: 99px; overflow: hidden; }
    .bar-fill { height: 100%; background: linear-gradient(90deg, #10b981, #2563eb); border-radius: 99px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background: #14191f; color: #fff; padding: 10px 12px; text-align: ${isAr ? "right" : "left"}; font-weight: 700; }
    th:first-child { border-radius: ${isAr ? "0 10px 10px 0" : "10px 0 0 10px"}; }
    th:last-child { border-radius: ${isAr ? "10px 0 0 10px" : "0 10px 10px 0"}; }
    td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
    tr:nth-child(even) td { background: #fafafa; }
    .pill { background: #f1f5f9; padding: 3px 8px; border-radius: 99px; font-size: 10px; font-weight: 600; color: #334155; }
    .mono { font-variant-numeric: tabular-nums; font-weight: 700; }
    .pos { color: #059669; }
    .neg { color: #e11d48; }
    .footer { margin-top: 32px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; gap: 16px; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <div class="logo-box">
        <svg width="28" height="28" viewBox="0 0 64 64" fill="none"><path d="M14 22L32 14L50 22" stroke="#10B981" stroke-width="4.5" stroke-linecap="round"/><path d="M16 48V24L32 36L48 24V48" stroke="#F5F5F0" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="14" r="4" fill="#E5C07B"/></svg>
      </div>
      <div>
        <h1>${isAr ? "كشف الحساب المالي — ميزان" : "Mizan Financial Statement"}</h1>
        <p>${isAr ? "تقرير منظم للإدارة المالية الشخصية" : "Personal Finance Executive Report"}</p>
      </div>
    </div>
    <div class="meta">
      <strong>${profile?.full_name || "مستخدم ميزان"}</strong>
      <div>User ID: ${profile?.user_code || "-"}</div>
      <div>${isAr ? "تاريخ الإصدار:" : "Date:"} ${dateStr}</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi dark"><span>${isAr ? "المتاح للصرف بأمان" : "Safe-to-Spend"}</span><h2>${fmt(metrics.safeToSpend)}</h2></div>
    <div class="kpi"><span>${isAr ? "إجمالي السيولة" : "Total Liquidity"}</span><h2>${fmt(metrics.totalLiquidity)}</h2></div>
    <div class="kpi"><span>${isAr ? "إجمالي المصاريف" : "Total Expenses"}</span><h2 style="color:#e11d48">${fmt(metrics.totalExpenses)}</h2></div>
    <div class="kpi"><span>${isAr ? "صافي الثروة" : "Net Worth"}</span><h2>${fmt(metrics.netWorth)}</h2></div>
  </div>

  <div class="section-title">${isAr ? "تحليل توزيع المصاريف" : "Expense Breakdown"}</div>
  <div class="cats-box">${catBarsHtml}</div>

  <div class="section-title">${isAr ? "سجل المعاملات التفصيلي" : "Transaction Ledger"}</div>
  <table>
    <thead><tr><th>${isAr ? "التاريخ" : "Date"}</th><th>${isAr ? "الفئة" : "Category"}</th><th>${isAr ? "الوصف" : "Description"}</th><th>${isAr ? "المبلغ" : "Amount"}</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>

  <div class="footer">
    <span>${isAr ? "تم إنشاء هذا التقرير تلقائياً عبر تطبيق ميزان AI للاستخدام الشخصي فقط ولا يمثل مستنداً رسمياً أو استشارة مالية معتمدة." : "Generated by Mizan AI for personal tracking only."}</span>
    <span>Mizan AI • v${APP_VERSION}</span>
  </div>
  <script>window.onload = () => setTimeout(() => window.print(), 350);</script>
</body>
</html>`);
    win.document.close();
  }

  function handleAvatarUpload(e: any) {
    if (!isPlus) {
      navigateTo("plus");
      showToast(isAr ? "الصورة الشخصية ميزة حصرية لباقة Plus" : "Custom Avatar is a Plus feature");
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const size = 240;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx?.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        await fetch("/api/app-state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appData: data, avatarUrl: dataUrl }),
        });
        setProfile((p: any) => ({ ...p, avatar_url: dataUrl }));
        showToast(isAr ? "تم تحديث صورتك الشخصية بنجاح ✓" : "Profile photo updated ✓");
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function exportCSV() {
    const rows = [["Date", "Type", "Amount", "Category", "Notes"], ...(data.transactions || []).map((t: any) => [t.date, t.type, t.amount, t.category, (t.notes || "").replace(/,/g, " ")])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" }));
    a.download = "mizan-ai-report.csv";
    a.click();
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  // Signature Mizan Brand Palette (Logo Slate #14191F + Emerald #10B981 + Gold #E5C07B + Crisp White)
  const bgApp = isDark ? "bg-[#0D1117] text-[#F5F7FA]" : "bg-[#F7F8FA] text-[#14191F]";
  const surface = isDark
    ? "bg-[#141A22] border-white/[0.07]"
    : "bg-white border-slate-200/75 shadow-[0_2px_10px_rgba(20,25,31,0.03)]";
  const inputCls = isDark
    ? "bg-[#0D1117] border-white/[0.1] text-white placeholder:text-slate-500 focus:border-emerald-500"
    : "bg-[#F4F6F8] border-slate-200 text-[#14191F] placeholder:text-slate-400 focus:bg-white focus:border-[#14191F]";
  const muted = isDark ? "text-slate-400" : "text-slate-500";
  const BackIcon = isAr ? ChevronRight : ChevronLeft;
  const ForwardIcon = isAr ? ChevronLeft : ChevronRight;

  // Lock Screen (Real Device Biometric Fingerprint/Face + PIN Fallback)
  if (isLocked) {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0D1117] text-white flex items-center justify-center p-6">
        <div className="max-w-xs w-full bg-[#14191F] border border-white/10 rounded-[30px] p-6 text-center space-y-5 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/20">
            <Fingerprint className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold">{isAr ? "ميزان مقفول لحمايتك" : "Mizan is Locked"}</h2>
            <p className="text-xs text-zinc-400 mt-1">{isAr ? "استخدم بصمة الجهاز أو رمز PIN للمتابعة" : "Use device biometrics or PIN"}</p>
          </div>

          {hasRegisteredBiometric() && (
            <button
              onClick={async () => {
                const res = await verifyDeviceBiometric();
                if (res.ok) {
                  setIsLocked(false);
                  setPinAttempt("");
                } else {
                  showToast(res.error || "تعذر التحقق بالبصمة");
                }
              }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-blue-600 to-emerald-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 active:scale-95 transition shadow-lg shadow-blue-600/25"
            >
              <Fingerprint className="w-5 h-5" />
              <span>{isAr ? "فتح ببصمة الجهاز" : "Unlock with Biometrics"}</span>
            </button>
          )}

          {data.settings.appPin && (
            <div className="space-y-4 pt-2 border-t border-white/10">
              <div className="flex justify-center gap-2.5 py-1">
                {[0, 1, 2, 3].map((dot) => (
                  <span key={dot} className={`w-3 h-3 rounded-full transition ${pinAttempt.length > dot ? "bg-[#10B981]" : "bg-white/15"}`} />
                ))}
              </div>
              <p className="text-[11px] text-slate-400">{isAr ? "أدخل رمز PIN" : "Enter PIN"}</p>
              <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto" dir="ltr">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
                  k === "" ? (
                    <div key={i} />
                  ) : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (k === "⌫") {
                          setPinAttempt((p) => p.slice(0, -1));
                        } else {
                          const next = (pinAttempt + k).slice(0, Math.max(4, data.settings.appPin.length));
                          setPinAttempt(next);
                          if (next === data.settings.appPin) {
                            setIsLocked(false);
                            setPinAttempt("");
                          } else if (next.length >= data.settings.appPin.length) {
                            showToast(isAr ? "رمز PIN غير صحيح" : "Incorrect PIN");
                            setTimeout(() => setPinAttempt(""), 250);
                          }
                        }
                      }}
                      className="h-12 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-white font-semibold text-lg active:scale-90 transition"
                    >
                      {k}
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const blockInfo = isAccountBlocked(profile?.account_status, profile?.suspended_until);
  if (!loading && blockInfo.blocked) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#090D16] text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-[#131A29] border border-rose-500/30 rounded-[28px] p-6 text-center space-y-4">
          <Ban className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-display font-extrabold">{blockInfo.effectiveStatus === "banned" ? (isAr ? "تم حظر حسابك نهائياً" : "Account Permanently Banned") : (isAr ? "حسابك موقوف مؤقتاً" : "Account Temporarily Suspended")}</h1>
          {profile?.ban_reason && <p className="text-xs text-rose-300 bg-rose-500/10 p-3 rounded-2xl">{profile.ban_reason}</p>}
          <button onClick={signOut} className="w-full py-3 rounded-2xl bg-white/10 text-white text-xs font-bold">{isAr ? "تسجيل الخروج" : "Sign Out"}</button>
        </div>
      </div>
    );
  }

  if (!loading && globalSettings?.force_update_enabled && profile?.role !== "admin") {
    return (
      <div dir="rtl" className="min-h-screen bg-[#090D16] text-white flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-[#131A29] border border-blue-500/30 rounded-[28px] p-6 text-center space-y-4">
          <Rocket className="w-10 h-10 text-blue-400 mx-auto" />
          <h1 className="text-lg font-display font-extrabold">{isAr ? "يتوفر تحديث جديد لتطبيق ميزان AI" : "New Update Available"}</h1>
          <p className="text-xs text-slate-400">{isAr ? "يرجى تحديث التطبيق من Google Play للاستمرار." : "Please update Mizan AI from Google Play to continue."}</p>
          {globalSettings.force_update_url && <a href={globalSettings.force_update_url} target="_blank" rel="noreferrer" className="block w-full py-3 rounded-2xl bg-blue-600 text-white text-xs font-extrabold">{isAr ? "تحديث الآن" : "Update Now"}</a>}
        </div>
      </div>
    );
  }

  // Clean Native Skeleton Loader
  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#090D16] p-5 safe-top space-y-5 max-w-lg mx-auto animate-pulse">
        <div className="flex justify-between items-center"><div className="h-10 w-40 rounded-full bg-white/10" /><div className="h-10 w-10 rounded-full bg-white/10" /></div>
        <div className="h-44 rounded-[28px] bg-white/10" />
        <div className="grid grid-cols-4 gap-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-16 rounded-2xl bg-white/10" />)}</div>
        <div className="h-32 rounded-[24px] bg-white/10" />
      </div>
    );
  }

  const isSubView = !["home", "transactions", "copilot", "hub"].includes(view);
  const subViewTitle: Record<string, [string, string]> = {
    wallets: ["المحافظ والتحويل", "Wallets"],
    debts: ["الديون وتقسيم الفواتير", "Debts & Split"],
    obligations: ["الأقساط والاشتراكات", "Bills & Plans"],
    savings: ["المدخرات والذهب والزكاة", "Savings & Zakat"],
    tools: ["الجمعيات والتحديات والسفر", "Gam'eya & Trips"],
    simulator: ["محاكي القرارات", "Simulator"],
    plus: ["ميزان بلس (Plus)", "Mizan Plus"],
    profile: ["الإعدادات والحساب", "Settings"],
    legal: ["الخصوصية والشروط", "Privacy & Terms"],
    about: ["عن التطبيق والتحديثات", "App Version & Updates"],
  };

  const firstName = (profile?.full_name || (isAr ? "صديقي" : "Friend")).split(" ")[0];

  return (
    <div
      className={`min-h-screen ${bgApp} transition-colors duration-200 pb-28`}
      onTouchStart={(e) => {
        setSwipeStartX(e.touches[0].clientX);
        setSwipeStartY(e.touches[0].clientY);
        if (window.scrollY <= 0 && !showAddSheet && !showOnboarding && !showWrapped) {
          setPullStartY(e.touches[0].clientY);
        } else {
          setPullStartY(null);
        }
      }}
      onTouchMove={(e) => {
        if (pullStartY === null) return;
        const dy = e.touches[0].clientY - pullStartY;
        if (dy > 0 && window.scrollY <= 0) {
          // Damped pull visual only; never calls preventDefault so scroll never breaks!
          setPullDist(Math.min(72, Math.round(dy * 0.42)));
        } else {
          setPullDist(0);
        }
      }}
      onTouchEnd={async (e) => {
        // Horizontal Swipe between main tabs (strictly horizontal, never interferes with vertical scroll)
        if (swipeStartX !== null && swipeStartY !== null && MAIN_TABS.includes(view) && !showAddSheet && !showOnboarding && !showWrapped) {
          const dx = e.changedTouches[0].clientX - swipeStartX;
          const dy = Math.abs(e.changedTouches[0].clientY - swipeStartY);
          if (Math.abs(dx) > 72 && dy < 45) {
            const idx = MAIN_TABS.indexOf(view);
            // In RTL, swipe right goes to next tab; swipe left goes to prev tab
            const step = isAr ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
            const nextIdx = idx + step;
            if (nextIdx >= 0 && nextIdx < MAIN_TABS.length) {
              navigateTo(MAIN_TABS[nextIdx], step > 0 ? "next" : "prev");
            }
          }
        }
        setSwipeStartX(null);
        setSwipeStartY(null);
        if (pullDist >= 48 && !isRefreshing) {
          setIsRefreshing(true);
          setPullDist(0);
          setPullStartY(null);
          await loadAppState(true);
          setIsRefreshing(false);
          showToast(isAr ? "تم التحديث بنجاح ✓" : "Updated ✓");
        } else {
          setPullDist(0);
          setPullStartY(null);
        }
      }}
    >
      {/* Motion Intro Splash on App Open */}
      {showIntro && (
        <MotionIntro
          userName={profile?.full_name}
          isAr={isAr}
          isDark={isDark}
          onDone={() => setShowIntro(false)}
        />
      )}

      {/* Smooth Pull-to-Refresh Indicator Pill (Doesn't shift or break scroll) */}
      {(pullDist > 12 || isRefreshing) && (
        <div
          style={{ transform: `translate(-50%, ${isRefreshing ? 14 : Math.min(20, pullDist / 2)}px)` }}
          className="fixed top-14 left-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#141417] text-white border border-white/10 shadow-xl flex items-center gap-2 text-[11px] font-medium transition-transform"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${isRefreshing ? "animate-spin" : ""}`} />
          <span>{isRefreshing ? (isAr ? "جاري التحديث..." : "Updating...") : pullDist >= 48 ? (isAr ? "اتركه للتحديث" : "Release to refresh") : (isAr ? "اسحب للتحديث" : "Pull to refresh")}</span>
        </div>
      )}
      {/* Centered Native Mobile Frame (Looks native on phones & clean on desktop too) */}
      <div className="max-w-xl mx-auto min-h-screen flex flex-col">
        {/* Top Native App Bar (Redesigned Editorial Header) */}
        <header className={`sticky top-0 z-30 safe-top px-4 pb-3.5 backdrop-blur-xl border-b ${isDark ? "bg-[#0D1117]/90 border-white/[0.06]" : "bg-[#F7F8FA]/90 border-slate-200/70"}`}>
          {isSubView ? (
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => navigateTo("hub")}
                className={`h-10 px-3.5 rounded-2xl border flex items-center gap-1.5 text-xs font-bold active:scale-95 transition ${surface}`}
              >
                <BackIcon className="w-4 h-4" />
                <span>{isAr ? "رجوع" : "Back"}</span>
              </button>
              <h1 className="text-base font-display font-extrabold truncate">
                {isAr ? subViewTitle[view]?.[0] : subViewTitle[view]?.[1]}
              </h1>
              <button
                onClick={() => loadAppState(true)}
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center active:scale-90 transition ${surface}`}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              {/* Brand Avatar & Bold Greeting */}
              <button onClick={() => navigateTo("profile")} className="flex items-center gap-3 min-w-0 active:opacity-80 transition">
                <div className="w-11 h-11 rounded-2xl bg-[#14191F] border border-[#E5C07B]/35 text-[#E5C07B] font-display font-extrabold text-base flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
                  {profile?.avatar_url ? <img src={profile.avatar_url} alt={firstName} className="w-full h-full object-cover" /> : firstName.charAt(0).toUpperCase()}
                </div>
                <div className="text-start min-w-0">
                  <p className={`text-[11px] font-medium leading-none ${muted}`}>
                    {isAr ? "أهلاً بك في ميزان" : "Welcome to Mizan"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <h1 className="text-base font-display font-extrabold leading-none truncate">{firstName}</h1>
                    {isPlus && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#E5C07B]/20 text-[#D4AF37] text-[9px] font-extrabold tracking-wider">
                        PLUS
                      </span>
                    )}
                  </div>
                </div>
              </button>

              {/* Unified Compact Control Pill */}
              <div className={`flex items-center gap-1 p-1 rounded-2xl border ${surface}`}>
                {!isOnline && (
                  <span className="px-2 py-1 rounded-xl bg-amber-500/20 text-amber-500 flex items-center">
                    <WifiOff className="w-3.5 h-3.5" />
                  </span>
                )}
                <button
                  onClick={() => persistData({ ...data, settings: { ...data.settings, lang: isAr ? "en" : "ar" } })}
                  className={`h-8 px-2.5 rounded-xl text-[11px] font-display font-extrabold active:scale-90 transition ${isDark ? "hover:bg-white/10 text-slate-200" : "hover:bg-slate-100 text-slate-700"}`}
                >
                  {isAr ? "EN" : "ع"}
                </button>
                <button
                  onClick={() => persistData({ ...data, settings: { ...data.settings, privacyMode: !data.settings.privacyMode } })}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-90 transition ${data?.settings?.privacyMode ? "bg-emerald-500/15 text-emerald-500" : isDark ? "hover:bg-white/10 text-slate-300" : "hover:bg-slate-100 text-slate-600"}`}
                >
                  {data?.settings?.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => persistData({ ...data, settings: { ...data.settings, theme: isDark ? "light" : "dark" } })}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center active:scale-90 transition ${isDark ? "hover:bg-white/10 text-[#E5C07B]" : "hover:bg-slate-100 text-slate-700"}`}
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Main Scrollable Native Content */}
        <main key={view} className={`flex-1 px-4 pt-4 space-y-5 ${navDir === "next" ? "animate-slide-next" : navDir === "prev" ? "animate-slide-prev" : "animate-view"}`}>
          {globalSettings?.announcement_text && (
            <div className="px-4 py-2.5 rounded-2xl bg-amber-500 text-slate-950 text-xs font-extrabold text-center">
              {globalSettings.announcement_text}
            </div>
          )}

          {/* Admin Banner Notifications */}
          {view === "home" && bannerNotifs.map((n) => (
            <div key={n.id} className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 text-xs ${surface}`}>
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0"><Megaphone className="w-4 h-4" /></div>
                <div>
                  <p className="font-extrabold">{n.title}</p>
                  <p className={`mt-0.5 ${muted}`}>{n.message} {n.promo_code && <strong className="text-amber-500 font-mono">{n.promo_code}</strong>}</p>
                </div>
              </div>
              <button onClick={() => dismissNotif(n.id)} className={muted}><X className="w-4 h-4" /></button>
            </div>
          ))}

          {/* ==================== 1. HOME (BESPOKE EDITORIAL FINTECH DESIGN) ==================== */}
          {view === "home" && (
            <>
              {/* Hero Safe-to-Spend Card with Ambient Royal Blue Light Glow */}
              <div className="rounded-[30px] p-6 bg-[#111720] text-white relative overflow-hidden border border-white/[0.09] shadow-[0_18px_40px_rgba(17,23,32,0.22)]">
                {/* Ambient Royal Blue Light Glow */}
                <div
                  className="pointer-events-none absolute -top-20 -left-16 w-64 h-64 rounded-full blur-3xl opacity-60"
                  style={{ background: "radial-gradient(circle, rgba(59,130,246,0.68) 0%, rgba(37,99,235,0.22) 52%, transparent 78%)" }}
                />
                {/* Subtle Secondary Emerald/Gold Brand Accent */}
                <div
                  className="pointer-events-none absolute -bottom-24 -right-12 w-52 h-52 rounded-full blur-3xl opacity-35"
                  style={{ background: "radial-gradient(circle, rgba(16,185,129,0.5) 0%, transparent 72%)" }}
                />

                <div className="relative z-10 space-y-6">
                  {/* Top Row: Brand Mini Emblem + Monthly Summary Pill */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_10px_#60a5fa]" />
                      <span className="text-[11px] font-semibold text-slate-300 tracking-wide">
                        {isAr ? "المتاح للصرف بأمان" : "Safe to spend"}
                      </span>
                    </div>
                    <button
                      onClick={() => setShowWrapped(true)}
                      className="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-[11px] font-semibold text-[#E5C07B] flex items-center gap-1.5 active:scale-95 transition"
                    >
                      <span>{isAr ? "ملخص الشهر" : "Summary"}</span>
                      <ForwardIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Hero Balance Value */}
                  <div>
                    <h2 className="text-[36px] font-extrabold tracking-tight leading-none money-val text-white">
                      {fmt(metrics.safeToSpend)}
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-2">
                      {isAr ? "صافي رصيدك المتاح بعد خصم الأقساط والاشتراكات والادخار" : "Available after bills, installments & savings"}
                    </p>
                  </div>

                  {/* 3-Column Metrics Strip */}
                  <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/[0.09]">
                    <div>
                      <p className="text-[10px] text-slate-400">{isAr ? "إجمالي السيولة" : "Liquidity"}</p>
                      <p className="text-xs font-bold mt-1 text-white money-val">{fmt(metrics.totalLiquidity)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">{isAr ? "مصاريف الشهر" : "Spent"}</p>
                      <p className="text-xs font-bold mt-1 text-rose-400 money-val">{fmt(metrics.totalExpenses)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">{isAr ? "التوازن المالي" : "Score"}</p>
                      <p className="text-xs font-bold mt-1 text-emerald-400">{metrics.healthScore} / 100</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions Strip (Clean Monochrome & Brand Accents) */}
              <div className="grid grid-cols-4 gap-2.5 text-center">
                {[
                  { label: isAr ? "إضافة" : "Add", icon: Plus, cls: "bg-[#14191F] text-white border-white/10 shadow-md", onClick: () => { setAddSheetTab("manual"); setShowAddSheet(true); } },
                  { label: isAr ? "مسح AI" : "AI Scan", icon: Sparkles, cls: isDark ? "bg-[#141A22] text-[#E5C07B] border-white/[0.08]" : "bg-white text-[#14191F] border-slate-200/80 shadow-xs", onClick: () => { setAddSheetTab("ai"); setShowAddSheet(true); } },
                  { label: isAr ? "المحافظ" : "Wallets", icon: Wallet, cls: isDark ? "bg-[#141A22] text-emerald-400 border-white/[0.08]" : "bg-white text-emerald-600 border-slate-200/80 shadow-xs", onClick: () => navigateTo("wallets") },
                  { label: isAr ? "المحاكي" : "Simulate", icon: Sliders, cls: isDark ? "bg-[#141A22] text-blue-400 border-white/[0.08]" : "bg-white text-blue-600 border-slate-200/80 shadow-xs", onClick: () => navigateTo("simulator") },
                ].map((act, idx) => {
                  const Icon = act.icon;
                  return (
                    <button key={idx} onClick={act.onClick} className="flex flex-col items-center gap-2 active:scale-90 transition">
                      <div className={`w-14 h-14 rounded-[20px] border flex items-center justify-center ${act.cls}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold">{act.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live Market Pulse (Gold 21/24 & FX — Editorial Minimal Cards) */}
              {globalSettings?.live_rates_enabled !== false && (
                <div className={`rounded-[24px] border p-4 space-y-3 ${surface}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="text-xs font-extrabold">{isAr ? "أسعار الذهب والعملات اليوم" : "Live Market Pulse"}</h3>
                    </div>
                    <button onClick={() => navigateTo("savings")} className="text-[11px] font-bold text-emerald-600">{isAr ? "أصولي" : "Assets"}</button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: isAr ? "ذهب عيار 21" : "Gold 21K", val: `${data.settings.gold21Rate}`, unit: "EGP", accent: "text-[#D4AF37]" },
                      { label: isAr ? "ذهب عيار 24" : "Gold 24K", val: `${data.settings.gold24Rate}`, unit: "EGP", accent: "text-[#D4AF37]" },
                      { label: isAr ? "الدولار USD" : "USD", val: `${data.settings.usdRate}`, unit: "EGP", accent: "text-emerald-500" },
                      { label: isAr ? "اليورو EUR" : "EUR", val: `${data.settings.eurRate}`, unit: "EGP", accent: "text-blue-500" },
                    ].map((r, i) => (
                      <div key={i} className={`p-3 rounded-2xl border ${isDark ? "bg-white/[0.02] border-white/[0.06]" : "bg-[#F7F8FA] border-slate-200/60"}`}>
                        <p className={`text-[10px] font-semibold ${muted}`}>{r.label}</p>
                        <p className={`text-sm font-extrabold mt-0.5 money-val ${r.accent}`}>
                          {r.val} <span className={`text-[9px] font-semibold ${muted}`}>{r.unit}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Smart Personalized Financial Advice Card (Dynamic from Real User Data) */}
              {(() => {
                const topEntry = Object.entries(metrics.expByCat || {}).sort((a: any, b: any) => b[1] - a[1])[0];
                let tipTitle = isAr ? "نصيحة ميزان لك اليوم" : "Mizan Smart Tip";
                let tipText = isAr
                  ? "ابدأ بتسجيل مصاريفك اليومية بانتظام حتى يتمكن ميزان من تحليل عاداتك واقتراح خطة توفير مخصصة لك."
                  : "Start logging your daily expenses so Mizan can analyze your habits and build a custom savings plan.";
                if (metrics.safeToSpend < 0) {
                  tipText = isAr
                    ? `تنبيه: المتاح للصرف بأمان بالسالب (${fmt(metrics.safeToSpend)}). حاول تقليل المصاريف غير الأساسية مؤقتاً حتى موعد الدخل القادم.`
                    : `Alert: Your Safe-to-Spend is negative (${fmt(metrics.safeToSpend)}). Pause non-essential spending until your next income.`;
                } else if (topEntry && metrics.totalExpenses > 0) {
                  const pct = Math.round((Number(topEntry[1]) / metrics.totalExpenses) * 100);
                  tipText = isAr
                    ? `أكبر بند صرف عندك حالياً هو «${catInfo(topEntry[0]).label}» بنسبة ${pct}% (${fmt(Number(topEntry[1]))}). خفضه بنسبة 15% فقط سيوفر لك ${fmt(Math.round(Number(topEntry[1]) * 0.15))} شهرياً.`
                    : `Your top category is "${catInfo(topEntry[0]).label}" at ${pct}% (${fmt(Number(topEntry[1]))}). Trimming it by 15% saves ${fmt(Math.round(Number(topEntry[1]) * 0.15))}/mo.`;
                } else if (metrics.savingsRate >= 25) {
                  tipText = isAr
                    ? `أداء ممتاز! نسبة ادخارك الحالية ${metrics.savingsRate}%. فكّر في توجيه جزء من الفائض لأصل يحفظ القيمة مثل الذهب في قسم الأصول.`
                    : `Great job! Your savings rate is ${metrics.savingsRate}%. Consider allocating part of it into Gold or FX assets.`;
                }
                return (
                  <div className={`rounded-[24px] border p-4 flex items-start gap-3 ${surface}`}>
                    <div className="w-10 h-10 rounded-2xl bg-[#E5C07B]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
                      <Lightbulb className="w-5 h-5" />
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-display font-extrabold">{tipTitle}</h3>
                      <p className={`text-[11px] leading-relaxed ${muted}`}>{tipText}</p>
                    </div>
                  </div>
                );
              })()}

              {/* Weekly Emerald Bar Chart (الأسبوع في أرقام — Brand Guidelines & 2.pdf) */}
              {(() => {
                const days = Array.from({ length: 7 }).map((_, idx) => {
                  const d = new Date();
                  d.setDate(d.getDate() - (6 - idx));
                  const key = d.toISOString().slice(0, 10);
                  const sum = (data.transactions || [])
                    .filter((t: any) => t.type === "expense" && t.date === key)
                    .reduce((s: number, t: any) => s + (Number(t.amount) || 0), 0);
                  const letter = ["S", "M", "T", "W", "T", "F", "S"][d.getDay()];
                  return { letter, sum };
                });
                const weekTotal = days.reduce((s, d) => s + d.sum, 0);
                const maxVal = Math.max(1, ...days.map((d) => d.sum));
                return (
                  <div className={`rounded-[24px] border p-4 space-y-3 ${surface}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold">{isAr ? "الأسبوع في أرقام" : "This Week"}</h3>
                      <span className="text-xs font-semibold money-val">{fmt(weekTotal)}</span>
                    </div>
                    <div className="h-24 flex items-end justify-between gap-2 pt-2" dir="ltr">
                      {days.map((d, i) => {
                        const pct = d.sum > 0 ? Math.max(16, Math.round((d.sum / maxVal) * 100)) : 12;
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <div
                              className={`w-full rounded-t-lg transition-all ${d.sum > 0 ? "bg-[#10B981]" : isDark ? "bg-white/10" : "bg-slate-200"}`}
                              style={{ height: `${pct}%` }}
                            />
                            <span className={`text-[10px] font-medium ${muted}`}>{d.letter}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Visual SVG Donut Chart for User Expenses */}
              {Object.keys(metrics.expByCat || {}).length > 0 && (() => {
                const entries = Object.entries(metrics.expByCat).sort((a: any, b: any) => b[1] - a[1]).slice(0, 5);
                const total = Math.max(1, metrics.totalExpenses);
                const hexColors = ["#10B981", "#2563EB", "#E5C07B", "#F43F5E", "#8B5CF6"];
                let acc = 0;
                const radius = 38;
                const circ = 2 * Math.PI * radius;
                return (
                  <div className={`rounded-[24px] border p-4 space-y-4 ${surface}`}>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-display font-extrabold">{isAr ? "الرسم البياني لمصاريفك" : "Expense Analytics"}</h3>
                      <span className={`text-[11px] font-bold money-val ${muted}`}>{fmt(metrics.totalExpenses)}</span>
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                        <svg width="112" height="112" viewBox="0 0 100 100" className="-rotate-90">
                          <circle cx="50" cy="50" r={radius} fill="none" stroke={isDark ? "#1F2937" : "#F1F5F9"} strokeWidth="12" />
                          {entries.map(([cat, val]: any, i) => {
                            const frac = Number(val) / total;
                            const dashLen = frac * circ;
                            const offset = -acc * circ;
                            acc += frac;
                            return (
                              <circle
                                key={cat}
                                cx="50"
                                cy="50"
                                r={radius}
                                fill="none"
                                stroke={hexColors[i % hexColors.length]}
                                strokeWidth="12"
                                strokeDasharray={`${dashLen} ${circ}`}
                                strokeDashoffset={offset}
                                strokeLinecap="butt"
                              />
                            );
                          })}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] font-bold text-slate-400">{entries.length}</span>
                          <span className="text-[9px] text-slate-400">{isAr ? "فئات" : "cats"}</span>
                        </div>
                      </div>
                      <div className="flex-1 space-y-2 min-w-0">
                        {entries.map(([cat, val]: any, i) => {
                          const pct = Math.round((Number(val) / total) * 100);
                          return (
                            <div key={cat} className="flex items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: hexColors[i % hexColors.length] }} />
                                <span className="font-semibold truncate">{catInfo(cat).label}</span>
                              </div>
                              <span className="font-bold shrink-0 money-val">{pct}%</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Visual Spending Pulse (Segmented Progress Bar) */}
              {Object.keys(metrics.expByCat || {}).length > 0 && (
                <div className={`rounded-[24px] border p-4 space-y-3 ${surface}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold">{isAr ? "توزيع مصاريفك" : "Spending Breakdown"}</h3>
                    <span className={`text-[11px] font-bold money-val ${muted}`}>{fmt(metrics.totalExpenses)}</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5 bg-slate-500/15">
                    {Object.entries(metrics.expByCat)
                      .sort((a: any, b: any) => b[1] - a[1])
                      .slice(0, 4)
                      .map(([cat, val]: any, i) => {
                        const pct = Math.max(6, Math.round((val / Math.max(1, metrics.totalExpenses)) * 100));
                        const barColors = ["bg-emerald-500", "bg-blue-500", "bg-[#D4AF37]", "bg-rose-500"];
                        return <div key={cat} className={`h-full ${barColors[i % barColors.length]}`} style={{ width: `${pct}%` }} />;
                      })}
                  </div>
                  <div className="flex flex-wrap gap-3 pt-1">
                    {Object.entries(metrics.expByCat)
                      .sort((a: any, b: any) => b[1] - a[1])
                      .slice(0, 4)
                      .map(([cat, val]: any, i) => {
                        const dots = ["bg-emerald-500", "bg-blue-500", "bg-[#D4AF37]", "bg-rose-500"];
                        return (
                          <div key={cat} className="flex items-center gap-1.5 text-[11px]">
                            <span className={`w-2 h-2 rounded-full ${dots[i % dots.length]}`} />
                            <span className={muted}>{catInfo(cat).label}:</span>
                            <strong className="money-val">{fmt(val)}</strong>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* 1-Tap Quick Expense Presets (Crisp Vector Icons) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-extrabold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{isAr ? "تسجيل سريع بضغطة" : "1-Tap Quick Log"}</span>
                  </h3>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {(data.quickPresets || []).map((qp: any) => {
                    const ci = catInfo(qp.category);
                    return (
                      <button key={qp.id} onClick={() => logQuickPreset(qp)} className={`px-3.5 py-2.5 rounded-2xl border shrink-0 flex items-center gap-2 text-xs font-bold active:scale-95 transition ${surface}`}>
                        <ci.Icon className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{isAr ? qp.label : (qp.label === "قهوة" ? "Coffee" : qp.label === "مواصلات" ? "Transport" : qp.label === "غدا" ? "Lunch" : qp.label)}</span>
                        <span className="text-rose-500 font-extrabold money-val">{fmt(qp.amount)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Activity Card */}
              <div className={`rounded-[24px] border p-4 space-y-3 ${surface}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">{isAr ? "أحدث المعاملات" : "Recent Activity"}</h3>
                  <button onClick={() => navigateTo("transactions")} className="text-xs font-bold text-emerald-600">{isAr ? "عرض الكل" : "See All"}</button>
                </div>
                {data.transactions.length === 0 ? (
                  <div className="py-7 text-center space-y-2">
                    <p className={`text-xs ${muted}`}>{isAr ? "لا توجد معاملات بعد. اضغط على زر (+) المضيء بالأسفل للبدء." : "No transactions yet. Tap (+) below."}</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-500/10">
                    {data.transactions.slice(0, 5).map((t: any) => {
                      const ci = catInfo(t.category);
                      return (
                        <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${ci.color}`}>
                              <ci.Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold truncate">{t.notes || ci.label}</p>
                              <p className={`text-[11px] ${muted}`}>{ci.label} • {t.date}</p>
                            </div>
                          </div>
                          <span className={`text-xs font-extrabold shrink-0 money-val ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                            {t.type === "income" ? "+" : "-"}{fmt(t.amount, t.currency)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Free User Upgrade Card (Brand Charcoal + Gold Accent) */}
              {!isPlus && (
                <button onClick={() => navigateTo("plus")} className="w-full p-4 rounded-[24px] bg-[#14191F] border border-[#E5C07B]/35 text-white flex items-center justify-between active:scale-[0.98] transition shadow-lg">
                  <div className="flex items-center gap-3 text-start">
                    <div className="w-10 h-10 rounded-2xl bg-[#E5C07B]/15 text-[#E5C07B] flex items-center justify-center"><Crown className="w-5 h-5" /></div>
                    <div>
                      <p className="text-xs font-extrabold text-[#E5C07B]">{isAr ? "ميزان بلس — تجربة كاملة بدون إعلانات" : "Mizan Plus — Full Ad-Free Power"}</p>
                      <p className="text-[11px] text-slate-400">{isAr ? "ذكاء اصطناعي + مسح فواتير + تقارير PDF + الزكاة" : "AI Advisor + Receipt OCR + Pro PDF"}</p>
                    </div>
                  </div>
                  <ForwardIcon className="w-5 h-5 text-[#E5C07B]" />
                </button>
              )}
            </>
          )}

          {/* ==================== 2. TRANSACTIONS SCREEN ==================== */}
          {view === "transactions" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder={isAr ? "بحث في المعاملات..." : "Search..."} className={`flex-1 px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value)} className={`px-3 py-3 rounded-2xl border text-xs font-bold ${inputCls}`}>
                  <option value="all">{isAr ? "الكل" : "All"}</option>
                  <option value="expense">{isAr ? "مصروف" : "Expense"}</option>
                  <option value="income">{isAr ? "دخل" : "Income"}</option>
                </select>
              </div>

              <div className={`rounded-[24px] border p-4 divide-y divide-slate-500/10 ${surface}`}>
                {data.transactions.length === 0 ? (
                  <p className={`py-8 text-center text-xs ${muted}`}>{isAr ? "لا توجد معاملات مسجلة." : "No transactions."}</p>
                ) : (
                  data.transactions
                    .filter((t: any) => (txTypeFilter === "all" || t.type === txTypeFilter) && (!txSearch || `${t.notes} ${t.category}`.toLowerCase().includes(txSearch.toLowerCase())))
                    .map((t: any) => {
                      const ci = catInfo(t.category);
                      return (
                        <div key={t.id} className="py-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${ci.color}`}><ci.Icon className="w-4 h-4" /></div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold truncate">{t.notes || ci.label}</p>
                              <p className={`text-[11px] ${muted}`}>{ci.label} • {t.date}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-xs font-extrabold money-val ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                              {t.type === "income" ? "+" : "-"}{fmt(t.amount, t.currency)}
                            </span>
                            <button
                              onClick={() => {
                                const prev = data;
                                persistData({ ...data, transactions: data.transactions.filter((x: any) => x.id !== t.id) });
                                showToast(isAr ? "تم حذف المعاملة" : "Deleted", prev);
                              }}
                              className="p-1.5 text-slate-400 active:text-rose-500"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>

              {/* Recurring */}
              <div className={`rounded-[24px] border p-4 space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5"><RefreshCw className="w-4 h-4 text-blue-500" /> {isAr ? "المعاملات المتكررة (المرتب / الإيجار)" : "Recurring Transactions"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!Number(recForm.amount)) return; persistData({ ...data, recurring: [...(data.recurring || []), { id: `r_${Date.now()}`, ...recForm, amount: Number(recForm.amount), lastRunMonth: "" }] }); setRecForm({ ...recForm, amount: "", notes: "" }); showToast(isAr ? "تمت الجدولة" : "Scheduled"); }} className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <select value={recForm.type} onChange={(e) => setRecForm({ ...recForm, type: e.target.value })} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}><option value="income">{isAr ? "دخل شهري" : "Income"}</option><option value="expense">{isAr ? "مصروف شهري" : "Expense"}</option></select>
                    <input type="number" value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  </div>
                  <div className="flex gap-2">
                    <input value={recForm.notes} onChange={(e) => setRecForm({ ...recForm, notes: e.target.value })} placeholder={isAr ? "الوصف (مرتب / إيجار)" : "Label"} className={`flex-1 px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                    <button className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "حفظ" : "Save"}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* ==================== 3. AI ADVISOR SCREEN ==================== */}
          {view === "copilot" && (
            <div className={`rounded-[24px] border p-4 space-y-4 ${surface}`}>
              {!isPlus ? (
                <div className="py-10 text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-amber-500/15 text-amber-500 mx-auto flex items-center justify-center"><Lock className="w-7 h-7" /></div>
                  <h3 className="text-base font-extrabold">{isAr ? "المستشار الذكي حصري لباقة Plus" : "AI Advisor is Plus Only"}</h3>
                  <p className={`text-xs ${muted}`}>{isAr ? "اشترك في Plus للدردشة مع مستشارك المالي وتحليل مصاريفك." : "Upgrade to chat with your AI financial advisor."}</p>
                  <button onClick={() => navigateTo("plus")} className="px-6 py-3 rounded-2xl bg-amber-500 text-slate-950 text-xs font-extrabold">{isAr ? "عرض باقات Plus" : "View Plus Plans"}</button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-500/10">
                    <div className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center"><Bot className="w-5 h-5" /></div>
                    <div>
                      <h3 className="text-sm font-extrabold">{isAr ? "المستشار الذكي ميزان AI" : "Mizan AI Advisor"}</h3>
                      <p className={`text-[10px] ${muted}`}>{isAr ? "متصل ببياناتك المالية لحظياً" : "Live connected"}</p>
                    </div>
                  </div>
                  <div className="space-y-2.5 min-h-[260px] max-h-[50vh] overflow-y-auto">
                    {chatHistory.length === 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {[
                          isAr ? "كيف أوفر أكتر الشهر ده؟" : "How can I save more?",
                          isAr ? "رتب لي خطة لسداد ديوني" : "Debt payoff plan",
                          isAr ? "هل وضعي المالي آمن؟" : "Is my budget safe?",
                        ].map((q) => (
                          <button key={q} onClick={() => setChatInput(q)} className={`px-3 py-2 rounded-xl border text-xs font-bold ${surface}`}>{q}</button>
                        ))}
                      </div>
                    )}
                    {chatHistory.map((m, i) => (
                      <div key={i} className={`p-3.5 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${m.role === "user" ? "bg-blue-600 text-white ms-8" : isDark ? "bg-white/5 me-6" : "bg-slate-100 me-6"}`}>
                        {m.text}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={async (e) => { e.preventDefault(); if (!chatInput.trim()) return; const msg = chatInput.trim(); setChatHistory((p) => [...p, { role: "user", text: msg }]); setChatInput(""); setChatBusy(true); try { const res = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: msg, context: { currency: cur, ...metrics }, lang }) }); const json = await res.json(); setChatHistory((p) => [...p, { role: "ai", text: json?.reply || json?.error || "Error" }]); } finally { setChatBusy(false); } }} className="flex gap-2">
                    <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder={isAr ? "اسأل مستشارك المالي..." : "Ask anything..."} className={`flex-1 px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                    <button disabled={chatBusy} className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 active:scale-90 transition">
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* ==================== 4. MORE / HUB (MODERN BENTO GRID DESIGN) ==================== */}
          {view === "hub" && (
            <div className="space-y-5">
              {/* 2-Column Editorial Bento Cards */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "wallets", title: isAr ? "المحافظ والتحويل" : "Wallets", sub: fmt(metrics.totalLiquidity), icon: Wallet, tint: "from-blue-600/15 to-blue-600/5 text-blue-500 border-blue-500/20" },
                  { id: "debts", title: isAr ? "الديون والفواتير" : "Debts & Split", sub: isAr ? `عليا ${fmt(metrics.debtsOwe)}` : fmt(metrics.debtsOwe), icon: Users, tint: "from-rose-600/15 to-rose-600/5 text-rose-500 border-rose-500/20" },
                  { id: "obligations", title: isAr ? "الأقساط والاشتراكات" : "Bills & Subs", sub: isAr ? "اشتراكات سريعة" : "Quick Subs", icon: CalendarClock, tint: "from-amber-500/15 to-amber-500/5 text-amber-500 border-amber-500/20" },
                  { id: "savings", title: isAr ? "الأصول والزكاة" : "Gold & Zakat", sub: fmt(metrics.goalsSaved + metrics.assetsVal), icon: PiggyBank, tint: "from-emerald-500/15 to-emerald-500/5 text-emerald-500 border-emerald-500/20" },
                  { id: "tools", title: isAr ? "الجمعيات والسفر" : "Gam'eya & Trips", sub: isAr ? "تحديات التوفير" : "Challenges", icon: Trophy, tint: "from-purple-500/15 to-purple-500/5 text-purple-500 border-purple-500/20" },
                  { id: "simulator", title: isAr ? "محاكي القرارات" : "Simulator", sub: isAr ? "ساعات الشغل" : "Work-Hours", icon: Sliders, tint: "from-indigo-500/15 to-indigo-500/5 text-indigo-500 border-indigo-500/20" },
                ].filter((c) => {
                  if (c.id === "wallets") return isFeatureOn("wallets");
                  if (c.id === "debts") return isFeatureOn("debts_split");
                  if (c.id === "obligations") return isFeatureOn("obligations");
                  if (c.id === "savings") return isFeatureOn("savings_zakat");
                  if (c.id === "tools") return isFeatureOn("tools_gameya");
                  if (c.id === "simulator") return isFeatureOn("simulator");
                  return true;
                }).map((card) => {
                  const Icon = card.icon;
                  return (
                    <button key={card.id} onClick={() => navigateTo(card.id as ViewId)} className={`p-4 rounded-[24px] border bg-gradient-to-br text-start space-y-3 active:scale-[0.97] transition ${card.tint} ${isDark ? "bg-[#131A29]" : "bg-white"}`}>
                      <div className="w-10 h-10 rounded-2xl bg-current/10 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className={`text-sm font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>{card.title}</p>
                        <p className={`text-[11px] font-semibold mt-0.5 truncate money-val ${muted}`}>{card.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {!isPlus && (
                <button onClick={() => navigateTo("plus")} className="w-full p-4 rounded-[24px] bg-gradient-to-l from-amber-500 to-orange-500 text-slate-950 flex items-center justify-between active:scale-[0.98] transition shadow-lg">
                  <div className="flex items-center gap-3 text-start">
                    <div className="w-11 h-11 rounded-2xl bg-black/15 flex items-center justify-center"><Crown className="w-5 h-5" /></div>
                    <div>
                      <p className="text-sm font-extrabold">{isAr ? "الترقية إلى ميزان بلس (Plus)" : "Upgrade to Mizan Plus"}</p>
                      <p className="text-[11px] opacity-80">{isAr ? "تفعيل فوري عبر Google Play بدون إعلانات" : "Instant activation via Google Play"}</p>
                    </div>
                  </div>
                  <ForwardIcon className="w-5 h-5" />
                </button>
              )}

              {/* Grouped App & Legal Utility Rows */}
              <div className={`rounded-[24px] border overflow-hidden divide-y divide-slate-500/10 ${surface}`}>
                {[
                  { id: "profile", title: isAr ? "إعدادات الحساب والأمان" : "Account & Security", sub: profile?.user_code || "", icon: UserCog },
                  { id: "legal", title: isAr ? "سياسة الخصوصية والشروط" : "Privacy Policy & Terms", sub: isAr ? "حماية بياناتك وحقوقك" : "Your data & rights", icon: FileCheck2 },
                  { id: "about", title: isAr ? "إصدار التطبيق والتحديثات" : "App Version & Updates", sub: `v${APP_VERSION}`, icon: Info },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <button key={row.id} onClick={() => navigateTo(row.id as ViewId)} className="w-full p-4 flex items-center justify-between active:bg-slate-500/10 transition">
                      <div className="flex items-center gap-3 text-start">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? "bg-white/5 text-slate-300" : "bg-slate-100 text-slate-700"}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-extrabold">{row.title}</p>
                          <p className={`text-[11px] ${muted}`}>{row.sub}</p>
                        </div>
                      </div>
                      <ForwardIcon className={`w-4 h-4 ${muted}`} />
                    </button>
                  );
                })}
              </div>

              {profile?.role === "admin" && (
                <Link href="/admin" className="w-full p-4 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isAr ? "فتح لوحة الإدارة (Admin)" : "Open Admin Panel"}</span>
                </Link>
              )}
            </div>
          )}

          {/* ==================== SUB-VIEWS (ALL FEATURES PRESERVED) ==================== */}
          {view === "wallets" && (
            <div className="space-y-4">
              {data.wallets.map((w: any) => (
                <div key={w.id} className="rounded-[24px] p-5 text-white bg-gradient-to-br from-blue-600 to-indigo-800 shadow-lg flex justify-between items-center">
                  <div><p className="text-xs opacity-80">{w.currency}</p><h3 className="text-base font-extrabold mt-0.5">{w.name}</h3></div>
                  <div className="text-2xl font-extrabold money-val">{fmt(w.balance, w.currency)}</div>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const finalName =
                    walletQuickType === "bank"
                      ? selectedBank === "__other__"
                        ? walletForm.name.trim()
                        : selectedBank
                      : walletQuickType === "ewallet"
                      ? selectedEwallet === "__other__"
                        ? walletForm.name.trim()
                        : selectedEwallet
                      : walletForm.name.trim() || (isAr ? "محفظة كاش" : "Cash Wallet");
                  if (!finalName) return;
                  persistData({
                    ...data,
                    wallets: [
                      ...data.wallets,
                      {
                        id: `w_${Date.now()}`,
                        name: finalName,
                        type: walletQuickType,
                        balance: Number(walletForm.balance) || 0,
                        currency: walletForm.currency,
                      },
                    ],
                  });
                  setWalletForm({ name: "", balance: "0", currency: cur });
                  showToast(isAr ? `تمت إضافة "${finalName}" بنجاح ✓` : `Added "${finalName}" ✓`);
                }}
                className={`p-4 rounded-[24px] border space-y-3.5 ${surface}`}
              >
                <h3 className="text-xs font-display font-extrabold">{isAr ? "إضافة سريعة (حساب بنكي / محفظة إلكترونية / كاش)" : "Quick Add Wallet / Bank"}</h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "bank", label: isAr ? "حساب بنكي" : "Bank", icon: Landmark },
                    { id: "ewallet", label: isAr ? "محفظة إلكترونية" : "E-Wallet", icon: Smartphone },
                    { id: "cash", label: isAr ? "كاش / أخرى" : "Cash", icon: Wallet },
                  ].map((wt) => {
                    const WIcon = wt.icon;
                    const act = walletQuickType === wt.id;
                    return (
                      <button
                        key={wt.id}
                        type="button"
                        onClick={() => setWalletQuickType(wt.id as any)}
                        className={`py-2.5 px-2 rounded-2xl border text-[11px] font-bold flex flex-col items-center gap-1 transition ${
                          act ? "bg-[#14191F] text-white border-[#14191F]" : isDark ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        <WIcon className="w-4 h-4" />
                        <span>{wt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {walletQuickType === "bank" && (
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold ${inputCls}`}
                  >
                    {POPULAR_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                    <option value="__other__">{isAr ? "بنك آخر (اكتب اسمه بنفسك)..." : "Other Bank (Type Name)..."}</option>
                  </select>
                )}

                {walletQuickType === "ewallet" && (
                  <select
                    value={selectedEwallet}
                    onChange={(e) => setSelectedEwallet(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold ${inputCls}`}
                  >
                    {POPULAR_EWALLETS.map((ew) => <option key={ew} value={ew}>{ew}</option>)}
                    <option value="__other__">{isAr ? "محفظة أخرى (اكتب اسمها)..." : "Other E-Wallet..."}</option>
                  </select>
                )}

                {(walletQuickType === "cash" ||
                  (walletQuickType === "bank" && selectedBank === "__other__") ||
                  (walletQuickType === "ewallet" && selectedEwallet === "__other__")) && (
                  <input
                    value={walletForm.name}
                    onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })}
                    placeholder={isAr ? "اكتب اسم البنك أو المحفظة..." : "Enter bank or wallet name..."}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`}
                  />
                )}

                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={walletForm.balance} onChange={(e) => setWalletForm({ ...walletForm, balance: e.target.value })} placeholder={isAr ? "الرصيد الحالي" : "Balance"} className={`px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  <select value={walletForm.currency} onChange={(e) => setWalletForm({ ...walletForm, currency: e.target.value })} className={`px-3 py-2.5 rounded-xl border text-xs font-bold ${inputCls}`}>
                    <option value="EGP">EGP</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="USD">USD</option>
                  </select>
                </div>
                <button className="w-full py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold">{isAr ? "إضافة المحفظة" : "Add Wallet"}</button>
              </form>
              <form onSubmit={(e) => { e.preventDefault(); const amt = Number(transferForm.amount); if (!amt || transferForm.fromId === transferForm.toId) return; const wallets = data.wallets.map((w: any) => w.id === transferForm.fromId ? { ...w, balance: Number(w.balance) - amt } : w.id === transferForm.toId ? { ...w, balance: Number(w.balance) + amt } : w); persistData({ ...data, wallets }); setTransferForm({ ...transferForm, amount: "" }); showToast(isAr ? "تم التحويل" : "Transferred"); }} className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5"><Repeat className="w-4 h-4" /> {isAr ? "تحويل داخلي" : "Internal Transfer"}</h3>
                <div className="grid grid-cols-2 gap-2">
                  <select value={transferForm.fromId} onChange={(e) => setTransferForm({ ...transferForm, fromId: e.target.value })} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}>{data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
                  <select value={transferForm.toId} onChange={(e) => setTransferForm({ ...transferForm, toId: e.target.value })} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}>{data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
                </div>
                <input type="number" value={transferForm.amount} onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                <button className="w-full py-3 rounded-xl bg-slate-800 text-white text-xs font-extrabold">{isAr ? "تحويل" : "Transfer"}</button>
              </form>
            </div>
          )}

          {view === "debts" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-[22px] border ${surface}`}><p className="text-[11px] font-bold text-rose-500">{isAr ? "فلوس عليا" : "Owe"}</p><p className="text-lg font-extrabold mt-1 money-val">{fmt(metrics.debtsOwe)}</p></div>
                <div className={`p-4 rounded-[22px] border ${surface}`}><p className="text-[11px] font-bold text-emerald-500">{isAr ? "فلوس ليا" : "Owed"}</p><p className="text-lg font-extrabold mt-1 money-val">{fmt(metrics.debtsOwed)}</p></div>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); const total = Number(splitForm.total); const names = splitForm.friends.split(",").map((s) => s.trim()).filter(Boolean); if (!total || !names.length) return; const share = Math.round(total / (names.length + 1)); const newDebts = names.map((person, idx) => ({ id: `split_${Date.now()}_${idx}`, direction: "owed", person, totalAmount: share, paidAmount: 0, notes: `تقسيم: ${splitForm.title || "خروجة"}` })); persistData({ ...data, debts: [...newDebts, ...data.debts] }); setSplitForm({ title: "", total: "", friends: "" }); showToast(isAr ? `تم التقسيم (${fmt(share)} لكل فرد)` : "Split saved!"); }} className={`p-4 rounded-[24px] border space-y-2.5 ${surface}`}>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5"><Split className="w-4 h-4 text-emerald-500" /> {isAr ? "تقسيم فاتورة الخروجة (Split Bill)" : "Split Bill"}</h3>
                <input value={splitForm.title} onChange={(e) => setSplitForm({ ...splitForm, title: e.target.value })} placeholder={isAr ? "اسم المطعم / الخروجة" : "Event"} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={splitForm.total} onChange={(e) => setSplitForm({ ...splitForm, total: e.target.value })} placeholder={isAr ? "الإجمالي" : "Total"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  <input value={splitForm.friends} onChange={(e) => setSplitForm({ ...splitForm, friends: e.target.value })} placeholder={isAr ? "أحمد, كريم" : "Friends"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                </div>
                <button className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold">{isAr ? "قسّم وسجّل" : "Split"}</button>
              </form>
              <form onSubmit={(e) => { e.preventDefault(); if (!debtForm.person || !Number(debtForm.totalAmount)) return; persistData({ ...data, debts: [{ id: `d_${Date.now()}`, ...debtForm, totalAmount: Number(debtForm.totalAmount), paidAmount: 0 }, ...data.debts] }); setDebtForm({ ...debtForm, person: "", totalAmount: "", notes: "" }); }} className={`p-4 rounded-[24px] border space-y-2.5 ${surface}`}>
                <h3 className="text-xs font-extrabold">{isAr ? "تسجيل دين أو مستحق" : "Add Debt"}</h3>
                <select value={debtForm.direction} onChange={(e) => setDebtForm({ ...debtForm, direction: e.target.value })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}><option value="owe">{isAr ? "فلوس عليا" : "Owe"}</option><option value="owed">{isAr ? "فلوس ليا" : "Owed"}</option></select>
                <div className="grid grid-cols-2 gap-2">
                  <input value={debtForm.person} onChange={(e) => setDebtForm({ ...debtForm, person: e.target.value })} placeholder={isAr ? "اسم الشخص" : "Person"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={debtForm.totalAmount} onChange={(e) => setDebtForm({ ...debtForm, totalAmount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                </div>
                <button className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold">{isAr ? "حفظ" : "Save"}</button>
              </form>
              {data.debts.map((d: any) => (
                <div key={d.id} className={`p-4 rounded-2xl border flex justify-between items-center ${surface}`}>
                  <div><p className="text-xs font-extrabold">{d.person} ({d.direction === "owe" ? (isAr ? "عليا" : "Owe") : (isAr ? "ليا" : "Owed")})</p><p className={`text-[11px] ${muted}`}>{fmt(d.totalAmount)}</p></div>
                  <button onClick={() => persistData({ ...data, debts: data.debts.filter((x: any) => x.id !== d.id) })} className="text-rose-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {view === "obligations" && (
            <div className="space-y-4">
              <button onClick={async () => showToast(await requestAndScheduleReminders(data.installments, data.subscriptions, isAr))} className="w-full p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 text-xs font-extrabold flex items-center justify-center gap-2">
                <Bell className="w-4 h-4" /><span>{isAr ? "تفعيل إشعار التذكير قبل الميعاد بيومين" : "Enable 2-Day Reminders"}</span>
              </button>
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold">{isAr ? "الأقساط الشهرية" : "Installments"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!insForm.name || !Number(insForm.monthlyAmount)) return; persistData({ ...data, installments: [...data.installments, { id: `i_${Date.now()}`, name: insForm.name, monthlyAmount: Number(insForm.monthlyAmount), totalMonths: Number(insForm.totalMonths) || 12, paidMonths: 0, paidThisMonth: false }] }); setInsForm({ name: "", monthlyAmount: "", totalMonths: "12" }); }} className="flex gap-2">
                  <input value={insForm.name} onChange={(e) => setInsForm({ ...insForm, name: e.target.value })} placeholder={isAr ? "اسم القسط" : "Name"} className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={insForm.monthlyAmount} onChange={(e) => setInsForm({ ...insForm, monthlyAmount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amt"} className={`w-24 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">+</button>
                </form>
                {data.installments.map((i: any) => (<div key={i.id} className="flex justify-between text-xs pt-2 border-t border-slate-500/10"><span>{i.name}</span><strong className="money-val">{fmt(i.monthlyAmount)}</strong></div>))}
              </div>
              {/* Pro Exclusive: 1-Tap Popular Subscriptions (Adobe, ChatGPT, Google, Netflix...) */}
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-amber-500" /> {isAr ? "إضافة سريعة للاشتراكات الشهيرة" : "Quick Pro Subscriptions"}</h3>
                  {!isPlus && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-extrabold">PLUS</span>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PRO_SUB_PRESETS.map((pr) => {
                    const PIcon = pr.icon;
                    return (
                      <button
                        key={pr.name}
                        onClick={() => {
                          if (!isPlus) { navigateTo("plus"); showToast(isAr ? "القوالب السريعة للاشتراكات متاحة في باقة Plus" : "Plus feature"); return; }
                          persistData({ ...data, subscriptions: [...data.subscriptions, { id: `s_${Date.now()}`, name: pr.name, amount: pr.amount, cycle: pr.cycle }] });
                          showToast(isAr ? `تمت إضافة اشتراك ${(pr as any).nameAr || pr.name}` : `Added ${pr.name}`);
                        }}
                        className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-start active:scale-95 transition ${isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"}`}
                      >
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${pr.color}`}><PIcon className="w-4 h-4" /></div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold truncate">{isAr && (pr as any).nameAr ? (pr as any).nameAr : pr.name}</p>
                          <p className={`text-[10px] money-val ${muted}`}>{fmt(pr.amount)}/{isAr ? "شهر" : "mo"}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold">{isAr ? "الاشتراكات الدورية" : "Subscriptions"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!subForm.name || !Number(subForm.amount)) return; persistData({ ...data, subscriptions: [...data.subscriptions, { id: `s_${Date.now()}`, ...subForm, amount: Number(subForm.amount) }] }); setSubForm({ name: "", amount: "", cycle: "monthly" }); }} className="flex gap-2">
                  <input value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} placeholder={isAr ? "الخدمة" : "Service"} className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={subForm.amount} onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })} placeholder={isAr ? "السعر" : "Price"} className={`w-24 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold">+</button>
                </form>
                {data.subscriptions.map((s: any) => (<div key={s.id} className="flex justify-between text-xs pt-2 border-t border-slate-500/10"><span>{s.name}</span><strong className="money-val">{fmt(s.amount)}</strong></div>))}
              </div>
            </div>
          )}

          {view === "savings" && (
            <div className="space-y-4">
              <div className={`p-4 rounded-[24px] border space-y-2 ${surface}`}>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5"><Scale className="w-4 h-4 text-emerald-500" /> {isAr ? "حاسبة الزكاة الذكية (نصاب 85 جم ذهب 24)" : "Smart Zakat"}</h3>
                {isPlus ? (
                  <p className="text-xs">{isAr ? `النصاب: ${fmt(metrics.nisabValue)} • الزكاة المستحقة: ${metrics.zakatDue > 0 ? fmt(metrics.zakatDue) : "لم تبلغ النصاب"}` : `Nisab: ${fmt(metrics.nisabValue)}`}</p>
                ) : (
                  <button onClick={() => navigateTo("plus")} className="text-xs font-bold text-amber-500">{isAr ? "حصري لباقة Plus — اشترك الآن" : "Plus Only"}</button>
                )}
              </div>
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold">{isAr ? "أهداف الادخار" : "Goals"} ({fmt(metrics.goalsSaved)})</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!goalForm.name || !Number(goalForm.targetAmount)) return; persistData({ ...data, goals: [...data.goals, { id: `g_${Date.now()}`, name: goalForm.name, targetAmount: Number(goalForm.targetAmount), savedAmount: Number(goalForm.savedAmount) || 0 }] }); setGoalForm({ name: "", targetAmount: "", savedAmount: "0" }); }} className="flex gap-2">
                  <input value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} placeholder={isAr ? "الهدف" : "Goal"} className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={goalForm.targetAmount} onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })} placeholder={isAr ? "المستهدف" : "Target"} className={`w-24 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="px-3 py-2 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-bold">+</button>
                </form>
                {data.goals.map((g: any) => (<div key={g.id} className="flex justify-between text-xs pt-2 border-t border-slate-500/10"><span>{g.name}</span><strong className="money-val">{fmt(g.savedAmount)} / {fmt(g.targetAmount)}</strong></div>))}
              </div>
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold">{isAr ? "الأصول (الذهب والعملات)" : "Gold & FX"} ({fmt(metrics.assetsVal)})</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!assetForm.name || !Number(assetForm.quantity)) return; persistData({ ...data, assets: [...data.assets, { id: `a_${Date.now()}`, ...assetForm, quantity: Number(assetForm.quantity), purchasePricePerUnit: 0 }] }); setAssetForm({ type: "gold21", name: "", quantity: "", purchasePricePerUnit: "" }); }} className="grid grid-cols-4 gap-2">
                  <select value={assetForm.type} onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })} className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`}><option value="gold21">{isAr ? "ذهب 21" : "Gold 21K"}</option><option value="gold24">{isAr ? "ذهب 24" : "Gold 24K"}</option><option value="usd">USD</option></select>
                  <input value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} placeholder={isAr ? "الوصف" : "Name"} className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={assetForm.quantity} onChange={(e) => setAssetForm({ ...assetForm, quantity: e.target.value })} placeholder={isAr ? "الكمية" : "Qty"} className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">+</button>
                </form>
                {data.assets.map((a: any) => (<div key={a.id} className="flex justify-between text-xs pt-2 border-t border-slate-500/10"><span>{a.name} ({a.type})</span><strong>{a.quantity}</strong></div>))}
              </div>
            </div>
          )}

          {view === "tools" && (
            <div className="space-y-4">
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold">{isAr ? "متتبع الجمعيات (Gam'eya)" : "Gam'eya Tracker"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!gameyaForm.name || !Number(gameyaForm.monthlyShare)) return; persistData({ ...data, gameyas: [...(data.gameyas || []), { id: `gm_${Date.now()}`, name: gameyaForm.name, monthlyShare: Number(gameyaForm.monthlyShare), totalMembers: Number(gameyaForm.totalMembers) || 10, payoutMonth: Number(gameyaForm.payoutMonth) || 1 }] }); setGameyaForm({ name: "", monthlyShare: "", totalMembers: "10", payoutMonth: "5", paidMonths: "0" }); }} className="grid grid-cols-2 gap-2">
                  <input value={gameyaForm.name} onChange={(e) => setGameyaForm({ ...gameyaForm, name: e.target.value })} placeholder={isAr ? "اسم الجمعية" : "Name"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={gameyaForm.monthlyShare} onChange={(e) => setGameyaForm({ ...gameyaForm, monthlyShare: e.target.value })} placeholder={isAr ? "القسط الشهري" : "Monthly"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={gameyaForm.totalMembers} onChange={(e) => setGameyaForm({ ...gameyaForm, totalMembers: e.target.value })} placeholder={isAr ? "عدد الأفراد" : "Members"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="rounded-xl bg-blue-600 text-white text-xs font-extrabold">{isAr ? "إضافة" : "Add"}</button>
                </form>
                {(data.gameyas || []).map((gm: any) => (<div key={gm.id} className="flex justify-between text-xs pt-2 border-t border-slate-500/10"><span>{gm.name}</span><strong className="text-emerald-500 money-val">{fmt(gm.monthlyShare * gm.totalMembers)}</strong></div>))}
              </div>
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5"><Trophy className="w-4 h-4 text-amber-500" /> {isAr ? "تحديات التوفير" : "Saving Challenges"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!challengeForm.title) return; persistData({ ...data, challenges: [...(data.challenges || []), { id: `ch_${Date.now()}`, title: challengeForm.title, targetDays: 7, doneDays: 0 }] }); setChallengeForm({ title: "", targetDays: "7" }); }} className="flex gap-2">
                  <input value={challengeForm.title} onChange={(e) => setChallengeForm({ ...challengeForm, title: e.target.value })} placeholder={isAr ? "أسبوع بدون دليفري" : "Challenge"} className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">+</button>
                </form>
                {(data.challenges || []).map((ch: any) => (
                  <div key={ch.id} className="flex justify-between items-center text-xs pt-2 border-t border-slate-500/10">
                    <span>{ch.title} ({ch.doneDays}/{ch.targetDays})</span>
                    <button onClick={() => persistData({ ...data, challenges: data.challenges.map((x: any) => x.id === ch.id ? { ...x, doneDays: Math.min(x.targetDays, x.doneDays + 1) } : x) })} className="px-2.5 py-1 rounded-lg bg-[#10B981] text-[#0D1117] font-bold">{isAr ? "+1 يوم" : "+1 Day"}</button>
                  </div>
                ))}
              </div>
              <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                <h3 className="text-xs font-extrabold flex items-center gap-1.5"><Plane className="w-4 h-4 text-blue-500" /> {isAr ? "ميزانية السفر والمناسبات" : "Trip Budgets"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!tripForm.name || !Number(tripForm.budget)) return; persistData({ ...data, trips: [...(data.trips || []), { id: `tr_${Date.now()}`, name: tripForm.name, budget: Number(tripForm.budget), spent: 0 }] }); setTripForm({ name: "", budget: "", spent: "0" }); }} className="flex gap-2">
                  <input value={tripForm.name} onChange={(e) => setTripForm({ ...tripForm, name: e.target.value })} placeholder={isAr ? "رحلة / عيد" : "Trip"} className={`flex-1 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={tripForm.budget} onChange={(e) => setTripForm({ ...tripForm, budget: e.target.value })} placeholder={isAr ? "الميزانية" : "Budget"} className={`w-24 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">+</button>
                </form>
                {(data.trips || []).map((tr: any) => (<div key={tr.id} className="flex justify-between text-xs pt-2 border-t border-slate-500/10"><span>{tr.name}</span><strong>{fmt(tr.budget)}</strong></div>))}
              </div>
            </div>
          )}

          {view === "simulator" && (
            <div className={`p-5 rounded-[24px] border space-y-4 ${surface}`}>
              <h3 className="text-sm font-extrabold">{isAr ? "هل أقدر أشتري ده؟" : "Can I Afford This?"}</h3>
              <input value={sim.name} onChange={(e) => setSim({ ...sim, name: e.target.value })} placeholder={isAr ? "اسم المنتج" : "Item Name"} className={`w-full px-3.5 py-3 rounded-xl border text-sm ${inputCls}`} />
              <input type="number" value={sim.price} onChange={(e) => setSim({ ...sim, price: Number(e.target.value) })} className={`w-full px-3.5 py-3 rounded-xl border text-sm font-bold ${inputCls}`} />
              {simProjection.workHoursCost > 0 && (
                <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400 text-xs font-extrabold">{isAr ? `هيكلفك تقريباً ${simProjection.workHoursCost} ساعة شغل!` : `~${simProjection.workHoursCost} work hours!`}</div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setSim({ ...sim, mode: "cash" })} className={`py-2.5 rounded-xl text-xs font-extrabold ${sim.mode === "cash" ? "bg-blue-600 text-white" : "bg-slate-500/15"}`}>{isAr ? "كاش" : "Cash"}</button>
                <button onClick={() => setSim({ ...sim, mode: "installment" })} className={`py-2.5 rounded-xl text-xs font-extrabold ${sim.mode === "installment" ? "bg-blue-600 text-white" : "bg-slate-500/15"}`}>{isAr ? "تقسيط" : "Installment"}</button>
              </div>
              <div className={`p-3.5 rounded-2xl text-xs font-extrabold ${simProjection.verdict === "danger" ? "bg-rose-500/15 text-rose-500" : "bg-emerald-500/15 text-emerald-500"}`}>
                {simProjection.verdict === "danger" ? (isAr ? "غير منصوح به حالياً" : "Not Recommended") : (isAr ? "آمن للشراء" : "Safe to Buy")}
              </div>
            </div>
          )}

          {view === "plus" && !isPlus && (
            <div className="space-y-5">
              {/* Editorial Plus Hero Banner */}
              <div className="rounded-[28px] p-6 bg-[#14191F] text-white border border-[#E5C07B]/30 relative overflow-hidden space-y-4">
                <div className="pointer-events-none absolute -top-16 -left-16 w-52 h-52 rounded-full blur-3xl opacity-45" style={{ background: "radial-gradient(circle, rgba(229,192,123,0.55) 0%, transparent 72%)" }} />
                <div className="relative z-10 space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5C07B]/15 text-[#E5C07B] text-[11px] font-extrabold">
                    <Crown className="w-3.5 h-3.5" /> MIZAN PLUS
                  </span>
                  <h2 className="text-2xl font-display font-extrabold leading-snug">
                    {isAr ? "تحكم كامل بذكاء اصطناعي بلا حدود وبدون إعلانات" : "Unlimited AI Power, Zero Ads"}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {isAr ? "استثمر في وعيك المالي مع أدوات احترافية صُممت لتوفير وقتك وفلوسك." : "Pro financial tools designed to save your time and money."}
                  </p>
                </div>

                {/* Benefits Grid */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs">
                  {[
                    isAr ? "إخفاء جميع الإعلانات نهائياً" : "100% Ad-Free Experience",
                    isAr ? "المستشار الذكي (Gemini AI) غير محدود" : "Unlimited AI Financial Advisor",
                    isAr ? "مسح الفواتير بالكاميرا (OCR) والصوت المتعدد" : "Receipt OCR & Multi-Voice Logging",
                    isAr ? "تقارير PDF بنكية وحاسبة الزكاة الذكية" : "Executive PDF Reports & Smart Zakat",
                    isAr ? "قوالب الاشتراكات السريعة (Adobe, ChatGPT...)" : "1-Tap Pro Subscription Presets",
                    isAr ? "صورة شخصية مخصصة لحسابك" : "Custom Profile Photo",
                  ].map((feat) => (
                    <div key={feat} className="flex items-center gap-2 text-slate-200 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Clean Pricing Cards */}
              <div className="space-y-3">
                {[
                  {
                    cycle: "yearly",
                    title: isAr ? "الباقة السنوية" : "Yearly Plan",
                    sub: isAr ? "الأوفر — 365 يوم كامل" : "Best Value — 365 days",
                    price: globalSettings?.plus_yearly_price || 999,
                    highlight: true,
                    badge: isAr ? "الأكثر اختياراً" : "POPULAR",
                  },
                  {
                    cycle: "monthly",
                    title: isAr ? "الباقة الشهرية" : "Monthly Plan",
                    sub: isAr ? "اشتراك مرن لمدة 30 يوم" : "Flexible 30-day access",
                    price: globalSettings?.plus_monthly_price || 99,
                    highlight: false,
                  },
                  {
                    cycle: "lifetime",
                    title: isAr ? "باقة مدى الحياة" : "Lifetime Access",
                    sub: isAr ? "ادفع مرة واحدة بدون تجديد للأبد" : "One-time payment forever",
                    price: globalSettings?.plus_lifetime_price || 2499,
                    highlight: false,
                    badge: isAr ? "VIP" : "VIP",
                  },
                ].map((pl: any) => (
                  <button
                    key={pl.cycle}
                    disabled={upgradeBusy}
                    onClick={() => handleRequestPlus(pl.cycle)}
                    className={`w-full p-5 rounded-[24px] border text-start flex items-center justify-between gap-3 active:scale-[0.98] transition ${
                      pl.highlight
                        ? "border-2 border-emerald-500 bg-emerald-500/10 shadow-md"
                        : surface
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-display font-extrabold">{pl.title}</span>
                        {pl.badge && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold">
                            {pl.badge}
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] ${muted}`}>{pl.sub}</p>
                    </div>
                    <div className="text-end shrink-0">
                      <div className="text-xl font-display font-extrabold money-val">
                        {pl.price} <span className="text-[11px] font-bold">{isAr ? "ج.م" : "EGP"}</span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-500">{isAr ? "اطلب التفعيل ←" : "Subscribe →"}</span>
                    </div>
                  </button>
                ))}
              </div>

              <p className={`text-[11px] text-center px-2 ${muted}`}>
                {isAr
                  ? "بالاشتراك فإنك توافق على سياسة الاستخدام وعدم استرداد المبالغ المدفوعة."
                  : "By subscribing, you agree to our Terms & Non-Refundable Policy."}
              </p>

              {/* Promo Code + Friend Referral */}
              <div className="grid grid-cols-1 gap-3">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!promoCode.trim()) return;
                    setPromoBusy(true);
                    setPromoMsg("");
                    try {
                      const res = await fetch("/api/promo/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode.trim().toUpperCase() }) });
                      const json = await res.json();
                      setPromoMsg(json?.message || json?.error || "");
                      if (res.ok) { setPromoCode(""); await loadAppState(true); }
                    } finally { setPromoBusy(false); }
                  }}
                  className={`p-4 rounded-[24px] border space-y-2.5 ${surface}`}
                >
                  <p className="text-xs font-extrabold flex items-center gap-1.5"><Tag className="w-4 h-4 text-[#D4AF37]" /> {isAr ? "لديك كود خصم أو تفعيل؟" : "Have a Promo Code?"}</p>
                  <div className="flex gap-2">
                    <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="MIZAN50" className={`flex-1 min-w-0 w-full px-3.5 py-2.5 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                    <button disabled={promoBusy} className="px-5 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold shrink-0">{promoBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                  </div>
                  {promoMsg && <p className="text-xs font-bold text-emerald-500">{promoMsg}</p>}
                </form>

                {globalSettings?.referrals_enabled !== false && !profile?.referred_by && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!refInput.trim()) return;
                      setRefBusy(true);
                      setRefMsg("");
                      try {
                        const res = await fetch("/api/referral/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: refInput.trim().toUpperCase() }) });
                        const json = await res.json();
                        setRefMsg(json?.message || json?.error || "");
                        if (res.ok) { setRefInput(""); await loadAppState(true); }
                      } finally { setRefBusy(false); }
                    }}
                    className={`p-4 rounded-[24px] border space-y-2.5 ${surface}`}
                  >
                    <p className="text-xs font-extrabold flex items-center gap-1.5"><Gift className="w-4 h-4 text-blue-500" /> {isAr ? "كود دعوة من صديق (أيام Plus مجانية)" : "Friend Referral Code"}</p>
                    <div className="flex gap-2">
                      <input value={refInput} onChange={(e) => setRefInput(e.target.value.toUpperCase())} placeholder="MZ-10001" className={`flex-1 min-w-0 w-full px-3.5 py-2.5 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                      <button disabled={refBusy} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold shrink-0">{refBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                    </div>
                    {refMsg && <p className="text-xs font-bold text-emerald-500">{refMsg}</p>}
                  </form>
                )}
              </div>
            </div>
          )}

          {view === "profile" && (
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {[
                  { id: "account", label: isAr ? "حسابي" : "Account" },
                  { id: "subscription", label: isAr ? "الاشتراك والدعوات" : "Plan & Invite" },
                  { id: "notifications", label: isAr ? "الإشعارات" : "Notifications" },
                  { id: "security", label: isAr ? "الأمان" : "Security" },
                  { id: "privacy", label: isAr ? "البيانات" : "Data" },
                  { id: "danger", label: isAr ? "مسح الحساب" : "Delete" },
                ].map((s) => (
                  <button key={s.id} onClick={() => setSettingsSubTab(s.id as SettingsSubTab)} className={`px-4 py-2 rounded-full text-xs font-extrabold shrink-0 border ${settingsSubTab === s.id ? "bg-blue-600 text-white border-blue-600" : surface}`}>
                    {s.label}
                  </button>
                ))}
              </div>

              {settingsSubTab === "account" && (
                <form onSubmit={async (e) => { e.preventDefault(); await persistData(data, { fullName: accountName, country: accountCountry, age: accountAge ? Number(accountAge) : null, gender: accountGender }); setProfile((p: any) => ({ ...p, full_name: accountName, country: accountCountry, age: accountAge ? Number(accountAge) : null, gender: accountGender })); showToast(isAr ? "تم حفظ جميع بياناتك بنجاح" : "Saved!"); }} className={`p-4 rounded-[24px] border space-y-3.5 ${surface}`}>
                  <div className="flex justify-between items-center text-xs pb-3 border-b border-slate-500/10">
                    <div className="flex items-center gap-1.5">
                      <Hash className="w-4 h-4 text-blue-500" />
                      <span>User ID: <strong className="font-mono text-blue-500">{profile?.user_code}</strong></span>
                      <button type="button" onClick={() => { navigator.clipboard?.writeText(profile?.user_code || ""); showToast(isAr ? "تم النسخ" : "Copied"); }} className="p-1 text-slate-400"><Copy className="w-3.5 h-3.5" /></button>
                    </div>
                    <button type="button" onClick={() => persistData({ ...data, settings: { ...data.settings, lang: isAr ? "en" : "ar" } })} className="px-3 py-1.5 rounded-full bg-blue-500/15 text-blue-500 font-bold flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> {isAr ? "English" : "العربية"}</button>
                  </div>

                  {/* Profile Picture Upload (Plus Exclusive) */}
                  <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#14191F] text-[#E5C07B] font-display font-extrabold flex items-center justify-center overflow-hidden border border-[#E5C07B]/30">
                        {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" /> : firstName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold flex items-center gap-1.5">
                          <span>{isAr ? "الصورة الشخصية" : "Profile Photo"}</span>
                          {!isPlus && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[9px] font-extrabold">PLUS</span>}
                        </p>
                        <p className={`text-[10px] ${muted}`}>{isPlus ? (isAr ? "اختر صورة من جهازك" : "Upload from device") : (isAr ? "ميزة حصرية لمشتركي Plus" : "Exclusive to Plus")}</p>
                      </div>
                    </div>
                    <label className="px-3.5 py-2 rounded-xl bg-[#14191F] text-white text-[11px] font-bold cursor-pointer active:scale-95 transition">
                      <span>{isAr ? "تغيير الصورة" : "Upload"}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                    </label>
                  </div>

                  <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الاسم الكامل" : "Full Name"}</label><input value={accountName} onChange={(e) => setAccountName(e.target.value)} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`} /></div>
                  <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "البريد الإلكتروني" : "Email"}</label><input disabled value={profile?.email || ""} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm opacity-60 ${inputCls}`} /></div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "رقم الهاتف" : "Phone"}</label><input value={data.settings.phone || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, phone: e.target.value } })} placeholder="010xxxxxxxx" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} /></div>
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الوظيفة / التخصص" : "Job / Role"}</label><input value={data.settings.bio || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, bio: e.target.value } })} placeholder={isAr ? "مصمم، مهندس..." : "Designer..."} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "البلد" : "Country"}</label><select value={accountCountry} onChange={(e) => setAccountCountry(e.target.value)} className={`w-full px-2.5 py-2.5 rounded-xl border text-xs ${inputCls}`}><option value="">--</option>{ARAB_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "العمر" : "Age"}</label><input type="number" value={accountAge} onChange={(e) => setAccountAge(e.target.value)} className={`w-full px-2.5 py-2.5 rounded-xl border text-xs ${inputCls}`} /></div>
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الجنس" : "Gender"}</label><select value={accountGender} onChange={(e) => setAccountGender(e.target.value)} className={`w-full px-2.5 py-2.5 rounded-xl border text-xs ${inputCls}`}><option value="">--</option><option value="male">{isAr ? "ذكر" : "Male"}</option><option value="female">{isAr ? "أنثى" : "Female"}</option></select></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "العملة الأساسية" : "Currency"}</label><select value={data.settings.baseCurrency} onChange={(e) => setData({ ...data, settings: { ...data.settings, baseCurrency: e.target.value } })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}><option value="EGP">EGP</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="USD">USD</option></select></div>
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الدخل الشهري" : "Monthly Income"}</label><input type="number" value={data.settings.monthlyIncomeTarget || 0} onChange={(e) => setData({ ...data, settings: { ...data.settings, monthlyIncomeTarget: Number(e.target.value) } })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} /></div>
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الادخار المحجوز شهرياً" : "Reserved Savings"}</label><input type="number" value={data.settings.reservedSavingsMonthly || 0} onChange={(e) => setData({ ...data, settings: { ...data.settings, reservedSavingsMonthly: Number(e.target.value) } })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} /></div>
                    <div><label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "ساعات العمل شهرياً" : "Work Hours"}</label><input type="number" value={data.settings.monthlyWorkHours || 160} onChange={(e) => setData({ ...data, settings: { ...data.settings, monthlyWorkHours: Number(e.target.value) } })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} /></div>
                  </div>
                  <button type="submit" className="w-full py-3.5 rounded-2xl bg-blue-600 text-white text-xs font-extrabold active:scale-95 transition">{isAr ? "حفظ جميع التغييرات" : "Save All Changes"}</button>
                </form>
              )}

              {settingsSubTab === "subscription" && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-[24px] border space-y-3 ${surface}`}>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold">{isAr ? "باقتك الحالية:" : "Current Plan:"}</p>
                      <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-extrabold">
                        {isPlus ? (profile?.plan_billing_cycle === "lifetime" ? (isAr ? "Plus مدى الحياة" : "Plus Lifetime") : (isAr ? "Plus نشط" : "Plus Active")) : "Free"}
                      </span>
                    </div>
                    {isPlus && profile?.plan_expires_at && profile?.plan_billing_cycle !== "lifetime" && (
                      <p className={`text-[11px] ${muted}`}>{isAr ? "ساري حتى:" : "Valid until:"} {new Date(profile.plan_expires_at).toLocaleDateString("ar-EG")}</p>
                    )}
                    {!isPlus && (
                      <button onClick={() => navigateTo("plus")} className="w-full py-2.5 rounded-xl bg-[#14191F] text-[#E5C07B] text-xs font-extrabold">
                        {isAr ? "عرض باقات الترقية إلى Plus" : "View Plus Plans"}
                      </button>
                    )}
                    {isPlus && (
                      <div className="pt-2 border-t border-slate-500/10 space-y-2">
                        <p className={`text-[11px] leading-relaxed ${muted}`}>
                          {isAr
                            ? "ملاحظة: وفقاً لسياسة الإلغاء، جميع المبالغ المدفوعة للاشتراكات غير قابلة للاسترداد نهائياً."
                            : "Note: Per our cancellation policy, all subscription payments are strictly non-refundable."}
                        </p>
                        <button
                          onClick={() => setShowCancelSubModal(true)}
                          className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-bold transition"
                        >
                          {isAr ? "إلغاء اشتراك Plus" : "Cancel Plus Subscription"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Referral Section: Your Code + Redeem Friend's Code */}
                  {globalSettings?.referrals_enabled !== false && (
                    <div className={`p-4 rounded-[24px] border space-y-3.5 ${surface}`}>
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-extrabold flex items-center gap-1.5"><Gift className="w-4 h-4 text-emerald-500" /> {isAr ? "نظام الدعوات (أيام Plus مجانية)" : "Referral Program"}</h4>
                        <span className={`text-[11px] font-bold ${muted}`}>{isAr ? `دعواتك: ${profile?.referrals_count || 0}` : `Invites: ${profile?.referrals_count || 0}`}</span>
                      </div>

                      <div className={`p-3 rounded-xl flex justify-between items-center text-xs ${isDark ? "bg-white/5" : "bg-slate-100"}`}>
                        <span>{isAr ? "كود دعوتك:" : "Your Code:"} <strong className="font-mono text-emerald-500">{profile?.referral_code || profile?.user_code}</strong></span>
                        <button onClick={() => { navigator.clipboard?.writeText(profile?.referral_code || profile?.user_code || ""); showToast(isAr ? "تم نسخ كود الدعوة" : "Copied!"); }} className="px-3 py-1 rounded-lg bg-[#10B981] text-[#0D1117] font-bold">{isAr ? "نسخ" : "Copy"}</button>
                      </div>

                      {!profile?.referred_by ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!refInput.trim()) return;
                            setRefBusy(true);
                            setRefMsg("");
                            try {
                              const res = await fetch("/api/referral/redeem", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ code: refInput.trim().toUpperCase() }),
                              });
                              const json = await res.json();
                              setRefMsg(json?.message || json?.error || "");
                              if (res.ok) {
                                setRefInput("");
                                await loadAppState(true);
                              }
                            } finally {
                              setRefBusy(false);
                            }
                          }}
                          className="space-y-2 pt-2 border-t border-slate-500/10"
                        >
                          <label className={`block text-[11px] font-bold ${muted}`}>{isAr ? "لديك كود دعوة من صديق؟ أدخله هنا:" : "Enter a friend's referral code:"}</label>
                          <div className="flex gap-2">
                            <input value={refInput} onChange={(e) => setRefInput(e.target.value.toUpperCase())} placeholder="MZ-10001" className={`flex-1 min-w-0 w-full px-3 py-2.5 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                            <button disabled={refBusy} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold shrink-0">{refBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                          </div>
                          {refMsg && <p className="text-xs font-bold text-emerald-500">{refMsg}</p>}
                        </form>
                      ) : (
                        <p className="text-[11px] font-bold text-emerald-500">{isAr ? "✓ تم استخدام كود دعوة على حسابك بنجاح." : "✓ Referral code already redeemed."}</p>
                      )}
                    </div>
                  )}

                  {/* Admin Promo Code Redeem */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!promoCode.trim()) return;
                      setPromoBusy(true);
                      setPromoMsg("");
                      try {
                        const res = await fetch("/api/promo/redeem", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ code: promoCode.trim().toUpperCase() }),
                        });
                        const json = await res.json();
                        setPromoMsg(json?.message || json?.error || "");
                        if (res.ok) {
                          setPromoCode("");
                          await loadAppState(true);
                        }
                      } finally {
                        setPromoBusy(false);
                      }
                    }}
                    className={`p-4 rounded-[24px] border space-y-2.5 ${surface}`}
                  >
                    <p className="text-xs font-extrabold flex items-center gap-1.5"><Tag className="w-4 h-4 text-[#D4AF37]" /> {isAr ? "كود خصم أو تفعيل من الإدارة" : "Admin Promo Code"}</p>
                    <div className="flex gap-2">
                      <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="MIZAN50" className={`flex-1 min-w-0 w-full px-3 py-2.5 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                      <button disabled={promoBusy} className="px-4 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold shrink-0">{promoBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                    </div>
                    {promoMsg && <p className="text-xs font-bold text-emerald-500">{promoMsg}</p>}
                  </form>
                </div>
              )}

              {settingsSubTab === "notifications" && (
                <div className={`p-5 rounded-[24px] border space-y-4 ${surface}`}>
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-500/10">
                    <div className="w-10 h-10 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center"><Bell className="w-5 h-5" /></div>
                    <div>
                      <h3 className="text-sm font-display font-extrabold">{isAr ? "إعدادات إشعارات التطبيق" : "App Notifications"}</h3>
                      <p className={`text-[11px] ${muted}`}>{isAr ? "تحكم في التذكيرات اليومية ومواعيد الأقساط" : "Manage daily & bill reminders"}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-500/5 cursor-pointer text-xs font-bold">
                      <div>
                        <p>{isAr ? "تذكير يومي لإضافة المعاملات" : "Daily Transaction Reminder"}</p>
                        <p className={`text-[10px] font-normal ${muted}`}>{isAr ? "تنبيه يومي لتسجيل مصاريفك قبل النوم" : "Daily reminder to log expenses"}</p>
                      </div>
                      <input type="checkbox" checked={data.settings.notifDailyReminder !== false} onChange={() => persistData({ ...data, settings: { ...data.settings, notifDailyReminder: !(data.settings.notifDailyReminder !== false) } })} className="w-4 h-4 accent-emerald-500" />
                    </label>

                    {data.settings.notifDailyReminder !== false && (
                      <div className="flex items-center justify-between px-3 text-xs">
                        <span className={`font-bold ${muted}`}>{isAr ? "وقت التذكير اليومي:" : "Reminder Time:"}</span>
                        <input type="time" value={data.settings.notifDailyTime || "21:00"} onChange={(e) => persistData({ ...data, settings: { ...data.settings, notifDailyTime: e.target.value } })} className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${inputCls}`} />
                      </div>
                    )}

                    <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-500/5 cursor-pointer text-xs font-bold">
                      <span>{isAr ? "تذكير قبل ميعاد القسط أو الاشتراك بيومين" : "2-Day Advance Bills Reminder"}</span>
                      <input type="checkbox" checked={data.settings.notifBillsReminder !== false} onChange={() => persistData({ ...data, settings: { ...data.settings, notifBillsReminder: !(data.settings.notifBillsReminder !== false) } })} className="w-4 h-4 accent-emerald-500" />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-500/5 cursor-pointer text-xs font-bold">
                      <span>{isAr ? "تنبيهات تجاوز الميزانية والتسرب المالي" : "Budget & Leak Alerts"}</span>
                      <input type="checkbox" checked={data.settings.notifBudgetAlert !== false} onChange={() => persistData({ ...data, settings: { ...data.settings, notifBudgetAlert: !(data.settings.notifBudgetAlert !== false) } })} className="w-4 h-4 accent-emerald-500" />
                    </label>

                    <label className="flex items-center justify-between p-3 rounded-2xl bg-slate-500/5 cursor-pointer text-xs font-bold">
                      <span>{isAr ? "عروض وإشعارات إدارة التطبيق" : "Offers & Announcements"}</span>
                      <input type="checkbox" checked={data.settings.notifAdminOffers !== false} onChange={() => persistData({ ...data, settings: { ...data.settings, notifAdminOffers: !(data.settings.notifAdminOffers !== false) } })} className="w-4 h-4 accent-emerald-500" />
                    </label>
                  </div>

                  <button
                    onClick={async () => {
                      const msg = await requestAndScheduleReminders(data.installments, data.subscriptions, isAr);
                      showToast(msg);
                    }}
                    className="w-full py-3 rounded-2xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold"
                  >
                    {isAr ? "حفظ وتجربة الإشعارات الآن" : "Save & Test Notifications"}
                  </button>
                </div>
              )}

              {settingsSubTab === "security" && (
                <div className="space-y-3">
                  <div className={`p-4 rounded-[24px] border space-y-3.5 ${surface}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Fingerprint className="w-5 h-5 text-emerald-500" />
                        <div>
                          <p className="text-xs font-extrabold">{isAr ? "قفل التطبيق بالبصمة ورمز PIN" : "Biometric & PIN Lock"}</p>
                          <p className={`text-[10px] ${muted}`}>{isAr ? "حماية فورية ببصمة الصباع أو الوجه عند فتح التطبيق" : "Fingerprint / Face unlock on launch"}</p>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(data.settings.biometricLock)}
                        onChange={() => persistData({ ...data, settings: { ...data.settings, biometricLock: !data.settings.biometricLock } })}
                        className="w-4 h-4 accent-emerald-500"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await registerDeviceBiometric(profile?.email || "", profile?.full_name || "", isAr);
                        if (res.ok) {
                          await persistData({ ...data, settings: { ...data.settings, biometricLock: true } });
                          showToast(res.message || (isAr ? "تم تفعيل القفل بنجاح! ✓" : "Lock enabled! ✓"));
                        } else {
                          showToast(res.error || "تعذر تفعيل البصمة");
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-[#10B981] hover:opacity-95 text-[#0D1117] text-xs font-extrabold flex items-center justify-center gap-2 active:scale-95 transition"
                    >
                      <Fingerprint className="w-4 h-4" />
                      <span>{hasRegisteredBiometric() ? (isAr ? "إعادة تسجيل بصمة الجهاز ✓" : "Re-register Biometrics ✓") : (isAr ? "تسجيل وتفعيل بصمة الجهاز الآن" : "Register Device Biometrics")}</span>
                    </button>

                    <div>
                      <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "رمز PIN احتياطي (للفتح في حال عدم توفر البصمة)" : "Backup PIN"}</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        value={data.settings.appPin || ""}
                        onChange={(e) => persistData({ ...data, settings: { ...data.settings, appPin: e.target.value } })}
                        placeholder="1234"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`}
                      />
                    </div>
                  </div>
                  <ChangePasswordCard isDark={isDark} isAr={isAr} />
                  <button onClick={signOut} className="w-full py-3.5 rounded-2xl bg-rose-500/15 text-rose-500 text-xs font-extrabold flex items-center justify-center gap-2"><LogOut className="w-4 h-4" /> {isAr ? "تسجيل الخروج" : "Sign Out"}</button>
                </div>
              )}

              {settingsSubTab === "privacy" && (
                <div className={`p-5 rounded-[24px] border space-y-4 ${surface}`}>
                  <h3 className="text-sm font-display font-extrabold">{isAr ? "إدارة بياناتك والنسخ الاحتياطي" : "Data & Backup Management"}</h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button onClick={exportProPDF} className="py-3 rounded-xl bg-[#14191F] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"><FileText className="w-4 h-4 text-[#E5C07B]" /> {isAr ? "تقرير PDF" : "Pro PDF"}</button>
                    <button onClick={exportCSV} className="py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold flex items-center justify-center gap-1.5"><Download className="w-4 h-4" /> {isAr ? "تصدير CSV" : "Export CSV"}</button>
                  </div>
                  <div className="pt-3 border-t border-slate-500/10 space-y-2">
                    <p className={`text-[11px] ${muted}`}>{isAr ? "يمكنك مسح وتصفير جميع المعاملات والمحافظ والديون مع الإبقاء على حسابك واشتراكك." : "Reset all financial records to zero while keeping your account & plan."}</p>
                    <button onClick={() => setShowResetDataModal(true)} className="w-full py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-extrabold flex items-center justify-center gap-1.5">
                      <Trash2 className="w-4 h-4" /><span>{isAr ? "مسح وتصفير جميع بيانات التطبيق" : "Wipe All App Data"}</span>
                    </button>
                  </div>
                </div>
              )}

              {settingsSubTab === "danger" && (
                <div className="p-4 rounded-[24px] border border-rose-500/40 bg-rose-500/5 space-y-3">
                  <p className="text-xs font-extrabold text-rose-500">{isAr ? "اكتب DELETE لمسح حسابك نهائياً" : "Type DELETE to confirm"}</p>
                  <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  <button disabled={deletingAccount} onClick={async () => { if (deleteConfirmText !== "DELETE") return; setDeletingAccount(true); const res = await fetch("/api/account/delete", { method: "POST" }); if (res.ok) await signOut(); setDeletingAccount(false); }} className="w-full py-3 rounded-xl bg-rose-600 text-white text-xs font-extrabold">{isAr ? "مسح الحساب نهائياً" : "Delete Account"}</button>
                </div>
              )}
            </div>
          )}

          {/* ==================== LEGAL: PRIVACY POLICY, TERMS & FULL DISCLAIMER ==================== */}
          {view === "legal" && (
            <div className="space-y-4">
              {/* Highlighted Zero-Liability Legal Disclaimer Banner */}
              <div className="p-4 rounded-[24px] border border-amber-500/35 bg-amber-500/10 space-y-2 text-xs leading-relaxed">
                <h3 className="text-sm font-extrabold text-amber-600 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{isAr ? "إخلاء مسؤولية قانونية ومالية كامل" : "Full Legal & Financial Disclaimer"}</span>
                </h3>
                <p className={isDark ? "text-slate-200" : "text-slate-700"}>
                  {isAr
                    ? "تطبيق «ميزان AI» هو أداة تقنية مساعدة لتنظيم وتتبع الميزانية الشخصية فقط، ولا يُعد بأي حال من الأحوال مستشاراً مالياً أو استثمارياً أو محاسبياً أو ضريبياً أو قانونياً معتمداً. لا تتحمل إدارة التطبيق أو مطوروه أو الجهات التابعة له أي مسؤولية قانونية أو مالية مباشرة أو غير مباشرة عن أي قرارات شراء أو ادخار أو استثمار أو سداد ديون يتخذها المستخدم بناءً على الأرقام أو التحليلات أو توصيات الذكاء الاصطناعي داخل التطبيق."
                    : "Mizan AI is strictly a personal finance organization tool and does NOT constitute licensed financial, investment, tax, or legal advice. The app management and developers bear zero legal or financial liability for any decisions, losses, or outcomes resulting from using the app."}
                </p>
              </div>

              <div className={`p-5 rounded-[24px] border space-y-4 text-xs leading-relaxed ${surface}`}>
                <h3 className="text-base font-extrabold">{isAr ? "سياسة الخصوصية والشروط والأحكام الكاملة" : "Privacy Policy & Terms of Use"}</h3>

                <div className="space-y-3">
                  <div>
                    <p className="font-extrabold text-emerald-600 mb-1">{isAr ? "1. الخصوصية وحماية البيانات وعدم قراءة رسائل البنك" : "1. Data Privacy & No SMS Access"}</p>
                    <p className={muted}>{isAr ? "تُحفظ بياناتك المالية (المحافظ، المعاملات، الديون، والأصول) بشكل مشفر ومعزول تماماً تحت معرّف حسابك الخاص. لا يقوم تطبيق ميزان AI بقراءة رسائل SMS البنكية أو الوصول إلى حساباتك المصرفية أو كلمات مرورك البنكية بأي شكل، ولا نقوم ببيع أو مشاركة بياناتك المالية الشخصية مع أي طرف ثالث." : "Your financial entries are encrypted and isolated. Mizan AI never reads bank SMS or accesses banking credentials, and never sells your personal data."}</p>
                  </div>

                  <div>
                    <p className="font-extrabold text-emerald-600 mb-1">{isAr ? "2. مخرجات الذكاء الاصطناعي (Gemini AI)" : "2. AI Outputs & Accuracy"}</p>
                    <p className={muted}>{isAr ? "تُقدَّم تحليلات المستشار الذكي ومسح الفواتير (OCR) والإدخال الصوتي «كما هي» لأغراض استرشادية وتنظيمية فقط. قد تحتوي مخرجات الذكاء الاصطناعي على أخطاء تقديرية أو حسابية، ويقع على عاتق المستخدم وحده مسؤولية مراجعة وتأكيد كل معاملة أو قرار قبل الاعتماد عليه." : "AI insights, OCR receipt scanning, and voice logs are provided 'as-is' for convenience only. Users are solely responsible for verifying all extracted amounts and advice."}</p>
                  </div>

                  <div>
                    <p className="font-extrabold text-emerald-600 mb-1">{isAr ? "3. أسعار الذهب والعملات وحاسبة الزكاة" : "3. Market Rates & Zakat Calculator"}</p>
                    <p className={muted}>{isAr ? "أسعار الصرف وأسعار الذهب المعروضة داخل التطبيق هي أسعار استرشادية يتم جلبها تلقائياً من مزودين خارجيين وقد تختلف عن أسعار السوق المحلي أو الصاغة أو البنوك. كما أن حاسبة الزكاة هي أداة حسابية تقريبية ولا تغني عن استشارة أهل العلم المختصين، ولا تتحمل الإدارة أي مسؤولية عن فروق الأسعار أو الحسابات." : "Displayed gold/FX rates and Zakat calculations are indicative estimates only and management bears no liability for market discrepancies."}</p>
                  </div>

                  <div>
                    <p className="font-extrabold text-emerald-600 mb-1">{isAr ? "4. الاشتراكات، الباقات، والإعلانات" : "4. Subscriptions & Ads"}</p>
                    <p className={muted}>{isAr ? "تتضمن النسخة المجانية (Free) إعلانات ممولة عبر Google AdMob لدعم استمرارية الخدمة. توفر باقة ميزان بلس (Plus) تجربة خالية من الإعلانات مع ميزات الذكاء الاصطناعي. يحق لإدارة التطبيق تعديل الأسعار أو الميزات أو إيقاف أو حظر أي حساب يسيء استخدام الخدمة أو يحاول التحايل على أنظمة التفعيل." : "Free edition includes Google AdMob ads. Plus removes ads and unlocks AI. Management reserves the right to modify features or suspend abusive accounts."}</p>
                  </div>

                  <div>
                    <p className="font-extrabold text-emerald-600 mb-1">{isAr ? "5. عدم ضمان الاستمرارية وإخلاء مسؤولية الأعطال" : "5. Service Availability & No Warranty"}</p>
                    <p className={muted}>{isAr ? "يُقدَّم التطبيق «كما هو» و«حسب التوفر» دون أي ضمانات صريحة أو ضمنية. لا تتحمل الإدارة أي مسؤولية قانونية عن انقطاع الخدمة المؤقت، أو فقدان البيانات الناتج عن أعطال الإنترنت أو جهاز المستخدم، ويُنصح المستخدم بأخذ نسخة احتياطية دورية لبياناته عبر ميزة التصدير (CSV / JSON)." : "The app is provided 'AS IS' without warranties of any kind. Users are encouraged to export regular backups."}</p>
                  </div>

                  <div>
                    <p className="font-extrabold text-rose-500 mb-1">{isAr ? "6. سياسة إلغاء الاشتراك وعدم استرداد الأموال (Non-Refundable)" : "6. Subscription Cancellation & Non-Refundable Policy"}</p>
                    <p className={muted}>{isAr ? "يحق للمستخدم إلغاء اشتراكه في باقة ميزان بلس (Plus) في أي وقت من خلال الإعدادات ← الاشتراك والدعوات. ومع ذلك، يقر المستخدم ويوافق صراحةً على أن جميع المبالغ المدفوعة مقابل الاشتراكات (الشهرية أو السنوية أو مدى الحياة) نهائية ولا تُرد بأي حال من الأحوال (No Refunds) سواء تم إلغاء الاشتراك قبل انتهاء المدة أو عند عدم استخدام الخدمة أو عند إيقاف الحساب لمخالفة الشروط." : "Users may cancel their Plus subscription at any time from Settings → Plan & Invite. However, all subscription fees (Monthly, Yearly, or Lifetime) are final and strictly non-refundable under any circumstances, including early cancellation, non-use, or account termination."}</p>
                  </div>

                  <div>
                    <p className="font-extrabold text-emerald-600 mb-1">{isAr ? "7. حقوقك وحذف الحساب نهائياً" : "7. Your Rights & Account Deletion"}</p>
                    <p className={muted}>{isAr ? "لك الحق الكامل في تعديل بياناتك أو تصديرها أو حذف حسابك وجميع بياناتك نهائياً من السيرفر في أي وقت عبر الإعدادات ← مسح الحساب. استمرارك في استخدام التطبيق يُعد موافقة صريحة ونهائية على جميع بنود هذه السياسة." : "You may export or permanently delete your account at any time. Continued use constitutes full acceptance of these terms."}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-500/10">
                  {globalSettings?.privacy_policy_url && (
                    <a href={globalSettings.privacy_policy_url} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl bg-[#14191F] text-white font-bold flex items-center gap-1.5">
                      <span>{isAr ? "النسخة الإلكترونية للخصوصية" : "Online Privacy Policy"}</span><ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {globalSettings?.terms_url && (
                    <a href={globalSettings.terms_url} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] font-bold flex items-center gap-1.5">
                      <span>{isAr ? "الشروط والأحكام" : "Terms URL"}</span><ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== ABOUT: APP LOGO, VERSION & DIRECT SUPPORT ==================== */}
          {view === "about" && (
            <div className={`p-6 rounded-[28px] border text-center space-y-5 ${surface}`}>
              {/* Official Mizan Brand Logo */}
              <div className="flex justify-center pt-2"><MizanLogo variant="stacked" size="lg" isDark={isDark} isAr={isAr} /></div>

              <div>
                <h3 className="text-xl font-display font-extrabold">{isAr ? "تطبيق ميزان AI" : "Mizan AI App"}</h3>
                <p className={`text-xs mt-1 ${muted}`}>
                  {isAr ? `الإصدار الحالي: v${APP_VERSION}` : `Current Version: v${APP_VERSION}`} •{" "}
                  <span className="text-emerald-500 font-bold">{isAr ? "أحدث إصدار:" : "Latest:"} v{globalSettings?.min_app_version || APP_VERSION}</span>
                </p>
              </div>

              {/* Direct Contact Support */}
              <div className={`p-4 rounded-2xl border text-start space-y-3 ${isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"}`}>
                <h4 className="text-xs font-display font-extrabold">{isAr ? "التواصل مع دعم التطبيق" : "Contact App Support"}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={`mailto:${globalSettings?.support_contact || "support@mizan-ai.app"}?subject=Mizan%20AI%20Support`}
                    className="py-2.5 px-3 rounded-xl bg-[#14191F] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-4 h-4 text-[#E5C07B]" />
                    <span>{isAr ? "راسلنا عبر البريد" : "Email Support"}</span>
                  </a>
                  {globalSettings?.support_whatsapp && (
                    <a
                      href={`https://wa.me/${globalSettings.support_whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{isAr ? "تواصل عبر واتساب" : "WhatsApp Support"}</span>
                    </a>
                  )}
                </div>
                <p className={`text-[11px] text-center ${muted}`}>{globalSettings?.support_contact || "support@mizan-ai.app"}</p>
              </div>

              <button
                onClick={() => {
                  if (globalSettings?.force_update_url) window.open(globalSettings.force_update_url, "_blank");
                  else showToast(isAr ? "أنت تستخدم أحدث إصدار من ميزان AI ✓" : "You are on the latest version ✓");
                }}
                className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-xs font-extrabold active:scale-95 transition"
              >
                {isAr ? "التحقق من وجود تحديثات" : "Check for Updates"}
              </button>
            </div>
          )}
        </main>
      </div>

      {/* ==================== NATIVE BOTTOM NAVIGATION BAR WITH RAISED (+) ==================== */}
      <nav className={`fixed bottom-0 inset-x-0 z-40 border-t safe-bottom backdrop-blur-xl ${isDark ? "bg-[#111114]/95 border-white/[0.07]" : "bg-white/95 border-black/[0.06]"}`}>
        <div className="max-w-xl mx-auto grid grid-cols-5 items-center px-2 pt-2 pb-1">
          <button onClick={() => navigateTo("home")} className={`flex flex-col items-center gap-0.5 active:scale-90 transition ${view === "home" ? "text-blue-500" : muted}`}>
            <Home className="w-5 h-5" /><span className="text-[10px] font-bold">{isAr ? "الرئيسية" : "Home"}</span>
          </button>
          <button onClick={() => navigateTo("transactions")} className={`flex flex-col items-center gap-0.5 active:scale-90 transition ${view === "transactions" ? "text-blue-500" : muted}`}>
            <ArrowLeftRight className="w-5 h-5" /><span className="text-[10px] font-bold">{isAr ? "المعاملات" : "Ledger"}</span>
          </button>
          <div className="flex justify-center -mt-7">
            <button onClick={() => { setAddSheetTab("manual"); setShowAddSheet(true); }} className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#1D4ED8] via-[#2563EB] to-[#38BDF8] text-white shadow-[0_8px_24px_rgba(37,99,235,0.55)] flex items-center justify-center active:scale-90 transition">
              <Plus className="w-7 h-7" />
            </button>
          </div>
          <button onClick={() => navigateTo("copilot")} className={`flex flex-col items-center gap-0.5 active:scale-90 transition ${view === "copilot" ? "text-blue-500" : muted}`}>
            <Bot className="w-5 h-5" /><span className="text-[10px] font-bold">{isAr ? "الذكي AI" : "AI"}</span>
          </button>
          <button onClick={() => navigateTo("hub")} className={`flex flex-col items-center gap-0.5 active:scale-90 transition ${view === "hub" || isSubView ? "text-blue-500" : muted}`}>
            <LayoutGrid className="w-5 h-5" /><span className="text-[10px] font-bold">{isAr ? "المزيد" : "More"}</span>
          </button>
        </div>
      </nav>

      {/* ==================== NATIVE BOTTOM SHEET: ADD TRANSACTION / AI / OCR ==================== */}
      {showAddSheet && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center" onClick={() => setShowAddSheet(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-xl rounded-t-[32px] border-t p-5 pb-8 safe-bottom space-y-4 animate-sheet ${isDark ? "bg-[#131A29] border-white/10" : "bg-white border-slate-200"}`}>
            <div className="w-12 h-1.5 rounded-full bg-slate-500/30 mx-auto" />
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-500/10">
              <button onClick={() => setAddSheetTab("manual")} className={`py-2.5 rounded-xl text-xs font-extrabold transition ${addSheetTab === "manual" ? "bg-blue-600 text-white" : muted}`}>{isAr ? "إدخال يدوي" : "Manual"}</button>
              <button onClick={() => setAddSheetTab("ai")} className={`py-2.5 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1 ${addSheetTab === "ai" ? "bg-amber-500 text-slate-950" : muted}`}><Sparkles className="w-3.5 h-3.5" /> {isAr ? "صوت وفواتير AI" : "AI Voice/OCR"}</button>
            </div>

            {addSheetTab === "manual" ? (
              <form onSubmit={async (e) => { e.preventDefault(); const amt = Number(txForm.amount); if (!amt || amt <= 0) return; const wId = txForm.walletId || data.wallets[0]?.id || "w_cash"; const newTx = { id: `tx_${Date.now()}`, type: txForm.type, amount: amt, currency: cur, walletId: wId, category: txForm.category, date: new Date().toISOString().split("T")[0], notes: txForm.notes || catInfo(txForm.category).label }; const wallets = data.wallets.map((w: any) => w.id === wId ? { ...w, balance: Number(w.balance) + (newTx.type === "income" ? amt : -amt) } : w); await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] }); setTxForm({ ...txForm, amount: "", notes: "" }); setShowAddSheet(false); showToast(isAr ? "تمت الإضافة بنجاح" : "Saved!"); maybeShowInterstitialAd(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle, globalSettings?.ads_enabled_global ?? true); }} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setTxForm({ ...txForm, type: "expense" })} className={`py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1 ${txForm.type === "expense" ? "bg-rose-600 text-white" : "bg-slate-500/15"}`}><ArrowUpRight className="w-4 h-4" /> {isAr ? "مصروف" : "Expense"}</button>
                  <button type="button" onClick={() => setTxForm({ ...txForm, type: "income" })} className={`py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1 ${txForm.type === "income" ? "bg-[#10B981] text-[#0D1117]" : "bg-slate-500/15"}`}><ArrowDownLeft className="w-4 h-4" /> {isAr ? "دخل" : "Income"}</button>
                </div>
                <input type="number" inputMode="decimal" required value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} placeholder={isAr ? "المبلغ (0)" : "Amount"} className={`w-full px-4 py-3.5 rounded-2xl border text-xl font-extrabold text-center ${inputCls}`} />
                <select value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })} className={`w-full px-4 py-3 rounded-2xl border text-xs font-bold ${inputCls}`}>
                  {(txForm.type === "income" ? INCOME_CATS : EXPENSE_CATS).map((c) => <option key={c.id} value={c.id}>{isAr ? c.id : c.en}</option>)}
                </select>
                <input value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} placeholder={isAr ? "ملاحظة سريعة (اختياري)" : "Note"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                <button type="submit" className="w-full py-3.5 rounded-2xl bg-blue-600 text-white text-sm font-extrabold active:scale-95 transition">{isAr ? "حفظ المعاملة" : "Save"}</button>
              </form>
            ) : (
              <div className="space-y-3">
                {!isPlus ? (
                  <button onClick={() => { setShowAddSheet(false); navigateTo("plus"); }} className="w-full py-6 rounded-2xl border border-dashed border-amber-500/50 text-amber-500 text-xs font-extrabold">
                    {isAr ? "اشترك في Plus لفتح التسجيل الصوتي وتصوير الفواتير" : "Upgrade to Plus for Voice & OCR"}
                  </button>
                ) : (
                  <>
                    <textarea rows={2} value={aiBarText} onChange={(e) => setAiBarText(e.target.value)} placeholder={isAr ? 'مثال: "دفعت 150 بنزين و 200 سوبر ماركت"' : 'e.g. "150 gas and 200 groceries"'} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={startVoice} className={`py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 ${recording ? "bg-rose-600 text-white" : "bg-slate-500/15"}`}><Mic className="w-4 h-4" /> {recording ? (isAr ? "جاري التسجيل..." : "Listening...") : (isAr ? "تحدث بصوتك" : "Speak")}</button>
                      <label className="py-3 rounded-2xl bg-slate-500/15 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"><Camera className="w-4 h-4" /> <span>{isAr ? "تصوير فاتورة" : "Scan Receipt"}</span><input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleReceiptFile} /></label>
                    </div>
                    <button disabled={aiBarBusy} onClick={() => handleSmartAiEntry()} className="w-full py-3.5 rounded-2xl bg-amber-500 text-slate-950 text-sm font-extrabold">{aiBarBusy ? (isAr ? "جاري التحليل..." : "Analyzing...") : (isAr ? "تسجيل ذكي" : "Smart Log")}</button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin Floating Popup with Design Image */}
      {activePopupNotif && !showOnboarding && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-[28px] border overflow-hidden shadow-2xl ${surface}`}>
            {activePopupNotif.image_url && (
              <div className="relative">
                <img src={activePopupNotif.image_url} alt={activePopupNotif.title} className="w-full max-h-60 object-cover" />
                <button onClick={() => dismissNotif(activePopupNotif.id)} className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"><X className="w-4 h-4" /></button>
              </div>
            )}
            <div className="p-5 space-y-3">
              <h3 className="text-base font-extrabold">{activePopupNotif.title}</h3>
              {activePopupNotif.message && <p className={`text-xs leading-relaxed ${muted}`}>{activePopupNotif.message}</p>}
              {activePopupNotif.promo_code && (
                <div className="p-3 rounded-xl bg-amber-500/15 flex justify-between items-center text-xs">
                  <strong className="font-mono text-amber-500">{activePopupNotif.promo_code}</strong>
                  <button onClick={() => { navigator.clipboard?.writeText(activePopupNotif.promo_code); showToast(isAr ? "تم النسخ" : "Copied!"); }} className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold">{isAr ? "نسخ" : "Copy"}</button>
                </div>
              )}
              <button onClick={() => { dismissNotif(activePopupNotif.id); if (activePopupNotif.cta_url) window.open(activePopupNotif.cta_url, "_blank"); else if (activePopupNotif.action_tab) navigateTo(activePopupNotif.action_tab as ViewId); }} className="w-full py-3 rounded-2xl bg-blue-600 text-white text-xs font-extrabold">
                {activePopupNotif.cta_label || (isAr ? "حسناً" : "Got it")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Onboarding Bottom Sheet */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`w-full max-w-md rounded-t-[32px] sm:rounded-[28px] border p-6 safe-bottom space-y-4 animate-sheet ${surface}`}>
            <div className="w-12 h-1.5 rounded-full bg-slate-500/30 mx-auto sm:hidden" />
            <div className="text-center space-y-1.5">
              <h2 className="text-lg font-extrabold">{isAr ? `أهلاً بك يا ${firstName} 👋` : `Welcome, ${firstName}!`}</h2>
              <p className={`text-xs ${muted}`}>{isAr ? "سجّل رصيدك الحالي ودخلك الشهري لنبدأ." : "Set your starting balance & income."}</p>
            </div>
            <input type="number" inputMode="decimal" value={onboardForm.currentBalance} onChange={(e) => setOnboardForm({ ...onboardForm, currentBalance: e.target.value })} placeholder={isAr ? "الرصيد الحالي المتاح الآن" : "Current Balance"} className={`w-full px-4 py-3 rounded-2xl border text-sm ${inputCls}`} />
            <input type="number" inputMode="decimal" value={onboardForm.monthlyIncome} onChange={(e) => setOnboardForm({ ...onboardForm, monthlyIncome: e.target.value })} placeholder={isAr ? "الدخل الشهري" : "Monthly Income"} className={`w-full px-4 py-3 rounded-2xl border text-sm ${inputCls}`} />
            <div className="flex gap-2">
              <button onClick={() => completeOnboarding(false)} className="flex-1 py-3.5 rounded-2xl bg-blue-600 text-white text-xs font-extrabold">{isAr ? "ابدأ الآن" : "Start"}</button>
              <button onClick={() => completeOnboarding(true)} className="px-5 py-3.5 rounded-2xl bg-slate-500/15 text-xs font-bold">{isAr ? "تخطي" : "Skip"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Wrapped Modal */}
      {showWrapped && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShowWrapped(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-[28px] bg-gradient-to-br from-[#0F172A] via-indigo-950 to-emerald-950 text-white p-6 space-y-5 border border-white/10">
            <div className="flex justify-between items-center"><h3 className="text-base font-extrabold flex items-center gap-2"><Sparkles className="w-5 h-5 text-amber-300" /> {isAr ? "ملخص الشهر" : "Monthly Wrapped"}</h3><button onClick={() => setShowWrapped(false)}><X className="w-5 h-5" /></button></div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-white/10 rounded-2xl p-4"><p className="text-[11px] text-slate-300">{isAr ? "الصحة المالية" : "Health"}</p><p className="text-3xl font-extrabold text-emerald-400 mt-1">{metrics.healthScore}</p></div>
              <div className="bg-white/10 rounded-2xl p-4"><p className="text-[11px] text-slate-300">{isAr ? "التوفير" : "Savings"}</p><p className="text-3xl font-extrabold text-amber-300 mt-1">{metrics.savingsRate}%</p></div>
            </div>
            <button onClick={() => setShowWrapped(false)} className="w-full py-3 rounded-2xl bg-white text-slate-950 text-xs font-extrabold">{isAr ? "إغلاق" : "Close"}</button>
          </div>
        </div>
      )}

      {/* ==================== MANDATORY LEGAL CONSENT GATE (NEW & EXISTING USERS) ==================== */}
      {showConsentGate && !showIntro && (
        <div className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`w-full max-w-md rounded-t-[32px] sm:rounded-[28px] border p-6 safe-bottom space-y-4 animate-sheet ${surface}`}>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-display font-extrabold">
                  {isAr ? "الموافقة على سياسة الخصوصية والاستخدام" : "Privacy Policy & Terms Consent"}
                </h2>
                <p className={`text-[11px] ${muted}`}>
                  {isAr ? "مطلوب للمتابعة واستخدام تطبيق ميزان AI" : "Required to continue using Mizan AI"}
                </p>
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl text-[11px] leading-relaxed space-y-2 max-h-48 overflow-y-auto border ${isDark ? "bg-[#0D1117] border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
              <p>• <strong>{isAr ? "إخلاء المسؤولية:" : "Zero Liability:"}</strong> {isAr ? "ميزان AI أداة تنظيمية شخصية فقط ولا يُعد مستشاراً مالياً أو قانونياً معتمداً، ولا تتحمل إدارة التطبيق أي مسؤولية قانونية أو مالية عن قراراتك." : "Mizan AI is a personal tracking tool only. Management bears zero legal or financial liability for your decisions."}</p>
              <p>• <strong>{isAr ? "الخصوصية:" : "Privacy:"}</strong> {isAr ? "بياناتك مشفرة ومعزولة تماماً، ولا يقرأ التطبيق رسائل البنك أو بياناتك البنكية السرية." : "Your data is encrypted and isolated; we never read bank SMS or credentials."}</p>
              <p>• <strong>{isAr ? "سياسة الإلغاء وعدم الاسترداد:" : "Non-Refundable Policy:"}</strong> {isAr ? "يمكنك إلغاء اشتراك Plus في أي وقت، وجميع المبالغ المدفوعة نهائية ولا تُرد بأي حال من الأحوال." : "You may cancel Plus anytime; all paid subscription fees are strictly non-refundable."}</p>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs font-semibold">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-emerald-500 shrink-0"
              />
              <span>
                {isAr
                  ? "أقرّ بأني قرأت وأوافق على سياسة الخصوصية، الشروط والأحكام، إخلاء المسؤولية القانونية، وسياسة عدم استرداد مبالغ الاشتراك."
                  : "I have read and agree to the Privacy Policy, Terms of Use, Legal Disclaimer, and Non-Refundable Subscription Policy."}
              </span>
            </label>

            <button
              disabled={!consentChecked || savingConsent}
              onClick={async () => {
                setSavingConsent(true);
                try {
                  const res = await fetch("/api/account/accept-terms", { method: "POST" });
                  if (res.ok) {
                    const json = await res.json();
                    setProfile((p: any) => ({ ...p, accepted_terms_at: json.accepted_terms_at }));
                    setShowConsentGate(false);
                    showToast(isAr ? "تم تسجيل موافقتك بنجاح ✓" : "Terms accepted ✓");
                  }
                } finally {
                  setSavingConsent(false);
                }
              }}
              className="w-full py-3.5 rounded-2xl bg-[#10B981] hover:opacity-95 disabled:opacity-40 text-[#0D1117] text-xs font-display font-extrabold active:scale-95 transition"
            >
              {savingConsent ? "..." : isAr ? "موافقة والمتابعة للتطبيق" : "Agree & Continue"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== CANCEL SUBSCRIPTION CONFIRMATION MODAL ==================== */}
      {showCancelSubModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShowCancelSubModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[28px] border p-6 space-y-4 shadow-2xl ${surface}`}>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1.5">
              <h3 className="text-base font-display font-extrabold">
                {isAr ? "تأكيد إلغاء اشتراك Plus؟" : "Cancel Plus Subscription?"}
              </h3>
              <p className={`text-xs leading-relaxed ${muted}`}>
                {isAr
                  ? "سيتم تحويل حسابك فوراً إلى الباقة المجانية (Free) وإيقاف ميزات الذكاء الاصطناعي. يرجى العلم بأن المبالغ المدفوعة لا تُرد بأي حال من الأحوال وفقاً لسياسة الاستخدام."
                  : "Your account will immediately revert to Free and AI features will be locked. All paid fees are strictly non-refundable."}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                disabled={cancellingSub}
                onClick={async () => {
                  setCancellingSub(true);
                  try {
                    const res = await fetch("/api/subscription/cancel", { method: "POST" });
                    if (res.ok) {
                      setShowCancelSubModal(false);
                      await loadAppState(true);
                      showToast(isAr ? "تم إلغاء الاشتراك بنجاح" : "Subscription cancelled");
                    }
                  } finally {
                    setCancellingSub(false);
                  }
                }}
                className="flex-1 py-3 rounded-2xl bg-rose-600 text-white text-xs font-extrabold"
              >
                {cancellingSub ? "..." : isAr ? "نعم، إلغاء الاشتراك" : "Yes, Cancel"}
              </button>
              <button onClick={() => setShowCancelSubModal(false)} className="flex-1 py-3 rounded-2xl bg-slate-500/15 text-xs font-bold">
                {isAr ? "تراجع" : "Keep Plus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Financial Data Confirmation Modal */}
      {showResetDataModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShowResetDataModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[28px] border p-6 space-y-4 shadow-2xl ${surface}`}>
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 mx-auto flex items-center justify-center"><Trash2 className="w-6 h-6" /></div>
            <div className="text-center space-y-1.5">
              <h3 className="text-base font-display font-extrabold">{isAr ? "تأكيد مسح جميع البيانات؟" : "Wipe All Financial Data?"}</h3>
              <p className={`text-xs leading-relaxed ${muted}`}>
                {isAr
                  ? "سيتم مسح جميع المعاملات والديون والأقساط والأصول وإعادة رصيد المحفظة لصفر. سيبقى حسابك واشتراكك كما هما."
                  : "All transactions, debts, bills, and assets will be erased. Your account and plan remain intact."}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const fresh = createZeroAppData(lang);
                  fresh.settings.onboardingCompleted = true;
                  fresh.settings.theme = theme;
                  await persistData(fresh);
                  setShowResetDataModal(false);
                  showToast(isAr ? "تم مسح وتصفير جميع البيانات بنجاح" : "All data wiped cleanly");
                }}
                className="flex-1 py-3 rounded-2xl bg-rose-600 text-white text-xs font-extrabold"
              >
                {isAr ? "نعم، امسح البيانات" : "Yes, Wipe All"}
              </button>
              <button onClick={() => setShowResetDataModal(false)} className="flex-1 py-3 rounded-2xl bg-slate-500/15 text-xs font-bold">
                {isAr ? "إلغاء" : "Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Native Toast with Undo */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-3 border border-white/10">
          <span>{toast}</span>
          {undoSnapshot && (
            <button onClick={async () => { const r = undoSnapshot; setUndoSnapshot(null); setToast(""); await persistData(r); }} className="px-2.5 py-1 rounded-full bg-amber-500 text-slate-950 font-extrabold flex items-center gap-1">
              <Undo2 className="w-3 h-3" /><span>{isAr ? "تراجع" : "Undo"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
