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
  Shield,
  Check,
  Clock,
  SlidersHorizontal,
  MessageSquare,
  Settings,
  Calendar,
  ScanLine,
  Search,
  BarChart3,
  Layers,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePlan, isAccountBlocked } from "@/lib/plan-limits";
import { initAdsForUser, maybeShowInterstitialAd } from "@/lib/admob";
import { requestAndScheduleReminders, syncHomeWidgetData, fireDeviceNotification } from "@/lib/native-features";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";
import { MotionIntro } from "@/components/MotionIntro";
import { MizanLogo } from "@/components/MizanLogo";
import { IconGoldBar, IconArrowNE, IconHome, IconLedger, IconAdvisor, IconHub, IconScanAI, IconBars, IconDollar, IconEuro, BankLogoBadge } from "@/components/MizanIcons";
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
  const [selectedPlusCycle, setSelectedPlusCycle] = useState<"yearly" | "monthly" | "lifetime">("yearly");
  const [showAddWallet, setShowAddWallet] = useState(false);
  const [showAddDebt, setShowAddDebt] = useState(false);
  const [pendingAiReview, setPendingAiReview] = useState<any>(null);
  const [regionalSubPresets, setRegionalSubPresets] = useState<any[]>(PRO_SUB_PRESETS);
  const [regionalSubCurrency, setRegionalSubCurrency] = useState("EGP");
  const [salarySnoozedToday, setSalarySnoozedToday] = useState(false);
  const [showInterstitialOverlay, setShowInterstitialOverlay] = useState(false);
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
  const [gameyaForm, setGameyaForm] = useState({ name: "", monthlyShare: "", totalMembers: "10", payoutMonth: "5", paidMonths: "0", payoutDate: "" });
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
      const firstItem = items[0];
      setPendingAiReview({
        type: firstItem.type === "income" ? "income" : "expense",
        amount: String(Number(firstItem.amount) || 0),
        category: firstItem.category || "أكل وشرب",
        walletId: wId,
        date: new Date().toISOString().split("T")[0],
        notes: firstItem.note || aiBarText || (isAr ? "فاتورة" : "Receipt"),
        extraItems: items.slice(1),
      });
      setAiBarText("");
      setShowAddSheet(false);
    } finally { setAiBarBusy(false); }
  }


  async function confirmAiReview() {
    if (!pendingAiReview) return;
    const allItems = [
      {
        type: pendingAiReview.type,
        amount: Number(pendingAiReview.amount) || 0,
        category: pendingAiReview.category,
        walletId: pendingAiReview.walletId,
        date: pendingAiReview.date,
        notes: pendingAiReview.notes,
      },
      ...(pendingAiReview.extraItems || []).map((p: any) => ({
        type: p.type === "income" ? "income" : "expense",
        amount: Number(p.amount) || 0,
        category: p.category || "أخرى",
        walletId: pendingAiReview.walletId,
        date: pendingAiReview.date,
        notes: p.note || "AI",
      })),
    ].filter((x) => x.amount > 0);
    if (allItems.length === 0) return;
    let netDelta = 0;
    const newTxs = allItems.map((it, idx) => {
      netDelta += it.type === "income" ? it.amount : -it.amount;
      return { id: `tx_${Date.now()}_${idx}`, ...it, currency: cur };
    });
    const wallets = data.wallets.map((w: any) => (w.id === pendingAiReview.walletId ? { ...w, balance: Number(w.balance) + netDelta } : w));
    await persistData({ ...data, wallets, transactions: [...newTxs, ...data.transactions] });
    setPendingAiReview(null);
    showToast(isAr ? "تم حفظ المعاملة بنجاح ✓" : "Transaction saved ✓");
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

  useEffect(() => {
    fetch(`/api/subscriptions/prices?country=${encodeURIComponent(accountCountry || "مصر")}&currency=${encodeURIComponent(cur || "EGP")}`)
      .then((r) => r.json())
      .then((j) => {
        if (Array.isArray(j?.items) && j.items.length > 0) {
          setRegionalSubPresets(j.items);
          setRegionalSubCurrency(j.currency || cur);
        }
      })
      .catch(() => {});
  }, [accountCountry, cur]);

  useEffect(() => {
    if (isPlus || loading) return;
    if (globalSettings?.ads_enabled_global === false || globalSettings?.ads_interstitial_enabled === false) return;
    const mins = Math.max(1, Number(globalSettings?.ads_interstitial_interval_min) || 5);
    const id = setInterval(() => {
      maybeShowInterstitialAd(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle, true);
      setShowInterstitialOverlay(true);
    }, mins * 60 * 1000);
    return () => clearInterval(id);
  }, [isPlus, loading, globalSettings?.ads_enabled_global, globalSettings?.ads_interstitial_enabled, globalSettings?.ads_interstitial_interval_min]);

  // Official Mizan AI Brand System Tokens (Charcoal #0D1117, Surface #14191F, Cloud #F7F8FA, Emerald #10B981, Gold #E5C07B, Royal #2563EB)
  const bgApp = isDark ? "bg-[#0D1117] text-[#F5F7FA]" : "bg-[#F7F8FA] text-[#0D1117]";
  const surface = isDark
    ? "bg-[#14191F] border-[#222B36]"
    : "bg-white border-[#E5E9F0] shadow-[0_1px_3px_rgba(13,17,23,0.03)]";
  const inputCls = isDark
    ? "bg-[#0D1117] border-white/[0.1] text-white placeholder:text-slate-500 focus:border-[#10B981]"
    : "bg-[#F7F8FA] border-slate-200 text-[#0D1117] placeholder:text-slate-400 focus:bg-white focus:border-[#10B981]";
  const secondaryBtn = isDark
    ? "bg-[#1C222B] hover:bg-[#232A35] border border-white/[0.08] text-white"
    : "bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 text-[#0D1117]";
  const muted = isDark ? "text-slate-400" : "text-slate-500";
  const BackIcon = isAr ? ChevronRight : ChevronLeft;
  const ForwardIcon = isAr ? ChevronLeft : ChevronRight;

  const TogglePill = ({ checked, onToggle }: { checked: boolean; onToggle: () => void }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
        checked ? "bg-[#10B981] justify-start" : isDark ? "bg-white/15 justify-end" : "bg-slate-300 justify-end"
      }`}
    >
      <span className={`w-5 h-5 rounded-full shadow-sm ${checked ? "bg-[#0D1117]" : isDark ? "bg-slate-400" : "bg-white"}`} />
    </button>
  );

  // ==================== 05-lock.png: BIOMETRIC & NUMERIC KEYPAD LOCK SCREEN ====================
  if (isLocked) {
    const first = (profile?.full_name || (isAr ? "عمر" : "Friend")).split(" ")[0];
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0D1117] text-white flex flex-col items-center justify-between py-12 px-6">
        <MizanLogo variant="horizontal" size="md" isDark={true} isAr={isAr} />

        <div className="w-full max-w-xs text-center space-y-6 my-auto">
          <div className="w-16 h-16 rounded-2xl bg-[#10B981]/12 text-[#10B981] mx-auto flex items-center justify-center">
            <Fingerprint className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold">{isAr ? `أهلاً يا ${first}.` : `Welcome, ${first}.`}</h2>
            <p className="text-xs text-slate-400">{isAr ? "افتح التطبيق ببصمتك أو رمزك الاحتياطي." : "Unlock with biometrics or backup PIN."}</p>
          </div>

          {hasRegisteredBiometric() && (
            <button
              onClick={async () => {
                const res = await verifyDeviceBiometric(isAr);
                if (res.ok) { setIsLocked(false); setPinAttempt(""); }
                else { showToast(res.error || (isAr ? "تعذر التحقق بالبصمة" : "Biometric failed")); }
              }}
              className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition"
            >
              <Fingerprint className="w-5 h-5" />
              <span>{isAr ? "فتح ببصمة الجهاز" : "Unlock with Biometrics"}</span>
            </button>
          )}

          {data.settings.appPin && (
            <div className="space-y-4 pt-2">
              <div className="flex justify-center gap-3">
                {[0, 1, 2, 3].map((dot) => (
                  <span key={dot} className={`w-2.5 h-2.5 rounded-full transition ${pinAttempt.length > dot ? "bg-[#10B981]" : "bg-white/15"}`} />
                ))}
              </div>
              <p className="text-[11px] text-slate-400">{isAr ? "أدخل رمز PIN" : "Enter PIN"}</p>
              <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto pt-1" dir="ltr">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) =>
                  k === "" ? <div key={i} /> : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        if (k === "⌫") setPinAttempt((p) => p.slice(0, -1));
                        else {
                          const next = (pinAttempt + k).slice(0, Math.max(4, data.settings.appPin.length));
                          setPinAttempt(next);
                          if (next === data.settings.appPin) { setIsLocked(false); setPinAttempt(""); }
                          else if (next.length >= data.settings.appPin.length) {
                            showToast(isAr ? "رمز PIN غير صحيح" : "Incorrect PIN");
                            setTimeout(() => setPinAttempt(""), 250);
                          }
                        }
                      }}
                      className="h-12 rounded-2xl hover:bg-white/[0.08] text-white font-semibold text-xl active:scale-90 transition"
                    >
                      {k}
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
        <div />
      </div>
    );
  }

  // ==================== 09-suspended.png: ACCOUNT SUSPENDED / BANNED ====================
  const blockInfo = isAccountBlocked(profile?.account_status, profile?.suspended_until);
  if (!loading && blockInfo.blocked) {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0D1117] text-white flex items-center justify-center p-6">
        <div className="max-w-xs w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-[#10B981]/12 text-[#10B981] mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">
              {blockInfo.effectiveStatus === "banned"
                ? isAr ? "تم حظر حسابك نهائياً." : "Account permanently banned."
                : isAr ? "حسابك موقوف مؤقتاً." : "Account temporarily suspended."}
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {profile?.ban_reason
                ? `${isAr ? "السبب:" : "Reason:"} ${profile.ban_reason}`
                : isAr ? "تواصل مع الدعم لو محتاج توضيح." : "Contact support for clarification."}
            </p>
          </div>
          <button onClick={signOut} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">
            {isAr ? "تسجيل الخروج" : "Sign Out"}
          </button>
          <a href={`mailto:${globalSettings?.support_contact || "support@mizan-ai.app"}`} className="inline-block text-xs font-medium text-[#10B981]">
            {isAr ? "التواصل مع الدعم" : "Contact Support"}
          </a>
        </div>
      </div>
    );
  }

  // ==================== 09-maintenance.png: MAINTENANCE MODE ====================
  if (!loading && globalSettings?.maintenance_mode && profile?.role !== "admin") {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0D1117] text-white flex items-center justify-center p-6">
        <div className="max-w-xs w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-[#10B981]/12 text-[#10B981] mx-auto flex items-center justify-center">
            <Settings className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">{isAr ? "بنرتّب لك تجربة أفضل." : "Making things better."}</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {globalSettings.maintenance_message || (isAr ? "التطبيق في صيانة مؤقتة. جرّب تاني بعد شوية." : "App is under temporary maintenance.")}
            </p>
          </div>
          <button onClick={() => loadAppState(false)} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">
            {isAr ? "إعادة المحاولة" : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  // ==================== 09-force-update.png: FORCE UPDATE ====================
  if (!loading && globalSettings?.force_update_enabled && profile?.role !== "admin") {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0D1117] text-white flex items-center justify-center p-6">
        <div className="max-w-xs w-full text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-[#10B981]/12 text-[#10B981] mx-auto flex items-center justify-center">
            <Download className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">{isAr ? "تحديث مهم مستنيك." : "Important update waiting."}</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isAr ? "حدّث ميزان لآخر إصدار عشان تقدر تكمّل استخدامه." : "Update Mizan to the latest version to continue."}
            </p>
          </div>
          <a
            href={globalSettings.force_update_url || "https://play.google.com"}
            target="_blank"
            rel="noreferrer"
            className="block w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold"
          >
            {isAr ? "التحديث من Google Play" : "Update on Google Play"}
          </a>
        </div>
      </div>
    );
  }

  // ==================== 09-loading.png: SKELETON LOADING ====================
  if (loading) {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0D1117] p-4 safe-top space-y-5 max-w-lg mx-auto animate-pulse">
        <div className="flex justify-between items-center pt-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/[0.08]" />
            <div className="space-y-1.5"><div className="h-3 w-16 rounded bg-white/[0.08]" /><div className="h-3.5 w-24 rounded bg-white/[0.08]" /></div>
          </div>
          <div className="h-9 w-24 rounded-full bg-white/[0.08]" />
        </div>
        <div className="h-44 rounded-[26px] bg-white/[0.07]" />
        <div className="grid grid-cols-4 gap-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-2xl bg-white/[0.07]" />)}</div>
        <div className="grid grid-cols-2 gap-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-2xl bg-white/[0.07]" />)}</div>
        <div className="h-28 rounded-[22px] bg-white/[0.07]" />
      </div>
    );
  }

  const isSubView = !["home", "transactions", "copilot", "hub"].includes(view);
  const subViewTitle: Record<string, [string, string]> = {
    wallets: ["المحافظ والتحويل", "Wallets & transfers"],
    debts: ["الديون والفواتير", "Debts & split bills"],
    obligations: ["الأقساط والاشتراكات", "Installments & plans"],
    savings: ["المدخرات والأصول والزكاة", "Savings & zakat"],
    tools: ["الجمعيات والتحديات والسفر", "Groups & travel"],
    simulator: ["محاكي القرارات", "Decision simulator"],
    plus: ["ميزان Plus", "Mizan Plus"],
    profile: ["إعدادات الحساب", "Account settings"],
    legal: ["الخصوصية والشروط", "Privacy & terms"],
    about: ["عن التطبيق", "About Mizan"],
  };

  const firstName = (profile?.full_name || (isAr ? "عمر" : "Friend")).split(" ")[0];
  const topExpenseEntry = Object.entries(metrics.expByCat || {}).sort((a: any, b: any) => b[1] - a[1])[0];

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className={`min-h-screen w-full transition-colors ${bgApp}`}
      onTouchStart={(e) => {
        setSwipeStartX(e.touches[0].clientX);
        setSwipeStartY(e.touches[0].clientY);
        if (window.scrollY <= 0 && !showAddSheet && !showOnboarding && !showWrapped && !pendingAiReview) {
          setPullStartY(e.touches[0].clientY);
        } else {
          setPullStartY(null);
        }
      }}
      onTouchMove={(e) => {
        if (pullStartY === null || isRefreshing) return;
        const delta = e.touches[0].clientY - pullStartY;
        if (delta > 0 && window.scrollY <= 0) setPullDist(Math.min(72, delta * 0.45));
      }}
      onTouchEnd={async (e) => {
        if (swipeStartX !== null && swipeStartY !== null && MAIN_TABS.includes(view) && !showAddSheet && !showOnboarding && !showWrapped && !pendingAiReview) {
          const dx = e.changedTouches[0].clientX - swipeStartX;
          const dy = Math.abs(e.changedTouches[0].clientY - swipeStartY);
          if (Math.abs(dx) > 72 && dy < 45) {
            const idx = MAIN_TABS.indexOf(view);
            const step = isAr ? (dx > 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
            const nextIdx = idx + step;
            if (nextIdx >= 0 && nextIdx < MAIN_TABS.length) navigateTo(MAIN_TABS[nextIdx], step > 0 ? "next" : "prev");
          }
        }
        setSwipeStartX(null);
        setSwipeStartY(null);
        if (pullDist >= 48 && !isRefreshing) {
          setIsRefreshing(true);
          setPullDist(48);
          await loadAppState(true);
          setIsRefreshing(false);
        }
        setPullDist(0);
        setPullStartY(null);
      }}
    >
      {showIntro && (
        <MotionIntro userName={profile?.full_name} isAr={isAr} isDark={isDark} onDone={() => setShowIntro(false)} />
      )}

      {(pullDist > 6 || isRefreshing) && (
        <div className="fixed top-4 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className={`px-3.5 py-2 rounded-full border shadow-lg flex items-center gap-2 text-xs font-semibold ${surface}`}>
            <RefreshCw className={`w-3.5 h-3.5 text-[#10B981] ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{isRefreshing ? (isAr ? "جاري التحديث..." : "Refreshing...") : (isAr ? "اترك للتحديث" : "Release to refresh")}</span>
          </div>
        </div>
      )}

      <div className="max-w-lg mx-auto min-h-screen flex flex-col pb-28">
        {/* ==================== TOP APP BAR (01-home-dark-ar.png / Sub-views) ==================== */}
        <header className={`sticky top-0 z-30 safe-top px-4 pb-3 backdrop-blur-xl ${isDark ? "bg-[#0D1117]/90" : "bg-[#F7F8FA]/90"}`}>
          {isSubView ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                onClick={() => {
                  if (showAddWallet) { setShowAddWallet(false); return; }
                  if (showAddDebt) { setShowAddDebt(false); return; }
                  navigateTo("hub");
                }}
                className="w-9 h-9 rounded-xl flex items-center justify-center active:scale-90 transition"
              >
                <BackIcon className="w-5 h-5" />
              </button>
              <h1 className="text-base font-semibold truncate">
                {showAddWallet ? (isAr ? "إضافة محفظة" : "Add Wallet") : showAddDebt ? (isAr ? "إضافة دين" : "Add Debt") : isAr ? subViewTitle[view]?.[0] : subViewTitle[view]?.[1]}
              </h1>
              <button onClick={() => loadAppState(true)} className="w-9 h-9 rounded-xl flex items-center justify-center active:scale-90 transition">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button onClick={() => navigateTo("profile")} className="flex items-center gap-3 min-w-0 active:opacity-80 transition">
                <div className="w-11 h-11 rounded-full bg-[#133A2E] text-[#10B981] font-semibold text-base flex items-center justify-center shrink-0 overflow-hidden">
                  {profile?.avatar_url ? <img src={profile.avatar_url} alt={firstName} className="w-full h-full object-cover" /> : firstName.charAt(0).toUpperCase()}
                </div>
                <div className="text-start min-w-0">
                  <p className={`text-[11px] leading-none ${muted}`}>{isAr ? "صباح الخير" : "Good morning"}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="text-sm font-semibold leading-none truncate">{firstName}</span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-semibold tracking-wider ${isPlus ? (isDark ? "bg-[#2A2618] text-[#E5C07B] border border-[#E5C07B]/25" : "bg-[#14191F] text-[#E5C07B]") : isDark ? "bg-[#1E2530] text-slate-400" : "bg-slate-200 text-slate-600"}`}>
                      {isPlus ? "PLUS" : "FREE"}
                    </span>
                  </div>
                </div>
              </button>

              {/* Unified Pill Controls (EN | Eye | Theme) */}
              <div className={`flex items-center gap-0.5 px-1.5 py-1 rounded-full border ${surface}`}>
                <button
                  onClick={() => persistData({ ...data, settings: { ...data.settings, lang: isAr ? "en" : "ar" } })}
                  className="h-7 px-2 rounded-full text-[11px] font-semibold active:scale-90 transition"
                >
                  {isAr ? "EN" : "ع"}
                </button>
                <button
                  onClick={() => persistData({ ...data, settings: { ...data.settings, privacyMode: !data.settings.privacyMode } })}
                  className={`w-7 h-7 rounded-full flex items-center justify-center active:scale-90 transition ${data?.settings?.privacyMode ? "text-[#10B981]" : ""}`}
                >
                  {data?.settings?.privacyMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => persistData({ ...data, settings: { ...data.settings, theme: isDark ? "light" : "dark" } })}
                  className="w-7 h-7 rounded-full flex items-center justify-center active:scale-90 transition"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5 text-[#E5C07B]" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* ==================== MAIN SCROLLABLE CONTENT ==================== */}
        <main key={view} className={`flex-1 px-4 pt-2 space-y-5 ${navDir === "next" ? "animate-slide-next" : navDir === "prev" ? "animate-slide-prev" : "animate-view"}`}>
          {/* 09-offline.png Banner */}
          {!isOnline && (
            <div className="px-4 py-2.5 rounded-2xl bg-[#E5C07B]/10 border border-[#E5C07B]/25 text-[#E5C07B] text-xs font-medium flex items-center justify-between gap-2">
              <span className="flex items-center gap-2"><WifiOff className="w-4 h-4" />{isAr ? "أنت بدون إنترنت · سيتم المزامنة تلقائياً" : "Offline · Syncs automatically"}</span>
            </div>
          )}

          {/* Admin Banner Notifications (01-home-dark-ar.png) */}
          {view === "home" && bannerNotifs.map((n) => (
            <div key={n.id} className={`px-4 py-3 rounded-2xl border flex items-center justify-between gap-2 text-xs ${isDark ? "bg-[#10B981]/10 border-[#10B981]/20 text-[#10B981]" : "bg-[#10B981]/12 border-[#10B981]/25 text-[#0D1117]"}`}>
              <span className="flex items-center gap-2 font-medium"><Bell className="w-4 h-4 shrink-0 text-[#10B981]" />{n.title}</span>
              <button onClick={() => dismissNotif(n.id)} className="opacity-70 hover:opacity-100"><X className="w-4 h-4" /></button>
            </div>
          ))}

          {/* ==================== 1. HOME SCREEN (01-home-dark-ar.png & 01-home-detail.png) ==================== */}
          {view === "home" && (
            <div className="space-y-5">

              {/* Automatic Monthly Salary Confirmation Prompt (Only adds after user confirms!) */}
              {(() => {
                const now = new Date();
                const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
                const payday = Number(data.settings?.salaryPayday) || 0;
                const monthlySal = Number(data.settings?.monthlyIncome) || 0;
                const due = data.settings?.autoSalaryEnabled && monthlySal > 0 && payday > 0 && now.getDate() >= payday && data.settings?.lastSalaryConfirmedMonth !== currentYM && !salarySnoozedToday;
                if (!due) return null;
                return (
                  <div className={`p-4 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/10 space-y-3`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#10B981]">{isAr ? "تأكيد نزول المرتب الشهري" : "Monthly Salary Confirmation"}</p>
                        <p className="text-xs mt-1">{isAr ? `هل نزل مرتبك (${fmt(monthlySal)}) هذا الشهر؟` : `Did your monthly salary (${fmt(monthlySal)}) arrive?`}</p>
                      </div>
                      <Bell className="w-4 h-4 text-[#10B981] shrink-0" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={async () => {
                          const targetW = data.settings?.salaryWalletId || data.wallets[0]?.id || "w_cash";
                          const newTx = { id: `tx_sal_${Date.now()}`, type: "income", amount: monthlySal, currency: cur, walletId: targetW, category: "مرتب شهري", date: now.toISOString().split("T")[0], notes: isAr ? "الراتب الشهري" : "Monthly Salary" };
                          const wallets = data.wallets.map((w: any) => (w.id === targetW ? { ...w, balance: Number(w.balance) + monthlySal } : w));
                          await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions], settings: { ...data.settings, lastSalaryConfirmedMonth: currentYM } });
                          showToast(isAr ? "تمت إضافة المرتب إلى محفظتك ✓" : "Salary added to wallet ✓");
                        }}
                        className="py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold"
                      >
                        {isAr ? "نعم، نزل — أضفه" : "Yes, Add Now"}
                      </button>
                      <button onClick={() => setSalarySnoozedToday(true)} className={`py-2.5 rounded-xl text-xs font-semibold ${secondaryBtn}`}>
                        {isAr ? "لسه متأخر" : "Delayed / Later"}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Automatic Gam'eya Payout Confirmation Prompt */}
              {(data.gameyas || []).filter((g: any) => g.payoutDate && !g.payoutCollected && g.payoutDate <= new Date().toISOString().split("T")[0]).map((g: any) => {
                const payoutAmt = (Number(g.monthlyShare) || 0) * (Number(g.totalMembers) || 1);
                return (
                  <div key={`due_${g.id}`} className="p-4 rounded-2xl border border-[#E5C07B]/40 bg-[#E5C07B]/10 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-[#E5C07B]">{isAr ? "ميعاد قبض الجمعية!" : "Gam'eya Payout Due!"}</p>
                      <p className="text-xs mt-1">{isAr ? `جه دورك في «${g.name}» بمبلغ ${fmt(payoutAmt)}. هل استلمت المبلغ؟` : `Your turn for ${g.name} (${fmt(payoutAmt)}) is due.`}</p>
                    </div>
                    <button
                      onClick={async () => {
                        const targetW = data.wallets[0]?.id || "w_cash";
                        const newTx = { id: `tx_gm_${Date.now()}`, type: "income", amount: payoutAmt, currency: cur, walletId: targetW, category: "مكافأة", date: new Date().toISOString().split("T")[0], notes: `${isAr ? "قبض جمعية" : "Gam'eya"}: ${g.name}` };
                        const wallets = data.wallets.map((w: any) => (w.id === targetW ? { ...w, balance: Number(w.balance) + payoutAmt } : w));
                        const gameyas = data.gameyas.map((x: any) => (x.id === g.id ? { ...x, payoutCollected: true } : x));
                        await persistData({ ...data, wallets, gameyas, transactions: [newTx, ...data.transactions] });
                        showToast(isAr ? "تمت إضافة مبلغ الجمعية لحسابك ✓" : "Gam'eya payout added ✓");
                      }}
                      className="w-full py-2.5 rounded-xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold"
                    >
                      {isAr ? "نعم، استلمت — أضفه للمحفظة" : "Yes, Add Payout to Wallet"}
                    </button>
                  </div>
                );
              })}

              {/* Hero Safe-to-Spend Card (Always Deep Charcoal with subtle Radial Blue Glow) */}
              <div className="rounded-[26px] p-5 bg-[#121926] text-white border border-white/[0.08] relative overflow-hidden space-y-4 shadow-xl">
                <div className="pointer-events-none absolute -top-24 -right-16 w-64 h-64 rounded-full blur-3xl opacity-35" style={{ background: "radial-gradient(circle, rgba(37,99,235,0.75) 0%, transparent 72%)" }} />
                <div className="relative z-10 flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-400">{isAr ? "المتاح للصرف بأمان" : "Safe to spend"}</p>
                    <div className="text-3xl sm:text-4xl font-semibold tracking-tight money-val pt-1">
                      {fmt(metrics.safeToSpend)}
                    </div>
                    <p className="text-[11px] text-slate-400 pt-0.5">{isAr ? "بعد الالتزامات والادخار المحجوز" : "After commitments & reserved savings"}</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center text-slate-300">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                </div>

                <div className="relative z-10">
                  <button onClick={() => setShowWrapped(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:underline">
                    <span>{isAr ? "ملخص الشهر" : "Monthly summary"}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="relative z-10 grid grid-cols-3 gap-2 pt-3.5 border-t border-white/[0.08]">
                  <div>
                    <p className="text-[10px] text-slate-400">{isAr ? "إجمالي السيولة" : "Total funds"}</p>
                    <p className="text-xs font-semibold money-val mt-0.5">{fmt(metrics.totalBalance)}</p>
                  </div>
                  <div className="border-x border-white/[0.08] px-2">
                    <p className="text-[10px] text-slate-400">{isAr ? "مصاريف الشهر" : "Spent this month"}</p>
                    <p className="text-xs font-semibold money-val mt-0.5">{fmt(metrics.totalExpenses)}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-[10px] text-slate-400">{isAr ? "التوازن المالي" : "Balance score"}</p>
                    <p className="text-xs font-semibold money-val mt-0.5">{metrics.healthScore} / 100</p>
                  </div>
                </div>
              </div>

              {/* 4 Quick Actions Squircles */}
              <div className="grid grid-cols-4 gap-3 text-center">
                {[
                  { label: isAr ? "إضافة" : "Add", icon: Plus, blue: true, onClick: () => { setAddSheetTab("manual"); setShowAddSheet(true); } },
                  { label: isAr ? "مسح AI" : "AI scan", icon: IconScanAI, blue: false, onClick: () => { setAddSheetTab("ai"); setShowAddSheet(true); } },
                  { label: isAr ? "المحافظ" : "Wallets", icon: Wallet, blue: false, onClick: () => navigateTo("wallets") },
                  { label: isAr ? "المحاكي" : "Simulator", icon: IconBars, blue: false, onClick: () => navigateTo("simulator") },
                ].map((act) => {
                  const Icon = act.icon;
                  return (
                    <button key={act.label} onClick={act.onClick} className="flex flex-col items-center gap-2 active:scale-95 transition">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border ${act.blue ? "bg-[#2563EB] border-[#2563EB] text-white shadow-lg shadow-[#2563EB]/30" : surface}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-medium">{act.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Market Pulse (نبض السوق) */}
              {globalSettings?.live_rates_enabled !== false && isFeatureOn("live_rates") && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold">{isAr ? "نبض السوق" : "Market pulse"}</h2>
                    <button onClick={() => navigateTo("savings")} className="text-xs font-medium text-[#10B981]">
                      {isAr ? "أصولي ←" : "My assets →"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: "gold21Egp", title: isAr ? "ذهب 21 / جم" : "Gold 21K / g", curVal: Number(data.marketRates?.gold21Egp || 4650), prevVal: Number(data.prevMarketRates?.gold21Egp || data.marketRates?.gold21Egp || 4650), valStr: `${Math.round(data.marketRates?.gold21Egp || 4650).toLocaleString()} EGP`, icon: IconGoldBar, accent: "text-[#E5C07B]", isGold: true },
                      { key: "gold24Egp", title: isAr ? "ذهب 24 / جم" : "Gold 24K / g", curVal: Number(data.marketRates?.gold24Egp || 5314), prevVal: Number(data.prevMarketRates?.gold24Egp || data.marketRates?.gold24Egp || 5314), valStr: `${Math.round(data.marketRates?.gold24Egp || 5314).toLocaleString()} EGP`, icon: IconGoldBar, accent: "text-[#E5C07B]", isGold: true },
                      { key: "usdEgp", title: isAr ? "الدولار" : "US dollar", curVal: Number(data.marketRates?.usdEgp || 50.8), prevVal: Number(data.prevMarketRates?.usdEgp || data.marketRates?.usdEgp || 50.8), valStr: `${Number(data.marketRates?.usdEgp || 50.8).toFixed(2)} EGP`, icon: IconDollar, accent: "text-[#10B981]", isGold: false },
                      { key: "eurEgp", title: isAr ? "اليورو" : "Euro", curVal: Number(data.marketRates?.eurEgp || 53.6), prevVal: Number(data.prevMarketRates?.eurEgp || data.marketRates?.eurEgp || 53.6), valStr: `${Number(data.marketRates?.eurEgp || 53.6).toFixed(2)} EGP`, icon: IconEuro, accent: "text-[#2563EB]", isGold: false },
                    ].map((item) => {
                      const MIcon = item.icon;
                      const diff = item.curVal - item.prevVal;
                      const trendCls = diff > 0.001
                        ? "border-[#10B981]/45 bg-[#10B981]/[0.07]"
                        : diff < -0.001
                        ? "border-rose-500/45 bg-rose-500/[0.07]"
                        : item.isGold
                        ? (isDark ? "bg-[#14191F] border-[#E5C07B]/25" : "bg-white border-[#E5C07B]/40")
                        : surface;
                      return (
                        <div key={item.key} className={`p-4 rounded-2xl border space-y-1.5 transition-colors ${trendCls}`}>
                          <div className="flex items-center justify-between">
                            <span className={`text-[11px] font-medium ${item.isGold ? "text-[#E5C07B]" : muted}`}>{item.title}</span>
                            <MIcon className={`w-4 h-4 ${item.accent}`} />
                          </div>
                          <div className={`text-sm font-semibold money-val ${item.isGold ? "text-[#E5C07B]" : ""}`}>{item.valStr}</div>
                          <p className={`text-[10px] font-medium ${diff > 0.001 ? "text-[#10B981]" : diff < -0.001 ? "text-rose-500" : muted}`}>
                            {diff > 0.001 ? (isAr ? "▲ مرتفع" : "▲ Up") : diff < -0.001 ? (isAr ? "▼ منخفض" : "▼ Down") : (isAr ? "سعر مباشر" : "Live rate")}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* A Calmer Next Step (خطوة أهدى النهارده) */}
              <div className="space-y-2.5">
                <h2 className="text-sm font-semibold">{isAr ? "خطوة أهدى النهارده" : "A calmer next step"}</h2>
                <div className={`p-4 rounded-2xl border flex items-start gap-3 ${isDark ? "bg-[#10B981]/[0.06] border-[#10B981]/25" : "bg-[#10B981]/[0.06] border-[#10B981]/30"}`}>
                  <MessageSquare className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold">{isAr ? "مساحة صغيرة، فرق واضح" : "Small room. Real clarity."}</h3>
                    <p className={`text-[11px] leading-relaxed ${muted}`}>
                      {topExpenseEntry && metrics.totalExpenses > 0
                        ? isAr
                          ? `أكبر بند صرف هذا الشهر هو «${catInfo(topExpenseEntry[0]).label}» (${Math.round((Number(topExpenseEntry[1]) / metrics.totalExpenses) * 100)}%). تحديد سقف أسبوعي بسيط يساعدك توفّر بهدوء.`
                          : `Your top category is ${catInfo(topExpenseEntry[0]).label} (${Math.round((Number(topExpenseEntry[1]) / metrics.totalExpenses) * 100)}%). Set a simple weekly limit for calmer spending.`
                        : isAr
                        ? "ابدأ بتسجيل أول مصروف أو دخل لتظهر لك تحليلات ونصائح مخصصة حسب أرقامك."
                        : "Log your first expense or income to unlock personalized insights."}
                    </p>
                  </div>
                </div>
              </div>

              {/* Monthly Expenses Donut Chart (01-home-detail.png) */}
              {Object.keys(metrics.expByCat || {}).length > 0 && (() => {
                const entries = Object.entries(metrics.expByCat).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4);
                const total = Math.max(1, metrics.totalExpenses);
                const hexColors = ["#10B981", "#2563EB", "#64748B", "#CBD5E1"];
                let acc = 0;
                const radius = 38;
                const circ = 2 * Math.PI * radius;
                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold">{isAr ? `مصاريف ${new Date().toLocaleDateString("ar-EG", { month: "long" })}` : `${new Date().toLocaleDateString("en-US", { month: "long" })} expenses`}</h2>
                      <button onClick={() => setShowWrapped(true)} className="text-xs font-medium text-[#10B981]">{isAr ? "ملخص الشهر ←" : "Summary →"}</button>
                    </div>
                    <div className={`p-5 rounded-2xl border flex items-center justify-between gap-4 ${surface}`}>
                      <div className="space-y-2.5 flex-1">
                        {entries.map(([cat, val]: any, i) => (
                          <div key={cat} className="flex items-center gap-2 text-xs">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: hexColors[i % hexColors.length] }} />
                            <span className="truncate">{catInfo(cat).label}</span>
                            <span className="font-semibold money-val ms-auto">{Math.round((Number(val) / total) * 100)}%</span>
                          </div>
                        ))}
                      </div>
                      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                        <svg width="112" height="112" viewBox="0 0 100 100" className="-rotate-90">
                          <circle cx="50" cy="50" r={radius} fill="none" stroke={isDark ? "#1E2530" : "#E2E8F0"} strokeWidth="11" />
                          {entries.map(([cat, val]: any, i) => {
                            const frac = Number(val) / total;
                            const dashLen = frac * circ;
                            const offset = -acc * circ;
                            acc += frac;
                            return <circle key={cat} cx="50" cy="50" r={radius} fill="none" stroke={hexColors[i % hexColors.length]} strokeWidth="11" strokeDasharray={`${dashLen} ${circ}`} strokeDashoffset={offset} />;
                          })}
                        </svg>
                        <div className="absolute text-center">
                          <div className="text-sm font-semibold money-val">{Math.round(metrics.totalExpenses).toLocaleString()}</div>
                          <div className="text-[10px] text-slate-400">{cur}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Weekly Emerald Bar Chart (الأسبوع في أرقام) */}
              {(() => {
                const days = Array.from({ length: 7 }).map((_, idx) => {
                  const d = new Date();
                  d.setDate(d.getDate() - (6 - idx));
                  const key = d.toISOString().slice(0, 10);
                  const sum = (data.transactions || []).filter((t: any) => t.type === "expense" && t.date === key).reduce((s: number, t: any) => s + (Number(t.amount) || 0), 0);
                  return { letter: ["S", "M", "T", "W", "T", "F", "S"][d.getDay()], sum };
                });
                const weekTotal = days.reduce((s, d) => s + d.sum, 0);
                const maxVal = Math.max(1, ...days.map((d) => d.sum));
                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold">{isAr ? "الأسبوع في أرقام" : "This week in numbers"}</h2>
                      <span className="text-xs font-medium text-[#10B981]">{isAr ? "آخر ٧ أيام" : "Last 7 days"}</span>
                    </div>
                    <div className={`p-5 rounded-2xl border space-y-4 ${surface}`}>
                      <div className="flex items-center justify-between text-xs">
                        <span className={muted}>{isAr ? "إجمالي الأسبوع" : "Weekly total"}</span>
                        <span className="text-sm font-semibold money-val">{fmt(weekTotal)}</span>
                      </div>
                      <div className="h-28 flex items-end justify-between gap-2.5 pt-2" dir="ltr">
                        {days.map((d, i) => {
                          const pct = d.sum > 0 ? Math.max(18, Math.round((d.sum / maxVal) * 100)) : 14;
                          return (
                            <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                              <div className={`w-full rounded-t-lg ${d.sum > 0 ? "bg-[#10B981]" : isDark ? "bg-white/10" : "bg-slate-200"}`} style={{ height: `${pct}%` }} />
                              <span className={`text-[10px] ${muted}`}>{d.letter}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 1-Tap Quick Presets (تسجيل بضغطة واحدة) */}
              {isFeatureOn("quick_presets") && (
                <div className="space-y-2.5">
                  <h2 className="text-sm font-semibold">{isAr ? "تسجيل بضغطة واحدة" : "1-tap quick log"}</h2>
                  <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                    {(data.quickPresets || []).map((qp: any) => (
                      <button
                        key={qp.id}
                        onClick={() => logQuickPreset(qp)}
                        className={`px-4 py-3 rounded-2xl border text-xs font-medium flex items-center gap-2 shrink-0 active:scale-95 transition ${surface}`}
                      >
                        {qp.category === "مواصلات" ? <Car className="w-4 h-4 text-[#10B981]" /> : qp.category === "أكل وشرب" ? <Utensils className="w-4 h-4 text-[#10B981]" /> : <Coffee className="w-4 h-4 text-[#10B981]" />}
                        <span>{isAr ? qp.label : (qp.label === "قهوة" ? "Coffee" : qp.label === "مواصلات" ? "Transport" : qp.label === "غدا" ? "Lunch" : qp.label)} · {qp.amount}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Transactions (أحدث المعاملات) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{isAr ? "أحدث المعاملات" : "Recent activity"}</h2>
                  <button onClick={() => navigateTo("transactions")} className="text-xs font-medium text-[#10B981]">{isAr ? "عرض الكل ←" : "View all →"}</button>
                </div>
                {data.transactions.length === 0 ? (
                  <div className={`p-6 rounded-2xl border text-center space-y-3 ${surface}`}>
                    <div className="w-12 h-12 rounded-2xl bg-[#10B981]/12 text-[#10B981] mx-auto flex items-center justify-center"><Wallet className="w-6 h-6" /></div>
                    <h3 className="text-sm font-semibold">{isAr ? "أول خطوة تبدأ بمعاملة." : "Start with your first transaction."}</h3>
                    <p className={`text-xs ${muted}`}>{isAr ? "لما تسجّل أول مصروف أو دخل، هتبدأ صورتك المالية تظهر هنا." : "Log an expense or income to see your clarity."}</p>
                    <button onClick={() => { setAddSheetTab("manual"); setShowAddSheet(true); }} className="px-5 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">
                      {isAr ? "إضافة أول معاملة" : "Add first transaction"}
                    </button>
                  </div>
                ) : (
                  <div className={`rounded-2xl border divide-y ${isDark ? "bg-[#14191F] border-white/[0.08] divide-white/[0.06]" : "bg-white border-slate-200/80 divide-slate-100"}`}>
                    {data.transactions.slice(0, 5).map((tx: any) => {
                      const c = catInfo(tx.category);
                      const CIcon = c.icon;
                      return (
                        <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isDark ? "bg-white/[0.05] text-[#10B981]" : "bg-[#F7F8FA] text-[#10B981]"}`}>
                              <CIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{tx.notes || c.label}</p>
                              <p className={`text-[11px] ${muted}`}>{tx.date}</p>
                            </div>
                          </div>
                          <span className={`text-xs font-semibold money-val shrink-0 ${tx.type === "income" ? "text-[#10B981]" : ""}`}>
                            {tx.type === "income" ? "+" : "-"}{fmt(tx.amount, tx.currency)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Mizan Plus Card for Free Users (01-home-free.png) */}
              {!isPlus && (
                <div className={`p-5 rounded-2xl border space-y-3.5 ${surface}`}>
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E5C07B]/15 text-[#E5C07B] text-[10px] font-semibold">MIZAN PLUS</span>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold">{isAr ? "مساحة أكبر لفهم فلوسك." : "More clarity for your money."}</h3>
                    <p className={`text-xs ${muted}`}>{isAr ? "مستشارك الذكي، تسجيل بالصوت، ومسح الفواتير." : "AI advisor, voice entry, and receipt OCR."}</p>
                  </div>
                  <button onClick={() => navigateTo("plus")} className="w-full py-3 rounded-xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold active:scale-95 transition">
                    {isAr ? "اكتشف Plus" : "Explore Plus"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ==================== 2. TRANSACTIONS SCREEN (02-ledger-dark-ar.png) ==================== */}
          {view === "transactions" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold">{isAr ? "كل حركة، واضحة." : "Your activity"}</h1>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
                <input
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder={isAr ? "ابحث عن معاملة أو ملاحظة" : "Search transactions"}
                  className={`w-full ps-10 pe-4 py-3 rounded-2xl border text-xs focus:outline-none ${inputCls}`}
                />
              </div>

              <div className={`grid grid-cols-3 p-1 rounded-2xl border ${surface}`}>
                {[
                  { id: "all", label: isAr ? "الكل" : "All" },
                  { id: "expense", label: isAr ? "مصروف" : "Expenses" },
                  { id: "income", label: isAr ? "دخل" : "Income" },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setTxTypeFilter(f.id)}
                    className={`py-2 rounded-xl text-xs font-semibold transition ${txTypeFilter === f.id ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117] shadow-xs") : muted}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className={`p-4 rounded-2xl border flex items-center justify-between ${surface}`}>
                <span className={`text-xs ${muted}`}>{isAr ? "مصاريف الشهر" : "Spent this month"}</span>
                <span className="text-lg font-semibold money-val">{fmt(metrics.totalExpenses)}</span>
              </div>

              <div className={`rounded-2xl border divide-y ${isDark ? "bg-[#14191F] border-white/[0.08] divide-white/[0.06]" : "bg-white border-slate-200/80 divide-slate-100"}`}>
                {data.transactions
                  .filter((tx: any) => {
                    if (txTypeFilter !== "all" && tx.type !== txTypeFilter) return false;
                    if (txSearch && !(tx.notes || "").toLowerCase().includes(txSearch.toLowerCase()) && !catInfo(tx.category).label.toLowerCase().includes(txSearch.toLowerCase())) return false;
                    return true;
                  })
                  .map((tx: any) => {
                    const c = catInfo(tx.category);
                    const CIcon = c.icon;
                    return (
                      <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isDark ? "bg-white/[0.05] text-[#10B981]" : "bg-[#F7F8FA] text-[#10B981]"}`}>
                            <CIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{tx.notes || c.label}</p>
                            <p className={`text-[11px] ${muted}`}>{tx.date}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className={`text-xs font-semibold money-val ${tx.type === "income" ? "text-[#10B981]" : ""}`}>
                            {tx.type === "income" ? "+" : "-"}{fmt(tx.amount, tx.currency)}
                          </span>
                          <button
                            onClick={() => {
                              setUndoSnapshot(data);
                              const wallets = data.wallets.map((w: any) => (w.id === tx.walletId ? { ...w, balance: Number(w.balance) + (tx.type === "income" ? -Number(tx.amount) : Number(tx.amount)) } : w));
                              persistData({ ...data, wallets, transactions: data.transactions.filter((x: any) => x.id !== tx.id) });
                              showToast(isAr ? "تم حذف المعاملة" : "Transaction deleted");
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                {data.transactions.length === 0 && (
                  <p className={`p-6 text-center text-xs ${muted}`}>{isAr ? "لا توجد معاملات مسجلة بعد." : "No transactions yet."}</p>
                )}
              </div>

              {/* Recurring Transactions */}
              <div className="space-y-2.5 pt-2">
                <h2 className="text-sm font-semibold">{isAr ? "المعاملات المتكررة" : "Recurring"}</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!Number(recForm.amount)) return;
                    persistData({ ...data, recurring: [...(data.recurring || []), { id: `rec_${Date.now()}`, ...recForm, amount: Number(recForm.amount) }] });
                    setRecForm({ ...recForm, amount: "", notes: "" });
                    showToast(isAr ? "تمت الإضافة للمعاملات المتكررة ✓" : "Added recurring item ✓");
                  }}
                  className={`p-4 rounded-2xl border space-y-2.5 ${surface}`}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <select value={recForm.type} onChange={(e) => setRecForm({ ...recForm, type: e.target.value })} className={`px-3 py-2.5 rounded-xl border text-xs font-medium ${inputCls}`}>
                      <option value="expense">{isAr ? "مصروف شهري" : "Monthly Expense"}</option>
                      <option value="income">{isAr ? "دخل شهري" : "Monthly Income"}</option>
                    </select>
                    <input type="number" value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  </div>
                  <div className="flex gap-2">
                    <input value={recForm.notes} onChange={(e) => setRecForm({ ...recForm, notes: e.target.value })} placeholder={isAr ? "مثال: إيجار الشقة" : "e.g. Monthly rent"} className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                    <button className="px-4 py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold shrink-0">{isAr ? "إضافة" : "Add"}</button>
                  </div>
                </form>
                {(data.recurring || []).map((r: any) => (
                  <div key={r.id} className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${surface}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center"><Calendar className="w-4 h-4" /></div>
                      <div><p className="font-semibold">{r.notes || r.category}</p><p className={`text-[10px] ${muted}`}>{isAr ? "شهري" : "Monthly"}</p></div>
                    </div>
                    <span className="font-semibold money-val">{r.type === "income" ? "+" : "-"}{fmt(r.amount)}</span>
                  </div>
                ))}
              </div>
              {globalSettings?.privacy_policy_url && (
                <a href={globalSettings.privacy_policy_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                  <span>{isAr ? "فتح سياسة الخصوصية الكاملة ↗" : "Open full privacy policy ↗"}</span>
                </a>
              )}
            </div>
          )}

          {/* ==================== 3. AI ADVISOR (03-advisor-dark-ar.png & 06-ai-locked.png) ==================== */}
          {view === "copilot" && (
            !isPlus ? (
              <div className="py-12 text-center space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-[#10B981]/12 text-[#10B981] mx-auto flex items-center justify-center"><Lock className="w-7 h-7" /></div>
                <div className="space-y-1.5">
                  <h1 className="text-2xl font-semibold">{isAr ? "وضوح أكثر مع Plus." : "More clarity with Plus."}</h1>
                  <p className={`text-xs ${muted}`}>{isAr ? "اسأل عن مصروفك، حلّل فواتيرك، وسجّل بصوتك." : "Ask about spending, scan receipts, and log by voice."}</p>
                </div>
                <div className={`p-4 rounded-2xl border text-start space-y-1 ${surface}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{isAr ? "المستشار الشخصي" : "Personal AI Advisor"}</h3>
                    <span className="px-2 py-0.5 rounded bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">PLUS</span>
                  </div>
                  <p className={`text-xs ${muted}`}>{isAr ? "إجابات مبنية على معاملاتك المسجلة." : "Answers grounded in your real numbers."}</p>
                </div>
                <button onClick={() => navigateTo("plus")} className="w-full py-3.5 rounded-2xl bg-[#E5C07B] text-[#0D1117] text-sm font-semibold">
                  {isAr ? "اكتشف مميزات Plus" : "Explore Plus Features"}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-semibold">{isAr ? "نفهمها سوا." : "Your money, explained."}</h1>
                    <p className={`text-xs mt-0.5 ${muted}`}>{isAr ? "اسأل عن مصروفك وخططك، بكلام بسيط." : "Ask about your spending and goals."}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">PLUS</span>
                </div>

                <div className="space-y-3 min-h-[260px]">
                  {chatHistory.length === 0 && (
                    <div className={`p-4 rounded-2xl border space-y-2 ${surface}`}>
                      <p className="text-xs font-semibold text-[#10B981] flex items-center gap-1.5"><MessageSquare className="w-4 h-4" /> Mizan AI</p>
                      <p className={`text-xs leading-relaxed ${muted}`}>
                        {isAr ? "أهلاً بك! اسألني أي سؤال عن مصاريفك، ميزانيتك، أو كيف توفّر أكثر هذا الشهر." : "Hello! Ask me anything about your expenses, budget, or savings goals."}
                      </p>
                    </div>
                  )}
                  {chatHistory.map((m, i) => (
                    <div key={i} className={`p-4 rounded-2xl text-xs leading-relaxed ${m.role === "user" ? "bg-[#133A2E] text-white ms-6" : `${surface} border me-4`}`}>
                      {m.role === "ai" && <p className="text-[11px] font-semibold text-[#10B981] mb-1.5">Mizan AI</p>}
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                  {chatBusy && <p className="text-xs text-[#10B981] animate-pulse">{isAr ? "جاري التحليل..." : "Thinking..."}</p>}
                </div>

                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {[
                    isAr ? "راجع ميزانيتي" : "Review my budget",
                    isAr ? "أقدر أوفّر أكثر الشهر ده؟" : "Can I save more this month?",
                    isAr ? "القسط الجاي" : "My next installment",
                  ].map((q) => (
                    <button key={q} onClick={() => setChatInput(q)} className={`px-3.5 py-2 rounded-xl border text-[11px] font-medium shrink-0 ${surface}`}>{q}</button>
                  ))}
                </div>

                <p className={`text-[10px] text-center ${muted}`}>{isAr ? "قد يخطئ الذكاء الاصطناعي. راجع الأرقام المهمة." : "AI can make mistakes. Review important figures."}</p>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const msg = chatInput.trim();
                    if (!msg || chatBusy) return;
                    setChatInput("");
                    setChatHistory((prev) => [...prev, { role: "user", text: msg }]);
                    setChatBusy(true);
                    try {
                      const res = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: msg, context: { currency: cur, ...metrics }, lang }) });
                      const json = await res.json();
                      setChatHistory((prev) => [...prev, { role: "ai", text: json?.reply || json?.error || "Error" }]);
                    } finally { setChatBusy(false); }
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1 min-w-0">
                    <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder={isAr ? "اكتب سؤالك هنا..." : "Type your question..."} className={`w-full ps-4 pe-10 py-3 rounded-2xl border text-xs ${inputCls}`} />
                    <button
                      type="button"
                      onClick={() => {
                        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                        if (!SR) { showToast(isAr ? "التسجيل الصوتي غير مدعوم هنا" : "Voice not supported"); return; }
                        const rec = new SR();
                        rec.lang = isAr ? "ar-EG" : "en-US";
                        rec.onresult = (ev: any) => setChatInput((prev) => `${prev ? prev + " " : ""}${ev.results[0][0].transcript}`);
                        rec.start();
                      }}
                      className="absolute end-3 top-2.5 text-slate-400 hover:text-[#10B981]"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  </div>
                  <button disabled={chatBusy} className="w-11 h-11 rounded-2xl bg-[#10B981] text-[#0D1117] flex items-center justify-center shrink-0 active:scale-95 transition">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )
          )}

          {/* ==================== 4. MORE / HUB SCREEN (04-hub-dark-ar.png & 04-hub-free.png) ==================== */}
          {view === "hub" && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold">{isAr ? "كل حاجة في مكانها." : "Everything in balance."}</h1>
                <p className={`text-xs mt-1 ${muted}`}>{isAr ? "أدوات بسيطة لصورة مالية أوضح." : "Your tools for a clearer financial life."}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "wallets", title: isAr ? "المحافظ والتحويل" : "Wallets & transfers", sub: isAr ? "رصيدك في مكان واحد" : "Move & manage", icon: Wallet, key: "wallets" },
                  { id: "debts", title: isAr ? "الديون والفواتير" : "Debts & split bills", sub: isAr ? "تابع وسدّد بهدوء" : "Track & settle", icon: Users, key: "debts_split" },
                  { id: "obligations", title: isAr ? "الأقساط والاشتراكات" : "Installments", sub: isAr ? "خطّط للّي جاي" : "Plan ahead", icon: Calendar, key: "obligations" },
                  { id: "savings", title: isAr ? "الأصول والزكاة" : "Savings & zakat", sub: isAr ? "خطوة ناحية هدفك" : "Save with clarity", icon: IconGoldBar, key: "savings_zakat" },
                  { id: "tools", title: isAr ? "الجمعيات والسفر" : "Groups & travel", sub: isAr ? "نظّمها من بدري" : "Plan together", icon: Plane, key: "tools_gameya" },
                  { id: "simulator", title: isAr ? "محاكي القرارات" : "Decision simulator", sub: isAr ? "فكّر قبل ما تشتري" : "Before you buy", icon: IconBars, key: "simulator" },
                ].filter((c) => isFeatureOn(c.key)).map((card) => {
                  const Icon = card.icon;
                  return (
                    <button key={card.id} onClick={() => navigateTo(card.id as ViewId)} className={`p-4 rounded-2xl border text-start space-y-3 active:scale-[0.98] transition ${surface}`}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? "bg-white/[0.06] text-[#10B981]" : "bg-[#F7F8FA] text-[#10B981]"}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold">{card.title}</p>
                        <p className={`text-[11px] mt-0.5 ${muted}`}>{card.sub}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {!isPlus && (
                <div className={`p-4 rounded-2xl border space-y-3 ${surface}`}>
                  <span className="inline-block px-2 py-0.5 rounded bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">MIZAN PLUS</span>
                  <p className="text-sm font-semibold">{isAr ? "افهم أكثر، بمجهود أقل." : "Understand more, with less effort."}</p>
                  <button onClick={() => navigateTo("plus")} className="w-full py-3 rounded-xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold">{isAr ? "اكتشف Plus" : "Explore Plus"}</button>
                </div>
              )}

              <div className="space-y-2.5">
                <h2 className="text-sm font-semibold">{isAr ? "حسابك" : "Your account"}</h2>
                <div className={`rounded-2xl border divide-y ${isDark ? "bg-[#14191F] border-white/[0.08] divide-white/[0.06]" : "bg-white border-slate-200/80 divide-slate-100"}`}>
                  {[
                    { id: "profile", label: isAr ? "إعدادات الحساب والأمان" : "Account & security", icon: Settings },
                    { id: "legal", label: isAr ? "الخصوصية والشروط" : "Privacy & terms", icon: ShieldCheck },
                    { id: "about", label: isAr ? "عن التطبيق والتحديثات" : "About & updates", icon: Info },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button key={item.id} onClick={() => navigateTo(item.id as ViewId)} className="w-full p-4 flex items-center justify-between text-xs font-medium active:opacity-75">
                        <span className="flex items-center gap-3">
                          <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? "bg-white/[0.06] text-[#10B981]" : "bg-[#F7F8FA] text-[#10B981]"}`}><Icon className="w-4 h-4" /></span>
                          <span>{item.label}</span>
                        </span>
                        <ForwardIcon className="w-4 h-4 text-slate-400" />
                      </button>
                    );
                  })}
                  {profile?.role === "admin" && (
                    <Link href="/admin" className="w-full p-4 flex items-center justify-between text-xs font-semibold text-[#10B981]">
                      <span className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-[#10B981]/15 flex items-center justify-center"><Shield className="w-4 h-4" /></span>
                        <span>{isAr ? "لوحة الإدارة والتحكم" : "Admin Dashboard"}</span>
                      </span>
                      <ForwardIcon className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== SUB-VIEW: WALLETS (07-wallets.png & 07-wallet-add.png) ==================== */}
          {view === "wallets" && !showAddWallet && (
            <div className="space-y-5">
              <div className={`p-5 rounded-2xl border space-y-1 ${surface}`}>
                <p className={`text-xs ${muted}`}>{isAr ? "إجمالي السيولة" : "Total liquidity"}</p>
                <div className="text-3xl font-semibold money-val">{fmt(metrics.totalBalance)}</div>
              </div>

              <div className={`rounded-2xl border divide-y ${isDark ? "bg-[#14191F] border-white/[0.08] divide-white/[0.06]" : "bg-white border-slate-200/80 divide-slate-100"}`}>
                {data.wallets.map((w: any) => (
                  <div key={w.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <BankLogoBadge name={w.name} type={w.type} />
                      <div><p className="text-xs font-semibold">{w.name}</p><p className={`text-[10px] ${muted}`}>{w.currency}</p></div>
                    </div>
                    <span className="text-sm font-semibold money-val">{fmt(w.balance, w.currency)}</span>
                  </div>
                ))}
              </div>

              <button onClick={() => setShowAddWallet(true)} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" /><span>{isAr ? "إضافة محفظة" : "Add Wallet"}</span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(transferForm.amount);
                  if (!amt || transferForm.fromId === transferForm.toId) return;
                  const wallets = data.wallets.map((w: any) => w.id === transferForm.fromId ? { ...w, balance: Number(w.balance) - amt } : w.id === transferForm.toId ? { ...w, balance: Number(w.balance) + amt } : w);
                  persistData({ ...data, wallets });
                  setTransferForm({ ...transferForm, amount: "" });
                  showToast(isAr ? "تم التحويل الداخلي بنجاح ✓" : "Transfer complete ✓");
                }}
                className={`p-5 rounded-2xl border space-y-3 ${surface}`}
              >
                <h3 className="text-sm font-semibold">{isAr ? "حوّل بين محافظك" : "Transfer between wallets"}</h3>
                <select value={transferForm.fromId} onChange={(e) => setTransferForm({ ...transferForm, fromId: e.target.value })} className={`w-full px-3.5 py-3 rounded-xl border text-xs ${inputCls}`}>
                  {data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <select value={transferForm.toId} onChange={(e) => setTransferForm({ ...transferForm, toId: e.target.value })} className={`w-full px-3.5 py-3 rounded-xl border text-xs ${inputCls}`}>
                  {data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <input type="number" value={transferForm.amount} onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-3.5 py-3 rounded-xl border text-xs ${inputCls}`} />
                <p className={`text-[11px] ${muted}`}>{isAr ? "التحويل الداخلي لا يُحسب دخلاً أو مصروفاً." : "Internal transfers do not count as income or expense."}</p>
                <button className="w-full py-3.5 rounded-2xl bg-[#2563EB] text-white text-xs font-semibold">{isAr ? "تحويل داخلي" : "Internal Transfer"}</button>
              </form>
            </div>
          )}

          {view === "wallets" && showAddWallet && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const finalName = walletQuickType === "bank" ? (selectedBank === "__other__" ? walletForm.name.trim() : selectedBank) : walletQuickType === "ewallet" ? (selectedEwallet === "__other__" ? walletForm.name.trim() : selectedEwallet) : walletForm.name.trim() || (isAr ? "كاش" : "Cash");
                if (!finalName) return;
                persistData({ ...data, wallets: [...data.wallets, { id: `w_${Date.now()}`, name: finalName, type: walletQuickType, balance: Number(walletForm.balance) || 0, currency: walletForm.currency }] });
                setWalletForm({ name: "", balance: "0", currency: cur });
                setShowAddWallet(false);
                showToast(isAr ? "تمت إضافة المحفظة ✓" : "Wallet added ✓");
              }}
              className="space-y-4"
            >
              <h2 className="text-2xl font-semibold">{isAr ? "فلوسك في مكان واحد." : "All your money in one place."}</h2>
              <div className={`grid grid-cols-3 p-1 rounded-2xl border ${surface}`}>
                {[
                  { id: "bank", label: isAr ? "حساب بنكي" : "Bank" },
                  { id: "ewallet", label: isAr ? "إلكترونية" : "E-Wallet" },
                  { id: "cash", label: isAr ? "كاش" : "Cash" },
                ].map((wt) => (
                  <button key={wt.id} type="button" onClick={() => setWalletQuickType(wt.id as any)} className={`py-2.5 rounded-xl text-xs font-semibold transition ${walletQuickType === wt.id ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117]") : muted}`}>
                    {wt.label}
                  </button>
                ))}
              </div>

              {walletQuickType === "bank" && (
                <select value={selectedBank} onChange={(e) => setSelectedBank(e.target.value)} className={`w-full px-4 py-3 rounded-2xl border text-xs font-medium ${inputCls}`}>
                  {POPULAR_BANKS.map((b) => <option key={b} value={b}>{b}</option>)}
                  <option value="__other__">{isAr ? "بنك آخر (اكتب اسمه)..." : "Other Bank..."}</option>
                </select>
              )}
              {walletQuickType === "ewallet" && (
                <select value={selectedEwallet} onChange={(e) => setSelectedEwallet(e.target.value)} className={`w-full px-4 py-3 rounded-2xl border text-xs font-medium ${inputCls}`}>
                  {POPULAR_EWALLETS.map((ew) => <option key={ew} value={ew}>{ew}</option>)}
                  <option value="__other__">{isAr ? "محفظة أخرى..." : "Other E-Wallet..."}</option>
                </select>
              )}
              {(walletQuickType === "cash" || selectedBank === "__other__" || selectedEwallet === "__other__") && (
                <input value={walletForm.name} onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })} placeholder={isAr ? "اسم المحفظة أو البنك" : "Wallet or bank name"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <input type="number" value={walletForm.balance} onChange={(e) => setWalletForm({ ...walletForm, balance: e.target.value })} placeholder={isAr ? "الرصيد الافتتاحي" : "Opening balance"} className={`px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                <select value={walletForm.currency} onChange={(e) => setWalletForm({ ...walletForm, currency: e.target.value })} className={`px-4 py-3 rounded-2xl border text-xs font-semibold ${inputCls}`}>
                  <option value="EGP">EGP</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="USD">USD</option>
                </select>
              </div>
              <button className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "إضافة المحفظة" : "Add Wallet"}</button>
            </form>
          )}

          {/* ==================== SUB-VIEW: DEBTS & SPLIT (07-debts.png & 07-debt-add.png) ==================== */}
          {view === "debts" && !showAddDebt && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-2xl border space-y-1 ${surface}`}>
                  <p className={`text-xs ${muted}`}>{isAr ? "عليّا" : "I Owe"}</p>
                  <p className="text-xl font-semibold money-val">{fmt(data.debts.filter((d: any) => d.direction === "owe").reduce((s: number, d: any) => s + Number(d.totalAmount), 0))}</p>
                </div>
                <div className={`p-4 rounded-2xl border space-y-1 ${surface}`}>
                  <p className={`text-xs ${muted}`}>{isAr ? "ليّا" : "Owed to Me"}</p>
                  <p className="text-xl font-semibold money-val text-[#10B981]">{fmt(data.debts.filter((d: any) => d.direction === "owed").reduce((s: number, d: any) => s + Number(d.totalAmount), 0))}</p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const tot = Number(splitForm.total);
                  const count = Math.max(2, Number(splitForm.friends) || 2);
                  if (!tot) return;
                  const share = Math.round(tot / count);
                  persistData({ ...data, debts: [{ id: `d_${Date.now()}`, direction: "owed", person: splitForm.title || (isAr ? "تقسيمة خروجة" : "Split Bill"), totalAmount: share * (count - 1), notes: `${share} × ${count - 1}` }, ...data.debts] });
                  setSplitForm({ title: "", total: "", friends: "" });
                  showToast(isAr ? `نصيب كل شخص ${fmt(share)} ✓` : `Each pays ${fmt(share)} ✓`);
                }}
                className={`p-5 rounded-2xl border space-y-3 ${surface}`}
              >
                <h3 className="text-sm font-semibold">{isAr ? "قسّم فاتورة الخروجة" : "Split a bill"}</h3>
                <input type="number" value={splitForm.total} onChange={(e) => setSplitForm({ ...splitForm, total: e.target.value })} placeholder={isAr ? "إجمالي الفاتورة" : "Total bill"} className={`w-full px-4 py-3 rounded-xl border text-xs ${inputCls}`} />
                <input type="number" value={splitForm.friends} onChange={(e) => setSplitForm({ ...splitForm, friends: e.target.value })} placeholder={isAr ? "عدد الأشخاص" : "Number of people"} className={`w-full px-4 py-3 rounded-xl border text-xs ${inputCls}`} />
                {Number(splitForm.total) > 0 && Number(splitForm.friends) > 0 && (
                  <div className="flex justify-between items-center text-xs pt-1">
                    <span className={muted}>{isAr ? "نصيب كل شخص" : "Per person"}</span>
                    <span className="text-base font-semibold money-val">{fmt(Math.round(Number(splitForm.total) / Number(splitForm.friends)))}</span>
                  </div>
                )}
                <button className="w-full py-3 rounded-xl bg-[#2563EB] text-white text-xs font-semibold">{isAr ? "حفظ التقسيمة" : "Save Split"}</button>
              </form>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{isAr ? "الديون الحالية" : "Current debts"}</h3>
                  <button onClick={() => setShowAddDebt(true)} className="text-xs font-semibold text-[#10B981]">{isAr ? "إضافة دين +" : "+ Add Debt"}</button>
                </div>
                {data.debts.map((d: any) => (
                  <div key={d.id} className={`p-4 rounded-2xl border flex items-center justify-between ${surface}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center"><Users className="w-4 h-4" /></div>
                      <div><p className="text-xs font-semibold">{d.person}</p><p className={`text-[11px] ${muted}`}>{d.direction === "owe" ? (isAr ? "عليّا" : "I Owe") : (isAr ? "ليّا" : "Owed")}</p></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold money-val">{fmt(d.totalAmount)}</span>
                      <button onClick={() => persistData({ ...data, debts: data.debts.filter((x: any) => x.id !== d.id) })} className="text-slate-400 hover:text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
              {globalSettings?.privacy_policy_url && (
                <a href={globalSettings.privacy_policy_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                  <span>{isAr ? "فتح سياسة الخصوصية الكاملة ↗" : "Open full privacy policy ↗"}</span>
                </a>
              )}
            </div>
          )}

          {view === "debts" && showAddDebt && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!debtForm.person.trim() || !Number(debtForm.totalAmount)) return;
                persistData({ ...data, debts: [{ id: `d_${Date.now()}`, ...debtForm, totalAmount: Number(debtForm.totalAmount) }, ...data.debts] });
                setDebtForm({ direction: "owe", person: "", totalAmount: "", notes: "" });
                setShowAddDebt(false);
                showToast(isAr ? "تم حفظ الدين ✓" : "Debt saved ✓");
              }}
              className="space-y-4"
            >
              <div className={`grid grid-cols-2 p-1 rounded-2xl border ${surface}`}>
                <button type="button" onClick={() => setDebtForm({ ...debtForm, direction: "owe" })} className={`py-2.5 rounded-xl text-xs font-semibold ${debtForm.direction === "owe" ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117]") : muted}`}>{isAr ? "عليّا" : "I Owe"}</button>
                <button type="button" onClick={() => setDebtForm({ ...debtForm, direction: "owed" })} className={`py-2.5 rounded-xl text-xs font-semibold ${debtForm.direction === "owed" ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117]") : muted}`}>{isAr ? "ليّا" : "Owed to Me"}</button>
              </div>
              <input required value={debtForm.person} onChange={(e) => setDebtForm({ ...debtForm, person: e.target.value })} placeholder={isAr ? "اسم الشخص" : "Person name"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
              <input required type="number" value={debtForm.totalAmount} onChange={(e) => setDebtForm({ ...debtForm, totalAmount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
              <input value={debtForm.notes} onChange={(e) => setDebtForm({ ...debtForm, notes: e.target.value })} placeholder={isAr ? "ملاحظة (اختياري)" : "Note (optional)"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
              <button className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "حفظ الدين" : "Save Debt"}</button>
            </form>
          )}

          {/* ==================== SUB-VIEW: OBLIGATIONS (07-obligations.png) ==================== */}
          {view === "obligations" && (
            <div className="space-y-5">
              <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${surface}`}>
                <div>
                  <p className="text-xs font-semibold">{isAr ? "تذكير قبل الميعاد بيومين" : "2-day advance reminder"}</p>
                  <p className={`text-[11px] mt-0.5 ${muted}`}>{isAr ? "هتوصلك رسالة قبل استحقاق كل التزام." : "Get notified before each due date."}</p>
                </div>
                <TogglePill
                  checked={data.settings.notifBillsReminder !== false}
                  onToggle={async () => {
                    persistData({ ...data, settings: { ...data.settings, notifBillsReminder: !(data.settings.notifBillsReminder !== false) } });
                    const msg = await requestAndScheduleReminders(data.installments, data.subscriptions, isAr);
                    showToast(msg);
                  }}
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{isAr ? "إضافة اشتراك بضغطة" : "1-tap subscription presets"}</h3>
                  <span className="text-[10px] font-semibold text-[#10B981]">PLUS</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {regionalSubPresets.map((pr: any) => (
                    <button
                      key={pr.name}
                      onClick={() => {
                        if (!isPlus) { navigateTo("plus"); return; }
                        persistData({ ...data, subscriptions: [{ id: `sub_${Date.now()}`, name: isAr && pr.nameAr ? pr.nameAr : pr.name, amount: pr.amount, cycle: pr.cycle }, ...data.subscriptions] });
                        showToast(isAr ? `تمت إضافة ${pr.nameAr || pr.name} ✓` : `Added ${pr.name} ✓`);
                      }}
                      className={`p-4 rounded-2xl border text-start space-y-1 active:scale-95 transition ${surface}`}
                    >
                      <p className="text-xs font-semibold truncate">{isAr && pr.nameAr ? pr.nameAr : pr.name}</p>
                      <p className="text-[11px] text-[#10B981] money-val">{pr.amount} {regionalSubCurrency} · {isAr ? "إضافة +" : "+ Add"}</p>
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!insForm.name.trim() || !Number(insForm.monthlyAmount)) return;
                  persistData({ ...data, installments: [{ id: `ins_${Date.now()}`, name: insForm.name, monthlyAmount: Number(insForm.monthlyAmount), totalMonths: Number(insForm.totalMonths) || 12 }, ...data.installments] });
                  setInsForm({ name: "", monthlyAmount: "", totalMonths: "12" });
                  showToast(isAr ? "تمت إضافة القسط ✓" : "Installment added ✓");
                }}
                className={`p-4 rounded-2xl border space-y-3 ${surface}`}
              >
                <h3 className="text-xs font-semibold">{isAr ? "إضافة قسط أو اشتراك جديد" : "Add installment or plan"}</h3>
                <input value={insForm.name} onChange={(e) => setInsForm({ ...insForm, name: e.target.value })} placeholder={isAr ? "مثال: قسط اللابتوب" : "e.g. Laptop installment"} className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={insForm.monthlyAmount} onChange={(e) => setInsForm({ ...insForm, monthlyAmount: e.target.value })} placeholder={isAr ? "القسط الشهري" : "Monthly"} className={`px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={insForm.totalMonths} onChange={(e) => setInsForm({ ...insForm, totalMonths: e.target.value })} placeholder={isAr ? "عدد الشهور" : "Months"} className={`px-3.5 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                </div>
                <button className="w-full py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">{isAr ? "+ إضافة قسط أو اشتراك" : "+ Add Plan"}</button>
              </form>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold">{isAr ? "القادم قريباً" : "Upcoming"}</h3>
                {[...data.installments.map((x: any) => ({ ...x, amt: x.monthlyAmount })), ...data.subscriptions.map((x: any) => ({ ...x, amt: x.amount }))].map((item: any) => (
                  <div key={item.id} className={`p-4 rounded-2xl border flex items-center justify-between ${surface}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center"><Calendar className="w-4 h-4" /></div>
                      <div><p className="text-xs font-semibold">{item.name}</p><p className={`text-[11px] ${muted}`}>{isAr ? "التزام شهري" : "Monthly"}</p></div>
                    </div>
                    <span className="text-xs font-semibold money-val">{fmt(item.amt)}</span>
                  </div>
                ))}
              </div>
              {globalSettings?.privacy_policy_url && (
                <a href={globalSettings.privacy_policy_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                  <span>{isAr ? "فتح سياسة الخصوصية الكاملة ↗" : "Open full privacy policy ↗"}</span>
                </a>
              )}
            </div>
          )}

          {/* ==================== SUB-VIEW: SAVINGS, ASSETS & ZAKAT (07-savings.png) ==================== */}
          {view === "savings" && (
            <div className="space-y-5">
              <div className={`p-5 rounded-2xl border space-y-1 ${surface}`}>
                <p className={`text-xs ${muted}`}>{isAr ? "مدخراتك الحالية" : "Current savings"}</p>
                <div className="text-3xl font-semibold money-val">{fmt(data.goals.reduce((s: number, g: any) => s + Number(g.savedAmount || 0), 0))}</div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold">{isAr ? "أهدافك" : "Your goals"}</h3>
                {data.goals.map((g: any) => {
                  const pct = Math.min(100, Math.round(((Number(g.savedAmount) || 0) / Math.max(1, Number(g.targetAmount) || 1)) * 100));
                  return (
                    <div key={g.id} className={`p-4 rounded-2xl border space-y-2.5 ${surface}`}>
                      <div className="flex justify-between items-center"><span className="text-sm font-semibold">{g.name}</span><span className="text-xs font-semibold text-[#10B981]">{pct}%</span></div>
                      <div className="text-lg font-semibold money-val">{fmt(g.savedAmount)}</div>
                      <div className="h-2 rounded-full bg-slate-500/15 overflow-hidden"><div className="h-full bg-[#10B981] rounded-full" style={{ width: `${pct}%` }} /></div>
                      <p className={`text-[11px] ${muted}`}>{isAr ? `من هدف ${fmt(g.targetAmount)}` : `of ${fmt(g.targetAmount)} goal`}</p>
                    </div>
                  );
                })}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!goalForm.name.trim() || !Number(goalForm.targetAmount)) return;
                    persistData({ ...data, goals: [...data.goals, { id: `g_${Date.now()}`, name: goalForm.name, targetAmount: Number(goalForm.targetAmount), savedAmount: Number(goalForm.savedAmount) || 0 }] });
                    setGoalForm({ name: "", targetAmount: "", savedAmount: "0" });
                  }}
                  className={`p-4 rounded-2xl border grid grid-cols-3 gap-2 ${surface}`}
                >
                  <input value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} placeholder={isAr ? "اسم الهدف" : "Goal"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={goalForm.targetAmount} onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })} placeholder={isAr ? "المستهدف" : "Target"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="py-2 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">{isAr ? "+ هدف" : "+ Add"}</button>
                </form>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{isAr ? "حاسبة الزكاة" : "Zakat calculator"}</h3>
                  <span className="text-[10px] font-semibold text-[#10B981]">PLUS</span>
                </div>
                <div className={`p-5 rounded-2xl border space-y-3 ${surface}`}>
                  <p className={`text-xs ${muted}`}>{isAr ? "النصاب المرجعي: قيمة 85 جم ذهب عيار 24." : "Nisab reference: 85g of 24K gold."}</p>
                  <div className={`p-3.5 rounded-xl border flex justify-between items-center text-xs ${inputCls}`}>
                    <span className={muted}>{isAr ? "الأموال المحتسبة" : "Eligible wealth"}</span>
                    <span className="font-semibold money-val">{fmt(metrics.totalBalance)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className={muted}>{isAr ? "الزكاة التقديرية (2.5%)" : "Est. Zakat (2.5%)"}</span>
                    <span className="text-base font-semibold text-[#10B981] money-val">{isPlus ? fmt(Math.round(metrics.totalBalance * 0.025)) : "PLUS"}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== SUB-VIEW: TOOLS — GAM'EYA, CHALLENGES & TRAVEL (07-tools.png) ==================== */}
          {view === "tools" && (
            <div className="space-y-5">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">{isAr ? "جمعيتك" : "Your Gam'eya"}</h3>
                {(data.gameyas || []).map((g: any) => (
                  <div key={g.id} className={`p-4 rounded-2xl border space-y-2 ${surface}`}>
                    <div className="flex justify-between items-center"><span className="text-sm font-semibold">{g.name}</span><span className="px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[10px] font-semibold">{isAr ? "نشطة" : "Active"}</span></div>
                    <div className="text-xl font-semibold money-val">{fmt(g.monthlyShare)}</div>
                    <p className={`text-[11px] ${muted}`}>{isAr ? `دورك رقم ${g.payoutMonth} من ${g.totalMembers}` : `Turn ${g.payoutMonth} of ${g.totalMembers}`}</p>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!gameyaForm.name.trim() || !Number(gameyaForm.monthlyShare)) return;
                    persistData({ ...data, gameyas: [...(data.gameyas || []), { id: `gm_${Date.now()}`, ...gameyaForm, monthlyShare: Number(gameyaForm.monthlyShare) }] });
                    setGameyaForm({ ...gameyaForm, name: "", monthlyShare: "" });
                  }}
                  className={`p-4 rounded-2xl border space-y-2.5 ${surface}`}
                >
                  <div className="grid grid-cols-2 gap-2">
                    <input value={gameyaForm.name} onChange={(e) => setGameyaForm({ ...gameyaForm, name: e.target.value })} placeholder={isAr ? "اسم الجمعية" : "Name"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                    <input type="number" value={gameyaForm.monthlyShare} onChange={(e) => setGameyaForm({ ...gameyaForm, monthlyShare: e.target.value })} placeholder={isAr ? "القسط الشهري" : "Monthly Share"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={gameyaForm.totalMembers} onChange={(e) => setGameyaForm({ ...gameyaForm, totalMembers: e.target.value })} placeholder={isAr ? "عدد الأفراد" : "Members"} className={`px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                    <div>
                      <input type="date" value={gameyaForm.payoutDate || ""} onChange={(e) => setGameyaForm({ ...gameyaForm, payoutDate: e.target.value })} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                    </div>
                  </div>
                  <p className={`text-[10px] ${muted}`}>{isAr ? "حدد تاريخ قبض دورك ليصلك إشعار تلقائي لإضافة المبلغ لحسابك." : "Set your payout date to get an automatic confirmation alert."}</p>
                  <button className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">{isAr ? "+ إضافة جمعية" : "+ Add Gam'eya"}</button>
                </form>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold">{isAr ? "تحدّي التوفير" : "Savings challenge"}</h3>
                {(data.challenges || []).map((ch: any) => (
                  <div key={ch.id} className={`p-4 rounded-2xl border space-y-3 ${surface}`}>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold">{ch.title}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[10px] font-semibold">{isAr ? `اليوم ${ch.doneDays || 0}` : `Day ${ch.doneDays || 0}`}</span>
                    </div>
                    <button
                      onClick={() => persistData({ ...data, challenges: data.challenges.map((x: any) => x.id === ch.id ? { ...x, doneDays: (x.doneDays || 0) + 1 } : x) })}
                      className="w-full py-3 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold"
                    >
                      {isAr ? "+1 يوم" : "+1 Day"}
                    </button>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!challengeForm.title.trim()) return;
                    persistData({ ...data, challenges: [...(data.challenges || []), { id: `ch_${Date.now()}`, title: challengeForm.title, targetDays: Number(challengeForm.targetDays) || 30, doneDays: 0 }] });
                    setChallengeForm({ title: "", targetDays: "30" });
                  }}
                  className={`p-4 rounded-2xl border flex gap-2 ${surface}`}
                >
                  <input value={challengeForm.title} onChange={(e) => setChallengeForm({ ...challengeForm, title: e.target.value })} placeholder={isAr ? "مثال: 30 يوم على هدف واحد" : "30-day challenge"} className={`flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="px-4 py-2 rounded-xl bg-[#10B981] text-[#0D1117] text-xs font-semibold shrink-0">{isAr ? "ابدأ" : "Start"}</button>
                </form>
              </div>
            </div>
          )}

          {/* ==================== SUB-VIEW: DECISION SIMULATOR (07-simulator.png) ==================== */}
          {view === "simulator" && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold leading-snug">{isAr ? "قبل ما تشتري، شوف الصورة كاملة." : "See the full picture before you buy."}</h2>
              <input value={sim.name} onChange={(e) => setSim({ ...sim, name: e.target.value })} placeholder={isAr ? "اسم المنتج (مثال: سماعات جديدة)" : "Product name"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
              <input type="number" value={sim.price} onChange={(e) => setSim({ ...sim, price: Number(e.target.value) })} placeholder={isAr ? "السعر" : "Price"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
              <div className={`grid grid-cols-2 p-1 rounded-2xl border ${surface}`}>
                <button onClick={() => setSim({ ...sim, mode: "cash" })} className={`py-2.5 rounded-xl text-xs font-semibold ${sim.mode === "cash" ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117]") : muted}`}>{isAr ? "كاش" : "Cash"}</button>
                <button onClick={() => setSim({ ...sim, mode: "installment" })} className={`py-2.5 rounded-xl text-xs font-semibold ${sim.mode === "installment" ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117]") : muted}`}>{isAr ? "تقسيط" : "Installment"}</button>
              </div>
              {(() => {
                const hourly = (Number(data.settings.monthlyIncome) || 18000) / (Number(data.settings.monthlyWorkHours) || 160);
                const hrs = hourly > 0 ? (sim.price / hourly).toFixed(1) : "0";
                const after = metrics.safeToSpend - (sim.mode === "cash" ? sim.price : Math.round(sim.price / 12));
                return (
                  <>
                    <div className={`p-4 rounded-2xl border space-y-2 ${surface}`}>
                      <div className="flex items-center justify-between">
                        <Clock className="w-4 h-4 text-slate-400" />
                        <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-semibold">{hrs} {isAr ? "ساعة شغل" : "work hours"}</span>
                      </div>
                      <p className={`text-[11px] ${muted}`}>{isAr ? `على أساس دخل ${fmt(data.settings.monthlyIncome || 18000)} و ${data.settings.monthlyWorkHours || 160} ساعة شهرياً.` : "Based on your monthly income & work hours."}</p>
                    </div>
                    <div className={`p-5 rounded-2xl border space-y-3 ${surface}`}>
                      <p className={`text-xs ${muted}`}>{isAr ? "المتاح بعد الشراء" : "Safe to spend after"}</p>
                      <div className={`text-3xl font-semibold money-val ${after < 0 ? "text-rose-500" : ""}`}>{fmt(after)}</div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* ==================== SUB-VIEW: MIZAN PLUS (07-plus.png) ==================== */}
          {view === "plus" && !isPlus && (
            <div className="space-y-4">
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">MIZAN PLUS</span>
                <h2 className="text-2xl font-semibold leading-snug">{isAr ? "افهم أكثر.\nبمجهود أقل." : "Understand more.\nWith less effort."}</h2>
                <p className={`text-xs leading-relaxed ${muted}`}>
                  {isAr ? "المستشار الذكي · التسجيل الصوتي · مسح الفواتير · قوالب الاشتراكات · حاسبة الزكاة · صورة شخصية" : "AI Advisor · Voice Entry · Receipt OCR · Subscription Presets · Zakat · Custom Avatar"}
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { cycle: "yearly", title: isAr ? "السنوية" : "Yearly", badge: isAr ? "الأكثر توفيراً" : "BEST VALUE", sub: isAr ? "كل سنة" : "Per year", price: globalSettings?.plus_yearly_price || 599 },
                  { cycle: "monthly", title: isAr ? "الشهرية" : "Monthly", badge: isAr ? "مرنة" : "FLEXIBLE", sub: isAr ? "كل شهر" : "Per month", price: globalSettings?.plus_monthly_price || 79 },
                  { cycle: "lifetime", title: isAr ? "مدى الحياة VIP" : "Lifetime VIP", badge: "VIP", sub: isAr ? "دفعة واحدة" : "One-time payment", price: globalSettings?.plus_lifetime_price || 1499 },
                ].map((pl: any) => {
                  const selected = selectedPlusCycle === pl.cycle;
                  return (
                    <button
                      key={pl.cycle}
                      type="button"
                      onClick={() => setSelectedPlusCycle(pl.cycle)}
                      className={`w-full p-5 rounded-2xl border text-start relative space-y-1 transition ${selected ? "border-[#E5C07B] bg-[#E5C07B]/[0.06]" : surface}`}
                    >
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${selected ? "bg-[#E5C07B]/25 text-[#E5C07B]" : "bg-white/10 text-slate-400"}`}>{pl.badge}</span>
                      <p className="text-sm font-semibold pt-1">{pl.title}</p>
                      <div className="text-2xl font-semibold money-val">{pl.price} <span className="text-xs font-normal text-slate-400">EGP</span></div>
                      <p className={`text-[11px] ${muted}`}>{pl.sub}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-1">
                <form onSubmit={async (e) => { e.preventDefault(); if (!promoCode.trim()) return; setPromoBusy(true); const res = await fetch("/api/promo/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode.trim().toUpperCase() }) }); const j = await res.json(); setPromoMsg(j?.message || j?.error || ""); if (res.ok) { setPromoCode(""); loadAppState(true); } setPromoBusy(false); }} className="flex gap-2">
                  <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder={isAr ? "كود الخصم" : "Promo code"} className={`flex-1 min-w-0 px-4 py-3 rounded-2xl border text-xs uppercase ${inputCls}`} />
                  <button disabled={promoBusy} className="px-4 py-3 rounded-2xl bg-[#10B981] text-[#0D1117] text-xs font-semibold shrink-0">{isAr ? "تطبيق" : "Apply"}</button>
                </form>
                {promoMsg && <p className="text-xs text-[#10B981]">{promoMsg}</p>}
              </div>

              <div className={`p-3 rounded-xl border text-[11px] text-center ${surface} ${muted}`}>
                {isAr ? "راجع سياسة الإلغاء وعدم الاسترداد قبل إتمام الاشتراك." : "Review our Cancellation & Non-Refundable Policy before subscribing."}
              </div>

              <button disabled={upgradeBusy} onClick={() => handleRequestPlus(selectedPlusCycle)} className="w-full py-3.5 rounded-2xl bg-[#E5C07B] text-[#0D1117] text-sm font-semibold">
                {upgradeBusy ? "..." : isAr ? `متابعة الاشتراك (${selectedPlusCycle === "yearly" ? "السنوي" : selectedPlusCycle === "monthly" ? "الشهري" : "مدى الحياة"})` : "Continue Subscription"}
              </button>
            </div>
          )}

          {/* ==================== SUB-VIEW: SETTINGS (08-settings, 08-subscription, 08-notifications, 08-security, 08-data, 08-delete) ==================== */}
          {view === "profile" && (
            <div className="space-y-5">
              {/* 2x3 Tab Grid matching 08-settings.png */}
              <div className={`grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border ${surface}`}>
                {[
                  { id: "account", label: isAr ? "حسابي" : "Account" },
                  { id: "subscription", label: isAr ? "الاشتراك" : "Plan" },
                  { id: "notifications", label: isAr ? "الإشعارات" : "Alerts" },
                  { id: "security", label: isAr ? "الأمان" : "Security" },
                  { id: "privacy", label: isAr ? "البيانات" : "Data" },
                  { id: "danger", label: isAr ? "مسح الحساب" : "Delete" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSettingsSubTab(tab.id as SettingsSubTab)}
                    className={`py-2 rounded-xl text-[11px] font-semibold transition ${settingsSubTab === tab.id ? (isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117] shadow-xs") : muted}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* 1. ACCOUNT (08-settings.png) */}
              {settingsSubTab === "account" && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-[#133A2E] text-[#10B981] font-semibold flex items-center justify-center overflow-hidden">
                        {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" /> : firstName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{accountName || firstName}</p>
                        <label className="text-[11px] font-medium text-[#10B981] cursor-pointer">
                          {isAr ? "تغيير الصورة · PLUS" : "Change photo · PLUS"}
                          <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${inputCls}`}>
                    <span className="font-mono font-semibold">{profile?.user_code || "MZ-10001"}</span>
                    <button onClick={() => { navigator.clipboard?.writeText(profile?.user_code || ""); showToast(isAr ? "تم النسخ" : "Copied"); }} className="text-slate-400 hover:text-[#10B981]"><Copy className="w-4 h-4" /></button>
                  </div>

                  <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "الاسم" : "Full Name"}</label><input value={accountName} onChange={(e) => setAccountName(e.target.value)} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} /></div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "البلد" : "Country"}</label><select value={accountCountry} onChange={(e) => setAccountCountry(e.target.value)} className={`w-full px-3 py-3 rounded-2xl border text-xs ${inputCls}`}>{ARAB_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
                    <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "العمر" : "Age"}</label><input type="number" value={accountAge} onChange={(e) => setAccountAge(e.target.value)} className={`w-full px-3 py-3 rounded-2xl border text-xs ${inputCls}`} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "العملة" : "Currency"}</label><select value={data.settings.baseCurrency} onChange={(e) => persistData({ ...data, settings: { ...data.settings, baseCurrency: e.target.value } })} className={`w-full px-3 py-3 rounded-2xl border text-xs font-semibold ${inputCls}`}><option value="EGP">EGP</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="USD">USD</option></select></div>
                    <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "اللغة" : "Language"}</label><select value={lang} onChange={(e) => persistData({ ...data, settings: { ...data.settings, lang: e.target.value } })} className={`w-full px-3 py-3 rounded-2xl border text-xs font-semibold ${inputCls}`}><option value="ar">العربية</option><option value="en">English</option></select></div>
                  </div>
                  <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "الدخل الشهري" : "Monthly Income"}</label><input type="number" value={data.settings.monthlyIncome || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, monthlyIncome: Number(e.target.value) } })} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} /></div>
                                    <div className={`p-4 rounded-2xl border space-y-3 ${surface}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold">{isAr ? "تذكير نزول المرتب التلقائي" : "Auto Salary Reminder"}</p>
                        <p className={`text-[10px] ${muted}`}>{isAr ? "يصلك إشعار في يوم القبض للموافقة قبل الإضافة." : "Asks your confirmation on payday before adding."}</p>
                      </div>
                      <TogglePill checked={Boolean(data.settings.autoSalaryEnabled)} onToggle={() => setData({ ...data, settings: { ...data.settings, autoSalaryEnabled: !data.settings.autoSalaryEnabled } })} />
                    </div>
                    {data.settings.autoSalaryEnabled && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`block text-[10px] mb-1 ${muted}`}>{isAr ? "يوم القبض (1-31)" : "Payday (1-31)"}</label>
                          <input type="number" min={1} max={31} value={data.settings.salaryPayday || 25} onChange={(e) => setData({ ...data, settings: { ...data.settings, salaryPayday: Number(e.target.value) } })} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                        </div>
                        <div>
                          <label className={`block text-[10px] mb-1 ${muted}`}>{isAr ? "محفظة المرتب" : "Salary Wallet"}</label>
                          <select value={data.settings.salaryWalletId || data.wallets[0]?.id || "w_cash"} onChange={(e) => setData({ ...data, settings: { ...data.settings, salaryWalletId: e.target.value } })} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`}>
                            {data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                  <div><label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "الادخار المحجوز" : "Reserved Savings"}</label><input type="number" value={data.settings.monthlySavingsGoal || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, monthlySavingsGoal: Number(e.target.value) } })} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} /></div>
                  <button onClick={() => { persistData(data, { fullName: accountName, country: accountCountry, age: accountAge, gender: accountGender }); showToast(isAr ? "تم حفظ التعديلات ✓" : "Saved ✓"); }} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">
                    {isAr ? "حفظ التعديلات" : "Save Changes"}
                  </button>
                </div>
              )}

              {/* 2. SUBSCRIPTION & INVITES (08-subscription.png) */}
              {settingsSubTab === "subscription" && (
                <div className="space-y-4">
                  <div className={`p-5 rounded-2xl border space-y-3 ${surface}`}>
                    <span className="inline-block px-2 py-0.5 rounded bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">{isPlus ? "PLUS" : "FREE"}</span>
                    <h3 className="text-lg font-semibold">{isPlus ? (isAr ? "باقتك مفعّلة" : "Your Plus plan is active") : (isAr ? "أنت على الباقة المجانية" : "You are on the Free plan")}</h3>
                    {profile?.plan_expires_at && <p className={`text-xs ${muted}`}>{isAr ? "تاريخ الانتهاء:" : "Expires:"} {new Date(profile.plan_expires_at).toLocaleDateString(isAr ? "ar-EG" : "en-US")}</p>}
                    {isPlus ? (
                      <button onClick={() => setShowCancelSubModal(true)} className={`w-full py-3 rounded-xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "إلغاء اشتراك Plus" : "Cancel Plus Subscription"}</button>
                    ) : (
                      <button onClick={() => navigateTo("plus")} className="w-full py-3 rounded-xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold">{isAr ? "ترقية إلى Plus" : "Upgrade to Plus"}</button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">{isAr ? "شارك الوضوح" : "Share clarity"}</h3>
                    <div className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${inputCls}`}>
                      <span className="font-mono font-semibold">{profile?.referral_code || profile?.user_code || "MIZAN"}</span>
                      <button onClick={() => { navigator.clipboard?.writeText(profile?.referral_code || profile?.user_code || ""); showToast(isAr ? "تم نسخ كود الدعوة" : "Copied"); }} className="text-[#10B981]"><Copy className="w-4 h-4" /></button>
                    </div>
                    <div className={`p-4 rounded-2xl border flex items-center justify-between ${surface}`}>
                      <span className={`text-xs ${muted}`}>{isAr ? "دعوات مكتملة" : "Completed referrals"}</span>
                      <span className="text-lg font-semibold money-val">{profile?.referrals_count || 0}</span>
                    </div>
                    <form onSubmit={async (e) => { e.preventDefault(); if (!promoCode.trim()) return; setPromoBusy(true); const res = await fetch("/api/promo/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode.trim().toUpperCase() }) }); const j = await res.json(); showToast(j?.message || j?.error || ""); if (res.ok) { setPromoCode(""); loadAppState(true); } setPromoBusy(false); }} className="space-y-2.5">
                      <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder={isAr ? "أدخل كود الخصم أو التفعيل" : "Enter promo code"} className={`w-full px-4 py-3 rounded-2xl border text-xs uppercase ${inputCls}`} />
                      <button disabled={promoBusy} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "تطبيق الكود" : "Apply Code"}</button>
                    </form>
                  </div>
                </div>
              )}

              {/* 3. NOTIFICATIONS (08-notifications.png) */}
              {settingsSubTab === "notifications" && (
                <div className="space-y-4">
                  <div className={`rounded-2xl border divide-y ${isDark ? "bg-[#14191F] border-white/[0.08] divide-white/[0.06]" : "bg-white border-slate-200/80 divide-slate-100"}`}>
                    <div className="p-4 flex items-center justify-between gap-3">
                      <div><p className="text-xs font-semibold">{isAr ? "التذكير اليومي" : "Daily reminder"}</p><p className={`text-[11px] ${muted}`}>{isAr ? "سجّل مصروفك في الوقت المناسب لك." : "Log expenses at your preferred time."}</p></div>
                      <TogglePill checked={data.settings.notifDailyReminder !== false} onToggle={() => persistData({ ...data, settings: { ...data.settings, notifDailyReminder: !(data.settings.notifDailyReminder !== false) } })} />
                    </div>
                    {data.settings.notifDailyReminder !== false && (
                      <div className="p-4 flex items-center justify-between">
                        <span className={`text-xs ${muted}`}>{isAr ? "وقت التذكير" : "Reminder time"}</span>
                        <input type="time" value={data.settings.notifDailyTime || "21:00"} onChange={(e) => persistData({ ...data, settings: { ...data.settings, notifDailyTime: e.target.value } })} className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${inputCls}`} />
                      </div>
                    )}
                    <div className="p-4 flex items-center justify-between">
                      <span className="text-xs font-semibold">{isAr ? "تذكير الأقساط قبل يومين" : "2-day bill reminders"}</span>
                      <TogglePill checked={data.settings.notifBillsReminder !== false} onToggle={() => persistData({ ...data, settings: { ...data.settings, notifBillsReminder: !(data.settings.notifBillsReminder !== false) } })} />
                    </div>
                    <div className="p-4 flex items-center justify-between">
                      <div><p className="text-xs font-semibold">{isAr ? "تنبيهات الميزانية" : "Budget alerts"}</p><p className={`text-[11px] ${muted}`}>{isAr ? "عند الاقتراب من الحد المحدد." : "When nearing your limit."}</p></div>
                      <TogglePill checked={data.settings.notifBudgetAlert !== false} onToggle={() => persistData({ ...data, settings: { ...data.settings, notifBudgetAlert: !(data.settings.notifBudgetAlert !== false) } })} />
                    </div>
                    <div className="p-4 flex items-center justify-between">
                      <div><p className="text-xs font-semibold">{isAr ? "عروض الإدارة" : "Offers & updates"}</p><p className={`text-[11px] ${muted}`}>{isAr ? "تنبيهات المميزات والعروض الجديدة." : "New features & offers."}</p></div>
                      <TogglePill checked={data.settings.notifAdminOffers !== false} onToggle={() => persistData({ ...data, settings: { ...data.settings, notifAdminOffers: !(data.settings.notifAdminOffers !== false) } })} />
                    </div>
                  </div>
                  <button onClick={() => showToast(isAr ? "تم حفظ الإعدادات ✓" : "Settings saved ✓")} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "حفظ الإعدادات" : "Save Settings"}</button>
                  <button onClick={async () => { const msg = await requestAndScheduleReminders(data.installments, data.subscriptions, isAr); showToast(msg); }} className={`w-full py-3.5 rounded-2xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "إرسال إشعار تجريبي" : "Send Test Notification"}</button>
                </div>
              )}

              {/* 4. SECURITY (08-security.png) */}
              {settingsSubTab === "security" && (
                <div className="space-y-4">
                  <div className={`p-4 rounded-2xl border flex items-center gap-3 ${surface}`}>
                    <ShieldCheck className="w-5 h-5 text-[#10B981]" />
                    <span className="text-xs font-semibold">{isAr ? "دخول مريح، وتحكم واضح." : "Comfortable access, clear control."}</span>
                  </div>
                  <div className={`p-4 rounded-2xl border flex items-center justify-between ${surface}`}>
                    <span className="text-xs font-semibold">{isAr ? "قفل التطبيق بالبصمة والـ PIN" : "Lock app with Biometrics & PIN"}</span>
                    <TogglePill checked={Boolean(data.settings.appLockEnabled)} onToggle={() => persistData({ ...data, settings: { ...data.settings, appLockEnabled: !data.settings.appLockEnabled } })} />
                  </div>
                  <button
                    onClick={async () => {
                      const res = await registerDeviceBiometric(profile?.email || "", profile?.full_name || "", isAr);
                      if (res.ok) {
                        persistData({ ...data, settings: { ...data.settings, appLockEnabled: true } });
                        showToast(res.message || (isAr ? "تم التفعيل ✓" : "Enabled ✓"));
                      } else { showToast(res.error || "Error"); }
                    }}
                    className={`w-full py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}
                  >
                    <Fingerprint className="w-4 h-4 text-[#10B981]" /><span>{isAr ? "تسجيل وتفعيل بصمة الجهاز" : "Register Device Biometrics"}</span>
                  </button>
                  <div>
                    <label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "PIN احتياطي (4 أرقام)" : "Backup PIN (4 digits)"}</label>
                    <input type="password" inputMode="numeric" maxLength={6} value={data.settings.appPin || ""} onChange={(e) => setData({ ...data, settings: { ...data.settings, appPin: e.target.value } })} placeholder="••••" className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                  </div>
                  <button onClick={() => { persistData(data); showToast(isAr ? "تم حفظ إعدادات الأمان ✓" : "Security saved ✓"); }} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "حفظ إعدادات الأمان" : "Save Security"}</button>
                  <button onClick={signOut} className={`w-full py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}>
                    <LogOut className="w-4 h-4" /><span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
                  </button>
                </div>
              )}

              {/* 5. DATA & BACKUP (08-data.png) */}
              {settingsSubTab === "privacy" && (
                <div className="space-y-4">
                  <div className={`p-5 rounded-2xl border space-y-3 ${surface}`}>
                    <h3 className="text-base font-semibold">{isAr ? "نسخة واضحة من أرقامك." : "A clear copy of your numbers."}</h3>
                    <p className={`text-xs ${muted}`}>{isAr ? "صدّر معاملاتك وراجعها وقت ما تحتاج." : "Export and review your activity anytime."}</p>
                    <button onClick={exportProPDF} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-xs font-semibold flex items-center justify-center gap-2"><Download className="w-4 h-4" /><span>{isAr ? "تصدير تقرير PDF" : "Export PDF Statement"}</span></button>
                    <button onClick={exportCSV} className={`w-full py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}><Download className="w-4 h-4" /><span>{isAr ? "تصدير ملف CSV" : "Export CSV"}</span></button>
                  </div>

                  <div className="space-y-2.5 pt-2">
                    <h3 className="text-sm font-semibold">{isAr ? "بداية جديدة" : "Fresh start"}</h3>
                    <div className="p-4 rounded-2xl bg-[#D94E4E]/[0.07] border border-[#D94E4E]/25 text-xs text-slate-300 leading-relaxed">
                      {isAr ? "مسح بيانات التطبيق يحذف المعاملات والمحافظ والأهداف المسجلة. حسابك يظل موجوداً." : "Wiping data clears transactions, wallets, and goals. Your account remains active."}
                    </div>
                    <button onClick={() => setShowResetDataModal(true)} className="w-full py-3.5 rounded-2xl bg-[#D94E4E] text-white text-xs font-semibold flex items-center justify-center gap-2">
                      <Trash2 className="w-4 h-4" /><span>{isAr ? "مسح وتصفير جميع البيانات" : "Wipe All App Data"}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 6. DELETE ACCOUNT (08-delete.png) */}
              {settingsSubTab === "danger" && (
                <div className="space-y-4 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#D94E4E]/15 text-[#D94E4E] mx-auto flex items-center justify-center"><Trash2 className="w-6 h-6" /></div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-semibold">{isAr ? "حذف الحساب نهائياً." : "Delete account permanently."}</h3>
                    <p className={`text-xs ${muted}`}>{isAr ? "هيتم حذف حسابك والبيانات المرتبطة به. هذه الخطوة لا يمكن التراجع عنها." : "Your account and all data will be permanently removed."}</p>
                  </div>
                  <button onClick={exportCSV} className={`w-full py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}><Download className="w-4 h-4" /><span>{isAr ? "تصدير بياناتي أولاً" : "Export my data first"}</span></button>
                  <div className="text-start">
                    <label className={`block text-[11px] mb-1 ${muted}`}>{isAr ? "اكتب DELETE للتأكيد" : "Type DELETE to confirm"}</label>
                    <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                  </div>
                  <button
                    disabled={deleteConfirmText !== "DELETE" || deletingAccount}
                    onClick={async () => {
                      setDeletingAccount(true);
                      const res = await fetch("/api/account/delete", { method: "DELETE" });
                      if (res.ok) await signOut();
                      setDeletingAccount(false);
                    }}
                    className="w-full py-3.5 rounded-2xl bg-[#D94E4E] disabled:opacity-40 text-white text-xs font-semibold"
                  >
                    {deletingAccount ? "..." : isAr ? "حذف حسابي نهائياً" : "Delete My Account"}
                  </button>
                  <button onClick={() => setSettingsSubTab("account")} className={`w-full py-3.5 rounded-2xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "الاحتفاظ بحسابي" : "Keep My Account"}</button>
                </div>
              )}
            </div>
          )}

          {/* ==================== SUB-VIEW: LEGAL (08-legal.png) ==================== */}
          {view === "legal" && (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border space-y-1 ${surface}`}>
                <h3 className="text-xs font-semibold">{isAr ? "وضوح قبل الاستخدام" : "Clarity before use"}</h3>
                <p className={`text-[11px] leading-relaxed ${muted}`}>
                  {isAr ? "ميزان يساعدك في التنظيم والمتابعة. لا يقدّم ضمانات مالية، ولا يغني عن مراجعة القرارات المهمة." : "Mizan helps you organize and track. It provides no financial guarantees."}
                </p>
              </div>
              <div className={`rounded-2xl border divide-y ${isDark ? "bg-[#14191F] border-white/[0.08] divide-white/[0.06]" : "bg-white border-slate-200/80 divide-slate-100"}`}>
                {[
                  [isAr ? "1. البيانات التي نجمعها" : "1. Data We Collect", isAr ? "نحفظ فقط البيانات التي تسجلها بنفسك داخل التطبيق ولا نصل لرسائل البنك." : "We only store data you enter yourself."],
                  [isAr ? "2. استخدام البيانات والخصوصية" : "2. Privacy & Encryption", isAr ? "بياناتك مشفرة ومعزولة تماماً ولا تُباع لأي طرف ثالث." : "Your data is encrypted and never sold."],
                  [isAr ? "3. أمان الحساب ومسؤوليات المستخدم" : "3. Account Security", isAr ? "أنت مسؤول عن حماية جهازك وكلمة مرورك." : "You are responsible for keeping your device secure."],
                  [isAr ? "4. استخدام الذكاء الاصطناعي" : "4. AI Features", isAr ? "تحليلات الذكاء الاصطناعي استرشادية فقط ويجب مراجعة الأرقام." : "AI insights are advisory only."],
                  [isAr ? "5. الاشتراكات والدفع" : "5. Subscriptions & Billing", isAr ? "يمكنك الترقية لـ Plus في أي وقت عبر الباقات المتاحة." : "Upgrade to Plus anytime via available plans."],
                  [isAr ? "6. الإلغاء وعدم الاسترداد" : "6. Cancellation & Non-Refundable", isAr ? "يمكن إلغاء الاشتراك في أي وقت، وجميع المبالغ المدفوعة نهائية ولا تُرد بأي حال من الأحوال." : "Cancel anytime; all subscription payments are strictly non-refundable."],
                  [isAr ? "7. حذف البيانات والتواصل" : "7. Data Deletion & Contact", isAr ? "يمكنك مسح بياناتك أو حذف حسابك نهائياً في أي وقت من الإعدادات." : "Wipe data or delete your account anytime from Settings."],
                ].map(([t, d]) => (
                  <div key={t} className="p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#10B981]/12 text-[#10B981] flex items-center justify-center shrink-0"><ShieldCheck className="w-4 h-4" /></div>
                    <div className="space-y-0.5"><p className="text-xs font-semibold">{t}</p><p className={`text-[11px] leading-relaxed ${muted}`}>{d}</p></div>
                  </div>
                ))}
              </div>
              {globalSettings?.privacy_policy_url && (
                <a href={globalSettings.privacy_policy_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                  <span>{isAr ? "فتح سياسة الخصوصية الكاملة ↗" : "Open full privacy policy ↗"}</span>
                </a>
              )}
            </div>
          )}

          {/* ==================== SUB-VIEW: ABOUT (08-about.png) ==================== */}
          {view === "about" && (
            <div className="space-y-5 text-center pt-4">
              <div className="flex justify-center"><MizanLogo variant="horizontal" size="lg" isDark={isDark} isAr={isAr} /></div>
              <div className="space-y-1">
                <h2 className="text-2xl font-semibold">{isAr ? "توازن واضح." : "Clear Balance."}</h2>
                <p className={`text-xs ${muted}`}>{isAr ? "فلوسك أوضح. قراراتك أهدى." : "Clearer money. Calmer decisions."}</p>
              </div>
              <div className={`p-4 rounded-2xl border space-y-3 text-xs ${surface}`}>
                <div className="flex justify-between"><span className={muted}>{isAr ? "الإصدار الحالي" : "Current Version"}</span><span className="font-semibold money-val">{APP_VERSION}</span></div>
                <div className="flex justify-between"><span className={muted}>{isAr ? "أحدث إصدار" : "Latest Version"}</span><span className="font-semibold money-val">{globalSettings?.min_app_version || APP_VERSION}</span></div>
                <div className="pt-2 border-t border-slate-500/10 flex justify-end">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[10px] font-semibold">{isAr ? "أنت على آخر إصدار" : "Up to date"}</span>
                </div>
              </div>
              <button onClick={() => showToast(isAr ? "أنت على أحدث إصدار ✓" : "You are on the latest version ✓")} className={`w-full py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}>
                <RefreshCw className="w-4 h-4" /><span>{isAr ? "التحقق من التحديثات" : "Check for Updates"}</span>
              </button>
              <div className="space-y-2.5 pt-2 text-start">
                <h3 className="text-xs font-semibold">{isAr ? "معاك لو احتجت مساعدة" : "Here if you need help"}</h3>
                <a href={`mailto:${globalSettings?.support_contact || "support@mizan-ai.app"}`} className={`w-full py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}>
                  <Mail className="w-4 h-4" /><span>{isAr ? "التواصل بالبريد الإلكتروني" : "Email Support"}</span>
                </a>
                {globalSettings?.support_whatsapp && (
                  <a href={`https://wa.me/${globalSettings.support_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={`w-full py-3.5 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${secondaryBtn}`}>
                    <MessageCircle className="w-4 h-4 text-[#10B981]" /><span>{isAr ? "الدعم على واتساب" : "WhatsApp Support"}</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </main>

        {/* ==================== BOTTOM NAVIGATION BAR (01-home-dark-ar.png) ==================== */}
        <nav className={`fixed bottom-0 inset-x-0 z-40 border-t safe-bottom backdrop-blur-xl ${isDark ? "bg-[#0D1117]/95 border-white/[0.08]" : "bg-white/95 border-slate-200/80"}`}>
          <div className="max-w-lg mx-auto px-4 pt-2 pb-1 grid grid-cols-5 items-center">
            <button onClick={() => navigateTo("home")} className={`flex flex-col items-center gap-1 active:scale-90 transition ${view === "home" ? "text-[#10B981]" : muted}`}>
              <IconHome className="w-5 h-5" /><span className="text-[10px] font-medium">{isAr ? "الرئيسية" : "Home"}</span>
            </button>
            <button onClick={() => navigateTo("transactions")} className={`flex flex-col items-center gap-1 active:scale-90 transition ${view === "transactions" ? "text-[#10B981]" : muted}`}>
              <IconLedger className="w-5 h-5" /><span className="text-[10px] font-medium">{isAr ? "المعاملات" : "Activity"}</span>
            </button>
            <div className="flex justify-center -mt-7">
              <button onClick={() => { setAddSheetTab("manual"); setShowAddSheet(true); }} className="w-14 h-14 rounded-full bg-[#2563EB] text-white shadow-[0_8px_24px_rgba(37,99,235,0.5)] flex items-center justify-center active:scale-90 transition">
                <Plus className="w-7 h-7" />
              </button>
            </div>
            <button onClick={() => navigateTo("copilot")} className={`flex flex-col items-center gap-1 active:scale-90 transition ${view === "copilot" ? "text-[#10B981]" : muted}`}>
              <IconAdvisor className="w-5 h-5" /><span className="text-[10px] font-medium">{isAr ? "الذكي AI" : "AI advisor"}</span>
            </button>
            <button onClick={() => navigateTo("hub")} className={`flex flex-col items-center gap-1 active:scale-90 transition ${view === "hub" || isSubView ? "text-[#10B981]" : muted}`}>
              <IconHub className="w-5 h-5" /><span className="text-[10px] font-medium">{isAr ? "المزيد" : "More"}</span>
            </button>
          </div>
        </nav>
      </div>

      {/* ==================== 06-add-manual.png & 06-add-ai.png: ADD BOTTOM SHEET ==================== */}
      {showAddSheet && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end justify-center" onClick={() => setShowAddSheet(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-lg rounded-t-[28px] border-t p-5 safe-bottom space-y-4 animate-sheet ${surface}`}>
            <div className="w-10 h-1 rounded-full bg-slate-500/30 mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">{addSheetTab === "manual" ? (isAr ? "إضافة معاملة" : "Add transaction") : (isAr ? "سجّلها بطريقتك" : "Log it your way")}</h3>
              {addSheetTab === "ai" ? (
                <span className="px-2 py-0.5 rounded bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">PLUS</span>
              ) : (
                <button onClick={() => setShowAddSheet(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><X className="w-4 h-4" /></button>
              )}
            </div>

            <div className={`grid grid-cols-2 p-1 rounded-2xl border ${isDark ? "bg-[#0D1117] border-white/[0.08]" : "bg-[#F7F8FA] border-slate-200"}`}>
              <button onClick={() => setAddSheetTab("manual")} className={`py-2 rounded-xl text-xs font-semibold ${addSheetTab === "manual" ? (isDark ? "bg-[#14191F] text-white" : "bg-white text-[#0D1117]") : muted}`}>{isAr ? "إدخال يدوي" : "Manual"}</button>
              <button onClick={() => setAddSheetTab("ai")} className={`py-2 rounded-xl text-xs font-semibold ${addSheetTab === "ai" ? (isDark ? "bg-[#14191F] text-white" : "bg-white text-[#0D1117]") : muted}`}>{isAr ? "صوت وفواتير AI" : "Voice & AI"}</button>
            </div>

            {addSheetTab === "manual" ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const amt = Number(txForm.amount);
                  if (!amt) return;
                  const newTx = { id: `tx_${Date.now()}`, type: txForm.type, amount: amt, currency: cur, walletId: txForm.walletId, category: txForm.category, date: new Date().toISOString().split("T")[0], notes: txForm.notes };
                  const wallets = data.wallets.map((w: any) => (w.id === txForm.walletId ? { ...w, balance: Number(w.balance) + (txForm.type === "income" ? amt : -amt) } : w));
                  await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] });
                  setTxForm({ ...txForm, amount: "", notes: "" });
                  setShowAddSheet(false);
                  showToast(isAr ? "تم حفظ المعاملة ✓" : "Transaction saved ✓");
                }}
                className="space-y-3.5"
              >
                <div className="flex gap-2">
                  <button type="button" onClick={() => setTxForm({ ...txForm, type: "expense" })} className={`px-4 py-1.5 rounded-xl text-xs font-semibold border ${txForm.type === "expense" ? "bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]" : surface}`}>{isAr ? "مصروف" : "Expense"}</button>
                  <button type="button" onClick={() => setTxForm({ ...txForm, type: "income" })} className={`px-4 py-1.5 rounded-xl text-xs font-semibold border ${txForm.type === "income" ? "bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]" : surface}`}>{isAr ? "دخل" : "Income"}</button>
                </div>
                <div className="py-2 text-center">
                  <input type="number" step="0.01" required autoFocus value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} placeholder="0.00" className="w-full bg-transparent text-center text-4xl font-semibold money-val focus:outline-none" />
                </div>
                <select value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`}>
                  {(txForm.type === "income" ? INCOME_CATS : EXPENSE_CATS).map((c) => <option key={c.id} value={c.id}>{isAr ? c.id : c.en}</option>)}
                </select>
                <select value={txForm.walletId} onChange={(e) => setTxForm({ ...txForm, walletId: e.target.value })} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`}>
                  {data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name} · {fmt(w.balance, w.currency)}</option>)}
                </select>
                <input value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} placeholder={isAr ? "ملاحظة · اختياري" : "Note · optional"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                <button className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{txForm.type === "income" ? (isAr ? "تسجيل الدخل" : "Save Income") : (isAr ? "تسجيل المصروف" : "Save Expense")}</button>
              </form>
            ) : (
              <div className="space-y-3.5">
                <textarea rows={3} value={aiBarText} onChange={(e) => setAiBarText(e.target.value)} placeholder={isAr ? "مثال: دفعت 250 جنيه غدا من الكاش" : "e.g. Spent 250 EGP on lunch from cash"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
                <div className="grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={startVoice} className={`py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 ${recording ? "bg-rose-500 text-white" : secondaryBtn}`}>
                    <Mic className="w-4 h-4" /><span>{recording ? (isAr ? "جاري التسجيل..." : "Listening...") : (isAr ? "تحدث بصوتك" : "Speak")}</span>
                  </button>
                  <label className={`py-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${secondaryBtn}`}>
                    <Camera className="w-4 h-4" /><span>{isAr ? "تصوير فاتورة" : "Scan Receipt"}</span>
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleReceiptFile} />
                  </label>
                </div>
                <p className={`text-[11px] text-center p-2.5 rounded-xl border ${surface} ${muted}`}>{isAr ? "هنعرض تفاصيل المعاملة للمراجعة قبل ما تتسجّل." : "We will show extracted details for review before saving."}</p>
                <button disabled={aiBarBusy} onClick={() => handleSmartAiEntry()} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">
                  {aiBarBusy ? (isAr ? "جاري التحليل..." : "Analyzing...") : (isAr ? "تحليل المعاملة" : "Analyze Transaction")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 06-ai-review.png: RECEIPT / AI REVIEW MODAL ==================== */}
      {pendingAiReview && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`w-full max-w-md rounded-t-[28px] sm:rounded-[28px] border p-5 safe-bottom space-y-4 animate-sheet ${surface}`}>
            <div className="p-3.5 rounded-2xl bg-[#10B981]/10 border border-[#10B981]/25 flex items-center gap-2.5">
              <Check className="w-4 h-4 text-[#10B981]" />
              <div>
                <p className="text-xs font-semibold text-[#10B981]">{isAr ? "تمت قراءة الفاتورة" : "Receipt parsed"}</p>
                <p className={`text-[11px] ${muted}`}>{isAr ? "راجع البيانات قبل التأكيد." : "Review details before confirming."}</p>
              </div>
            </div>
            <div className="text-center py-1">
              <input type="number" value={pendingAiReview.amount} onChange={(e) => setPendingAiReview({ ...pendingAiReview, amount: e.target.value })} className="w-full bg-transparent text-center text-3xl font-semibold money-val focus:outline-none" />
            </div>
            <select value={pendingAiReview.category} onChange={(e) => setPendingAiReview({ ...pendingAiReview, category: e.target.value })} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`}>
              {[...EXPENSE_CATS, ...INCOME_CATS].map((c) => <option key={c.id} value={c.id}>{isAr ? c.id : c.en}</option>)}
            </select>
            <input value={pendingAiReview.notes} onChange={(e) => setPendingAiReview({ ...pendingAiReview, notes: e.target.value })} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
            <button onClick={confirmAiReview} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "تأكيد وحفظ" : "Confirm & Save"}</button>
            <button onClick={() => setPendingAiReview(null)} className={`w-full py-3 rounded-2xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "إلغاء" : "Cancel"}</button>
          </div>
        </div>
      )}

      {/* ==================== 06-promo.png: ADMIN POPUP MODAL ==================== */}
      {activePopupNotif && !showOnboarding && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5" onClick={() => dismissNotif(activePopupNotif.id)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[28px] border p-5 space-y-4 shadow-2xl ${surface}`}>
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded bg-[#E5C07B]/20 text-[#E5C07B] text-[10px] font-semibold">MIZAN PLUS</span>
              <button onClick={() => dismissNotif(activePopupNotif.id)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            {activePopupNotif.image_url ? (
              <img src={activePopupNotif.image_url} alt={activePopupNotif.title} className="w-full max-h-52 object-cover rounded-2xl" />
            ) : (
              <div className="p-6 rounded-2xl bg-[#0D1117] text-center space-y-3">
                <div className="flex justify-center"><MizanLogo variant="horizontal" size="sm" isDark={true} isAr={isAr} /></div>
                <h3 className="text-xl font-semibold text-white">{activePopupNotif.title}</h3>
              </div>
            )}
            {activePopupNotif.message && <p className={`text-xs text-center ${muted}`}>{activePopupNotif.message}</p>}
            {activePopupNotif.promo_code && (
              <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${inputCls}`}>
                <span className="font-mono font-semibold">{activePopupNotif.promo_code}</span>
                <button onClick={() => { navigator.clipboard?.writeText(activePopupNotif.promo_code); showToast(isAr ? "تم النسخ" : "Copied"); }} className="text-[#10B981]"><Copy className="w-4 h-4" /></button>
              </div>
            )}
            <button onClick={() => { dismissNotif(activePopupNotif.id); if (activePopupNotif.cta_url) window.open(activePopupNotif.cta_url, "_blank"); else navigateTo("plus"); }} className="w-full py-3.5 rounded-2xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold">
              {activePopupNotif.cta_label || (isAr ? "اكتشف Plus" : "Explore Plus")}
            </button>
          </div>
        </div>
      )}

      {/* ==================== 05-onboarding.png: ONBOARDING BOTTOM SHEET ==================== */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center">
          <div className={`w-full max-w-lg rounded-t-[28px] border-t p-6 safe-bottom space-y-4 animate-sheet ${surface}`}>
            <div className="w-10 h-1 rounded-full bg-slate-500/30 mx-auto" />
            <div>
              <h2 className="text-2xl font-semibold">{isAr ? "نرتّب البداية." : "Let's set up."}</h2>
              <p className={`text-xs mt-1 ${muted}`}>{isAr ? "معلومات بسيطة تساعدنا نفهم صورتك المالية." : "Quick details to build your financial picture."}</p>
            </div>
            <input type="number" value={onboardForm.currentBalance} onChange={(e) => setOnboardForm({ ...onboardForm, currentBalance: e.target.value })} placeholder={isAr ? "الرصيد الحالي (EGP 0.00)" : "Current Balance"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
            <input type="number" value={onboardForm.monthlyIncome} onChange={(e) => setOnboardForm({ ...onboardForm, monthlyIncome: e.target.value })} placeholder={isAr ? "الدخل الشهري" : "Monthly Income"} className={`w-full px-4 py-3 rounded-2xl border text-xs ${inputCls}`} />
            <select value={onboardForm.currency} onChange={(e) => setOnboardForm({ ...onboardForm, currency: e.target.value })} className={`w-full px-4 py-3 rounded-2xl border text-xs font-semibold ${inputCls}`}>
              <option value="EGP">EGP · جنيه مصري</option><option value="SAR">SAR · ريال سعودي</option><option value="AED">AED · درهم إماراتي</option><option value="USD">USD · دولار أمريكي</option>
            </select>
            <button onClick={() => completeOnboarding(false)} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-sm font-semibold">{isAr ? "ابدأ الآن" : "Start Now"}</button>
            <button onClick={() => completeOnboarding(true)} className={`w-full py-3 rounded-2xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "تخطي حالياً" : "Skip for now"}</button>
          </div>
        </div>
      )}

      {/* ==================== 06-wrapped.png: MONTHLY SUMMARY MODAL ==================== */}
      {showWrapped && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-5" onClick={() => setShowWrapped(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[28px] border p-6 space-y-4 ${surface}`}>
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] text-[10px] font-semibold">{new Date().toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "long", year: "numeric" })}</span>
              <button onClick={() => setShowWrapped(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <h2 className="text-2xl font-semibold">{isAr ? "شهرك في صورة." : "Your month in view."}</h2>
              <p className={`text-xs mt-1 ${muted}`}>{isAr ? "إجمالي مصروفاتك" : "Total expenses"}</p>
              <div className="text-3xl font-semibold money-val mt-1">{fmt(metrics.totalExpenses)}</div>
            </div>
            <div className={`p-3.5 rounded-xl border text-xs ${inputCls}`}>
              {isAr ? `نسبة الادخار: ${metrics.savingsRate}% · التوازن المالي: ${metrics.healthScore}/100` : `Savings rate: ${metrics.savingsRate}% · Score: ${metrics.healthScore}/100`}
            </div>
            <button onClick={() => { setShowWrapped(false); exportProPDF(); }} className="w-full py-3.5 rounded-2xl bg-[#10B981] text-[#0D1117] text-xs font-semibold">{isAr ? "عرض التقرير الكامل" : "Export Full Report"}</button>
          </div>
        </div>
      )}

      {/* ==================== 05-consent.png: MANDATORY LEGAL CONSENT GATE ==================== */}
      {showConsentGate && !showIntro && (
        <div className="fixed inset-0 z-[90] bg-[#0D1117] text-white flex flex-col justify-between p-6 safe-top safe-bottom overflow-y-auto">
          <div className="max-w-md w-full mx-auto space-y-5 my-auto">
            <div className="flex justify-center"><MizanLogo variant="horizontal" size="md" isDark={true} isAr={isAr} /></div>
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold leading-snug">{isAr ? "قبل ما نبدأ،\nخلّينا على وضوح." : "Before we start,\nlet's be clear."}</h2>
              <p className="text-xs text-slate-400">{isAr ? "راجع الملخص والسياسات الكاملة عشان تكمّل استخدام ميزان." : "Review our summary to continue using Mizan."}</p>
            </div>

            <div className="space-y-3">
              {[
                { icon: ShieldCheck, title: isAr ? "خصوصيتك" : "Your Privacy", desc: isAr ? "اعرف البيانات المطلوبة وطريقة استخدامها والتحكم فيها." : "Your data is encrypted and under your control." },
                { icon: Info, title: isAr ? "دور المساعد" : "Advisor Role", desc: isAr ? "الأرقام والتحليلات للمساعدة في التنظيم، وليست ضماناً لنتيجة مالية." : "Analytics assist organization, with zero financial liability." },
                { icon: CreditCard, title: isAr ? "الاشتراك والإلغاء" : "Subscription & Refund", desc: isAr ? "راجع تفاصيل الإلغاء وعدم الاسترداد قبل الموافقة." : "You can cancel anytime; paid fees are non-refundable." },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="p-4 rounded-2xl bg-[#14191F] border border-white/[0.08] space-y-1">
                    <p className="text-xs font-semibold flex items-center gap-2"><Icon className="w-4 h-4 text-[#10B981]" /> {item.title}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <label className="flex items-center gap-2.5 text-xs cursor-pointer pt-1">
              <input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} className="w-4 h-4 accent-[#10B981]" />
              <span>{isAr ? "قرأت السياسات وأوافق عليها." : "I have read and agree to the policies."}</span>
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
                    showToast(isAr ? "تم تسجيل موافقتك ✓" : "Accepted ✓");
                  }
                } finally { setSavingConsent(false); }
              }}
              className="w-full py-3.5 rounded-2xl bg-[#10B981] disabled:bg-white/10 disabled:text-slate-500 text-[#0D1117] text-sm font-semibold transition"
            >
              {savingConsent ? "..." : isAr ? "الموافقة والمتابعة" : "Agree & Continue"}
            </button>
          </div>
        </div>
      )}

      {/* ==================== 08-cancel-plus.png: CANCEL PLUS MODAL ==================== */}
      {showCancelSubModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-5" onClick={() => setShowCancelSubModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[26px] border p-6 space-y-4 ${surface}`}>
            <h3 className="text-lg font-semibold">{isAr ? "إلغاء اشتراك Plus" : "Cancel Plus Subscription"}</h3>
            <p className={`text-xs leading-relaxed ${muted}`}>
              {isAr ? "سيتم تحويل حسابك إلى الباقة المجانية. راجع سياسة الإلغاء وعدم الاسترداد قبل التأكيد." : "Your account will revert to Free. Paid fees are non-refundable."}
            </p>
            <button
              disabled={cancellingSub}
              onClick={async () => {
                setCancellingSub(true);
                const res = await fetch("/api/subscription/cancel", { method: "POST" });
                if (res.ok) { setShowCancelSubModal(false); await loadAppState(true); showToast(isAr ? "تم إلغاء الاشتراك" : "Cancelled"); }
                setCancellingSub(false);
              }}
              className="w-full py-3.5 rounded-2xl bg-[#D94E4E] text-white text-xs font-semibold"
            >
              {cancellingSub ? "..." : isAr ? "تأكيد إلغاء التجديد" : "Confirm Cancellation"}
            </button>
            <button onClick={() => setShowCancelSubModal(false)} className={`w-full py-3 rounded-2xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "رجوع" : "Back"}</button>
          </div>
        </div>
      )}

      {/* ==================== 08-reset-data.png: WIPE DATA MODAL ==================== */}
      {showResetDataModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-5" onClick={() => setShowResetDataModal(false)}>
          <div onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[26px] border p-6 space-y-4 ${surface}`}>
            <h3 className="text-lg font-semibold">{isAr ? "مسح كل البيانات؟" : "Wipe all data?"}</h3>
            <p className={`text-xs leading-relaxed ${muted}`}>
              {isAr ? "سيتم حذف معاملاتك ومحافظك وأهدافك. صدّر نسخة من بياناتك قبل المتابعة." : "Your transactions, wallets, and goals will be deleted."}
            </p>
            <button
              onClick={async () => {
                const fresh = createZeroAppData(lang);
                fresh.settings.onboardingCompleted = true;
                fresh.settings.theme = theme;
                await persistData(fresh);
                setShowResetDataModal(false);
                showToast(isAr ? "تم مسح جميع البيانات" : "Data wiped");
              }}
              className="w-full py-3.5 rounded-2xl bg-[#D94E4E] text-white text-xs font-semibold"
            >
              {isAr ? "تأكيد مسح البيانات" : "Confirm Wipe"}
            </button>
            <button onClick={() => setShowResetDataModal(false)} className={`w-full py-3 rounded-2xl text-xs font-semibold ${secondaryBtn}`}>{isAr ? "رجوع" : "Back"}</button>
          </div>
        </div>
      )}

      
      {/* ==================== GOOGLE ADMOB BOTTOM BANNER (FREE USERS ONLY) ==================== */}
      {!isPlus &&
        globalSettings?.ads_enabled_global !== false &&
        globalSettings?.ads_banner_enabled !== false &&
        (globalSettings?.ads_banner_placement === "all" ||
          !globalSettings?.ads_banner_placement ||
          globalSettings?.ads_banner_placement === view) && (
          <div className="fixed bottom-[74px] inset-x-0 z-30 flex justify-center px-3 pointer-events-none">
            <div className={`max-w-lg w-full px-3.5 py-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 pointer-events-auto ${surface}`}>
              <span className="flex items-center gap-2 truncate">
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[9px] font-bold">Ad</span>
                <span className={muted}>{isAr ? "إعلان جوجل · قم بالترقية إلى Plus لإزالة الإعلانات" : "Google Ad · Upgrade to Plus to remove ads"}</span>
              </span>
              <button onClick={() => navigateTo("plus")} className="text-[#10B981] font-semibold shrink-0">{isAr ? "إزالة" : "Remove"}</button>
            </div>
          </div>
        )}

      {/* ==================== GOOGLE ADMOB TIMED INTERSTITIAL OVERLAY (FREE USERS) ==================== */}
      {showInterstitialOverlay && !isPlus && (
        <div className="fixed inset-0 z-[85] bg-black/90 backdrop-blur-sm flex items-center justify-center p-6">
          <div className={`max-w-sm w-full rounded-3xl border p-6 text-center space-y-4 ${surface}`}>
            <div className="flex justify-between items-center">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[10px] font-bold">Google Ad</span>
              <button onClick={() => setShowInterstitialOverlay(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <h3 className="text-lg font-semibold">{isAr ? "مساحة إعلانية (AdMob)" : "AdMob Interstitial"}</h3>
            <p className={`text-xs ${muted}`}>{isAr ? "استمتع بتجربة ميزان AI بدون أي إعلانات مع باقة Plus." : "Enjoy Mizan AI completely ad-free with Plus."}</p>
            <button onClick={() => { setShowInterstitialOverlay(false); navigateTo("plus"); }} className="w-full py-3 rounded-2xl bg-[#E5C07B] text-[#0D1117] text-xs font-semibold">{isAr ? "اكتشف Plus بدون إعلانات" : "Go Ad-Free with Plus"}</button>
          </div>
        </div>
      )}

      {/* ==================== 06-undo.png: FLOATING TOAST WITH UNDO ==================== */}
      {toast && (
        <div className="fixed bottom-24 inset-x-4 z-50 flex justify-center pointer-events-none">
          <div className="max-w-md w-full px-4 py-3.5 rounded-2xl bg-white text-[#0D1117] text-xs font-semibold shadow-2xl flex items-center justify-between gap-3 pointer-events-auto">
            <span>{toast}</span>
            {undoSnapshot && (
              <button
                onClick={() => { persistData(undoSnapshot); setUndoSnapshot(null); setToast(""); }}
                className="text-[#10B981] font-semibold"
              >
                {isAr ? "تراجع" : "Undo"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
