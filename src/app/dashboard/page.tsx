// @ts-nocheck
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Users,
  CalendarClock,
  PiggyBank,
  Sliders,
  Bot,
  UserCog,
  Crown,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Download,
  Plus,
  Sparkles,
  LogOut,
  Menu,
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
  Wifi,
  WifiOff,
  Scale,
  Split,
  Megaphone,
  BarChart3,
  Undo2,
  Zap,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePlan, isAccountBlocked } from "@/lib/plan-limits";
import { initAdsForUser, maybeShowInterstitialAd } from "@/lib/admob";
import { requestAndScheduleReminders, syncHomeWidgetData } from "@/lib/native-features";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";

type Lang = "ar" | "en";
type Theme = "light" | "dark";
type TabId =
  | "dashboard"
  | "wallets"
  | "transactions"
  | "debts"
  | "obligations"
  | "savings"
  | "tools"
  | "simulator"
  | "copilot"
  | "plus"
  | "profile";
type SettingsSubTab = "account" | "subscription" | "security" | "privacy" | "danger";

const EXPENSE_CATS = [
  { id: "أكل وشرب", en: "Food & Dining", color: "bg-amber-500" },
  { id: "مواصلات", en: "Transport", color: "bg-blue-500" },
  { id: "فواتير وإنترنت", en: "Bills & Internet", color: "bg-purple-500" },
  { id: "سكن وإيجار", en: "Housing & Rent", color: "bg-pink-500" },
  { id: "تعليم وتطوير", en: "Education", color: "bg-emerald-500" },
  { id: "صحة وعلاج", en: "Health & Medical", color: "bg-rose-500" },
  { id: "تسوق وملابس", en: "Shopping", color: "bg-teal-500" },
  { id: "ترفيه وقهوة", en: "Coffee & Leisure", color: "bg-orange-500" },
  { id: "أقساط وديون", en: "Installments & Debts", color: "bg-slate-500" },
  { id: "أخرى", en: "Other", color: "bg-indigo-500" },
];

const INCOME_CATS = [
  { id: "مرتب شهري", en: "Monthly Salary" },
  { id: "عمل حر ومشاريع", en: "Freelance & Projects" },
  { id: "تحصيل ديون", en: "Debt Collection" },
  { id: "بونص وحوافز", en: "Bonus & Incentives" },
  { id: "أرباح استثمار", en: "Investment Returns" },
];

const ARAB_COUNTRIES = [
  "مصر", "السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "عمان",
  "الأردن", "المغرب", "الجزائر", "تونس", "العراق", "لبنان", "فلسطين", "أخرى",
];

const ALL_NAV_ITEMS: { id: TabId; icon: any; ar: string; en: string; shortAr: string; shortEn: string; freeOnly?: boolean }[] = [
  { id: "dashboard", icon: LayoutDashboard, ar: "لوحة التحكم", en: "Dashboard", shortAr: "الرئيسية", shortEn: "Home" },
  { id: "wallets", icon: Wallet, ar: "المحافظ والحسابات", en: "Wallets", shortAr: "المحافظ", shortEn: "Wallets" },
  { id: "transactions", icon: ArrowLeftRight, ar: "المعاملات والمتكررة", en: "Transactions", shortAr: "المعاملات", shortEn: "Ledger" },
  { id: "debts", icon: Users, ar: "الديون وتقسيم الفواتير", en: "Debts & Split", shortAr: "الديون", shortEn: "Debts" },
  { id: "obligations", icon: CalendarClock, ar: "الأقساط والاشتراكات", en: "Obligations", shortAr: "الالتزامات", shortEn: "Bills" },
  { id: "savings", icon: PiggyBank, ar: "المدخرات والذهب والزكاة", en: "Savings & Gold", shortAr: "المدخرات", shortEn: "Assets" },
  { id: "tools", icon: Trophy, ar: "الجمعيات والتحديات والسفر", en: "Gam'eya & Trips", shortAr: "أدوات", shortEn: "Tools" },
  { id: "simulator", icon: Sliders, ar: "محاكي القرارات", en: "Simulator", shortAr: "المحاكي", shortEn: "Sim" },
  { id: "copilot", icon: Bot, ar: "المستشار الذكي AI", en: "AI Advisor", shortAr: "الذكي AI", shortEn: "AI" },
  { id: "plus", icon: Crown, ar: "الترقية إلى بلس", en: "Upgrade to Plus", shortAr: "بلس", shortEn: "Plus", freeOnly: true },
  { id: "profile", icon: UserCog, ar: "الإعدادات والحساب", en: "Settings", shortAr: "الإعدادات", shortEn: "Settings" },
];

function createZeroAppData(lang: Lang = "ar") {
  return {
    settings: {
      lang,
      theme: "light" as Theme,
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
    },
    wallets: [{ id: "w_cash", name: lang === "en" ? "Cash Wallet" : "كاش (المحفظة)", balance: 0, currency: "EGP" }],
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
      { id: "qp1", label: lang === "en" ? "Coffee" : "قهوة", amount: 45, category: "ترفيه وقهوة" },
      { id: "qp2", label: lang === "en" ? "Transport" : "مواصلات", amount: 35, category: "مواصلات" },
      { id: "qp3", label: lang === "en" ? "Lunch" : "غدا", amount: 120, category: "أكل وشرب" },
    ],
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [pinAttempt, setPinAttempt] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("dashboard");
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>("account");

  const [profile, setProfile] = useState<any>(null);
  const [globalSettings, setGlobalSettings] = useState<any>(null);
  const [adminNotifications, setAdminNotifications] = useState<any[]>([]);
  const [data, setData] = useState<any>(createZeroAppData("ar"));
  const [toast, setToast] = useState("");
  const [undoSnapshot, setUndoSnapshot] = useState<any>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [refreshingPull, setRefreshingPull] = useState(false);

  // Modals
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showWrapped, setShowWrapped] = useState(false);
  const [onboardForm, setOnboardForm] = useState({ currency: "EGP", currentBalance: "", monthlyIncome: "", monthlySavings: "" });

  // Account Form
  const [accountName, setAccountName] = useState("");
  const [accountCountry, setAccountCountry] = useState("");
  const [accountAge, setAccountAge] = useState("");
  const [accountGender, setAccountGender] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Quick AI / Voice / Receipt OCR
  const [aiBarText, setAiBarText] = useState("");
  const [aiBarBusy, setAiBarBusy] = useState(false);
  const [recording, setRecording] = useState(false);

  // Filters
  const [txSearch, setTxSearch] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState("all");

  // All Forms
  const [showTxModal, setShowTxModal] = useState(false);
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
  const theme: Theme = data?.settings?.theme === "dark" ? "dark" : "light";
  const isDark = theme === "dark";
  const isAr = lang === "ar";
  const isPlus = normalizePlan(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle) === "plus";
  const cur = data?.settings?.baseCurrency || "EGP";

  const NAV_ITEMS = useMemo(() => ALL_NAV_ITEMS.filter((item) => !(item.freeOnly && isPlus)), [isPlus]);

  useEffect(() => {
    if (isPlus && tab === "plus") {
      setTab("profile");
      setSettingsSubTab("subscription");
    }
  }, [isPlus, tab]);

  const showToast = (msg: string, prevDataForUndo?: any) => {
    setToast(msg);
    if (prevDataForUndo) {
      setUndoSnapshot(prevDataForUndo);
    } else {
      setUndoSnapshot(null);
    }
    setTimeout(() => {
      setToast((curT) => (curT === msg ? "" : curT));
      setUndoSnapshot((curU: any) => (curU === prevDataForUndo ? null : curU));
    }, 4500);
  };

  const handleUndoDelete = async () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot;
    setUndoSnapshot(null);
    setToast("");
    await persistData(restored);
    showToast(isAr ? "تم التراجع واسترجاع العنصر!" : "Restored!");
  };

  // Android Back Button & Browser History support
  useEffect(() => {
    const handlePop = () => {
      if (showTxModal) { setShowTxModal(false); return; }
      if (showWrapped) { setShowWrapped(false); return; }
      if (sidebarOpen) { setSidebarOpen(false); return; }
      if (tab !== "dashboard") { setTab("dashboard"); return; }
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [showTxModal, showWrapped, sidebarOpen, tab]);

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
      if (Array.isArray(json?.notifications)) setAdminNotifications(json.notifications);
      if (json?.profile) {
        setProfile(json.profile);
        setAccountName(json.profile.full_name || "");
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

      // Auto Recurring Transactions for current month
      const currentMonthKey = new Date().toISOString().slice(0, 7);
      let recurringAdded = 0;
      const updatedRecurring = (merged.recurring || []).map((r: any) => {
        if (r.lastRunMonth !== currentMonthKey) {
          recurringAdded += 1;
          const wId = merged.wallets[0]?.id || "w_cash";
          merged.transactions = [
            {
              id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              type: r.type,
              amount: Number(r.amount),
              currency: merged.settings.baseCurrency,
              walletId: wId,
              category: r.category,
              date: new Date().toISOString().split("T")[0],
              notes: `${r.notes || r.category} (تلقائي)`,
            },
            ...(merged.transactions || []),
          ];
          merged.wallets = merged.wallets.map((w: any) =>
            w.id === wId ? { ...w, balance: Number(w.balance) + (r.type === "income" ? Number(r.amount) : -Number(r.amount)) } : w
          );
          return { ...r, lastRunMonth: currentMonthKey };
        }
        return r;
      });
      if (recurringAdded > 0) {
        merged.recurring = updatedRecurring;
        persistData(merged);
      }

      setData(merged);
      localStorage.setItem("mizan_cached_data", JSON.stringify(merged));
      if (!silent && merged.settings.biometricLock && merged.settings.appPin) setIsLocked(true);
      if (!merged.settings.onboardingCompleted) setShowOnboarding(true);
    } catch {
      const cached = localStorage.getItem("mizan_cached_data");
      if (cached) setData(JSON.parse(cached));
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadAppState();
    const onFocus = () => loadAppState(true);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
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

  async function logQuickPreset(preset: any) {
    const amt = Number(preset.amount) || 0;
    if (!amt) return;
    const wId = data.wallets[0]?.id || "w_cash";
    const newTx = {
      id: `tx_${Date.now()}`,
      type: "expense",
      amount: amt,
      currency: cur,
      walletId: wId,
      category: preset.category || "أخرى",
      date: new Date().toISOString().split("T")[0],
      notes: preset.label,
    };
    const wallets = data.wallets.map((w: any) => (w.id === wId ? { ...w, balance: Number(w.balance) - amt } : w));
    await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] });
    showToast(isAr ? `تم تسجيل ${preset.label} (${fmt(amt)})` : `Logged ${preset.label} (${fmt(amt)})`);
    maybeShowInterstitialAd(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle, globalSettings?.ads_enabled_global ?? true);
  }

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

  const catLabel = (id: string) => {
    const f = [...EXPENSE_CATS, ...INCOME_CATS].find((c) => c.id === id);
    return f ? (isAr ? f.id : f.en) : id;
  };

  const metrics = useMemo(() => {
    const totalLiquidity = (data.wallets || []).reduce((s: number, w: any) => s + (Number(w.balance) || 0), 0);
    const remInsMonth = (data.installments || []).filter((i: any) => !i.paidThisMonth && Number(i.paidMonths) < Number(i.totalMonths)).reduce((s: number, i: any) => s + Number(i.monthlyAmount || 0), 0);
    const monthlySubs = (data.subscriptions || []).reduce((s: number, x: any) => s + (x.cycle === "yearly" ? Number(x.amount || 0) / 12 : Number(x.amount || 0)), 0);
    const reserved = Number(data.settings?.reservedSavingsMonthly) || 0;
    const safeToSpend = totalLiquidity - (remInsMonth + monthlySubs + reserved);
    syncHomeWidgetData(safeToSpend, cur);

    const nowMonth = new Date().toISOString().slice(0, 7);
    const prevDate = new Date();
    prevDate.setMonth(prevDate.getMonth() - 1);
    const prevMonth = prevDate.toISOString().slice(0, 7);

    const thisMonthExpByCat: Record<string, number> = {};
    const prevMonthExpByCat: Record<string, number> = {};
    let totalIncome = 0;
    let totalExpenses = 0;

    (data.transactions || []).forEach((t: any) => {
      const amt = Number(t.amount) || 0;
      if (t.type === "income") totalIncome += amt;
      else {
        totalExpenses += amt;
        const mKey = (t.date || "").slice(0, 7);
        if (mKey === nowMonth || !mKey) thisMonthExpByCat[t.category] = (thisMonthExpByCat[t.category] || 0) + amt;
        else if (mKey === prevMonth) prevMonthExpByCat[t.category] = (prevMonthExpByCat[t.category] || 0) + amt;
      }
    });

    const momChanges: { cat: string; diffPct: number; current: number; prev: number }[] = [];
    const leakAlerts: string[] = [];
    Object.entries(thisMonthExpByCat).forEach(([cat, curVal]) => {
      const prevVal = prevMonthExpByCat[cat] || 0;
      if (prevVal > 0) {
        const diffPct = Math.round(((curVal - prevVal) / prevVal) * 100);
        momChanges.push({ cat, diffPct, current: curVal, prev: prevVal });
        if (diffPct >= 30) {
          leakAlerts.push(isAr ? `تنبيه تسرب مالي: صرفك على "${cat}" زاد بنسبة ${diffPct}% عن الشهر الماضي!` : `Leak Alert: "${catLabel(cat)}" spiked ${diffPct}% vs last month!`);
        }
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

    return {
      totalLiquidity, safeToSpend, totalIncome, totalExpenses, debtsOwe, debtsOwed,
      goalsSaved, assetsVal, netWorth, savingsRate, healthScore, expByCat: thisMonthExpByCat,
      momChanges, leakAlerts, remInsMonth, monthlySubs, reserved, effectiveIncome,
      nisabValue, zakatableWealth, zakatDue, budget503020, hourlyWage,
    };
  }, [data, cur, isAr]);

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

  async function askSimulatorAI() {
    if (!isPlus) { setTab("plus"); return; }
    setSimAiBusy(true);
    setSimAiReply("");
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `هل تنصحني بشراء "${sim.name || "منتج"}" بسعر ${sim.price} ${cur} بطريقة ${sim.mode === "cash" ? "الكاش" : `التقسيط (مقدم ${sim.downPayment} وقسط ${Math.round(simProjection.monthlyIns)} لمدة ${sim.months} شهر)`}؟`,
          context: { currency: cur, safeToSpend: metrics.safeToSpend, income: metrics.effectiveIncome, expenses: metrics.totalExpenses },
        }),
      });
      const json = await res.json();
      setSimAiReply(json?.reply || json?.error || "تعذر الحصول على التوصية.");
    } finally { setSimAiBusy(false); }
  }

  async function askDebtPayoffPlan() {
    if (!isPlus) { setTab("plus"); return; }
    setTab("copilot");
    const msg = isAr ? "اعمل لي أسرع خطة عملية لسداد ديوني وأقساطي الحالية بأقل ضغط على دخلي الشهري." : "Create a fast payoff plan for my debts and installments.";
    setChatHistory((prev) => [...prev, { role: "user", text: msg }]);
    setChatBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: msg, context: { currency: cur, income: metrics.effectiveIncome, debts: data.debts, installments: data.installments } }),
      });
      const json = await res.json();
      setChatHistory((prev) => [...prev, { role: "ai", text: json?.reply || json?.error || "Error" }]);
    } finally { setChatBusy(false); }
  }

  async function handleSmartAiEntry(imageBase64?: string, imageMimeType?: string) {
    if (!isPlus) { setTab("plus"); return; }
    if (!aiBarText.trim() && !imageBase64) return;
    setAiBarBusy(true);
    try {
      const res = await fetch("/api/ai/parse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: aiBarText, imageBase64, imageMimeType }) });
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
    if (!SR) { showToast(isAr ? "الصوت غير مدعوم هنا" : "Voice not supported"); return; }
    const rec = new SR();
    rec.lang = isAr ? "ar-EG" : "en-US";
    rec.onstart = () => setRecording(true);
    rec.onend = () => setRecording(false);
    rec.onresult = (e: any) => setAiBarText((prev) => `${prev ? prev + " " : ""}${e.results[0][0].transcript}`);
    rec.start();
  }

  function exportProPDF() {
    if (!isPlus) { setTab("plus"); showToast(isAr ? "تقارير PDF لباقة Plus فقط" : "PDF is Plus only"); return; }
    const win = window.open("", "_blank");
    if (!win) return;
    const rowsHtml = (data.transactions || []).slice(0, 50).map((t: any) => `<tr><td>${t.date}</td><td>${catLabel(t.category)}</td><td>${t.notes || "-"}</td><td style="color:${t.type === "income" ? "#059669" : "#e11d48"};font-weight:bold">${t.type === "income" ? "+" : "-"}${fmt(t.amount, t.currency)}</td></tr>`).join("");
    win.document.write(`<html dir="${isAr ? "rtl" : "ltr"}"><head><title>تقرير ميزان AI</title><style>body{font-family:sans-serif;padding:30px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #e2e8f0;padding:8px;text-align:right;font-size:13px}th{background:#f8fafc}</style></head><body><h1>تقرير ميزان AI — ${profile?.full_name || ""}</h1><p>السيولة: ${fmt(metrics.totalLiquidity)} | المتاح بأمان: ${fmt(metrics.safeToSpend)} | المصاريف: ${fmt(metrics.totalExpenses)}</p><table><thead><tr><th>التاريخ</th><th>الفئة</th><th>الوصف</th><th>المبلغ</th></tr></thead><tbody>${rowsHtml}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`);
    win.document.close();
  }

  function exportCSV() {
    const rows = [["Date", "Type", "Amount", "Category", "Notes"], ...(data.transactions || []).map((t: any) => [t.date, t.type, t.amount, t.category, (t.notes || "").replace(/,/g, " ")])];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8;" }));
    a.download = "mizan-ai-report.csv";
    a.click();
  }

  function exportJSON() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "mizan-ai-backup.json";
    a.click();
  }

  async function handleRequestPlus(cycle: "monthly" | "yearly" | "lifetime") {
    setUpgradeBusy(true);
    const price = cycle === "lifetime" ? globalSettings?.plus_lifetime_price || 2499 : cycle === "yearly" ? globalSettings?.plus_yearly_price || 999 : globalSettings?.plus_monthly_price || 99;
    try {
      const res = await fetch("/api/payments/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ method: `Google Play (${cycle})`, amount: price, billingCycle: cycle }) });
      if (res.ok) showToast(isAr ? "تم إرسال طلب الاشتراك بنجاح!" : "Request sent!");
    } finally { setUpgradeBusy(false); }
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const bgPage = isDark ? "bg-[#0B0F19] text-slate-100" : "bg-slate-50 text-slate-900";
  const cardCls = isDark ? "bg-[#131A2A] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900 shadow-xs";
  const inputCls = isDark ? "bg-[#0B0F19] border-slate-700 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400";
  const subText = isDark ? "text-slate-400" : "text-slate-500";
  const activeNav = ALL_NAV_ITEMS.find((n) => n.id === tab) || ALL_NAV_ITEMS[0];

  if (isLocked) {
    return (
      <div dir={isAr ? "rtl" : "ltr"} className="min-h-screen bg-[#0F172A] text-white flex items-center justify-center p-6">
        <div className="max-w-xs w-full bg-[#1E293B] border border-slate-700 rounded-3xl p-6 text-center space-y-4">
          <Fingerprint className="w-12 h-12 text-emerald-400 mx-auto" />
          <h2 className="text-lg font-extrabold">{isAr ? "التطبيق مقفول" : "Locked"}</h2>
          <input type="password" value={pinAttempt} onChange={(e) => setPinAttempt(e.target.value)} placeholder="PIN" className="w-full px-4 py-3 rounded-xl bg-[#0F172A] border border-slate-700 text-center text-lg" />
          <button onClick={() => { if (pinAttempt === data.settings.appPin) { setIsLocked(false); setPinAttempt(""); } else showToast("PIN غير صحيح"); }} className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm">فتح</button>
        </div>
      </div>
    );
  }

  const blockInfo = isAccountBlocked(profile?.account_status, profile?.suspended_until);
  if (!loading && blockInfo.blocked) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-3xl p-6 text-center space-y-4 shadow-xl">
          <Ban className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="text-lg font-extrabold">{blockInfo.effectiveStatus === "banned" ? "تم حظر حسابك نهائياً" : "حسابك موقوف مؤقتاً"}</h1>
          {profile?.ban_reason && <p className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl font-bold">{profile.ban_reason}</p>}
          <button onClick={signOut} className="w-full py-3 rounded-xl bg-slate-900 text-white text-xs font-bold">تسجيل الخروج</button>
        </div>
      </div>
    );
  }

  if (!loading && globalSettings?.maintenance_mode && profile?.role !== "admin") {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-amber-200 rounded-3xl p-6 text-center space-y-4 shadow-xl">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-extrabold">التطبيق تحت الصيانة</h1>
          <p className="text-xs text-slate-600">{globalSettings.maintenance_message}</p>
        </div>
      </div>
    );
  }

  if (!loading && globalSettings?.force_update_enabled && profile?.role !== "admin") {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-blue-200 rounded-3xl p-6 text-center space-y-4 shadow-xl">
          <Rocket className="w-10 h-10 text-blue-600 mx-auto" />
          <h1 className="text-lg font-extrabold text-slate-900">يتوفر تحديث جديد ومهم لتطبيق ميزان AI</h1>
          <p className="text-xs text-slate-600">يرجى تحديث التطبيق من Google Play للاستمرار والاستمتاع بأحدث الميزات والتحسينات.</p>
          {globalSettings.force_update_url && (
            <a href={globalSettings.force_update_url} target="_blank" rel="noreferrer" className="block w-full py-3 rounded-xl bg-blue-600 text-white text-xs font-extrabold">
              تحديث التطبيق الآن
            </a>
          )}
        </div>
      </div>
    );
  }

  // Skeleton Loading UI (Fast Native Feel)
  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 p-4 sm:p-6 max-w-6xl mx-auto space-y-5 animate-pulse">
        <div className="h-14 rounded-2xl bg-slate-200 w-full" />
        <div className="h-28 rounded-2xl bg-slate-200 w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-44 rounded-2xl bg-slate-200" />
          <div className="h-44 rounded-2xl bg-slate-200" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex ${bgPage} transition-colors duration-200`}
      onTouchStart={(e) => { if (window.scrollY === 0) setTouchStartY(e.touches[0].clientY); }}
      onTouchEnd={async (e) => {
        if (touchStartY !== null && e.changedTouches[0].clientY - touchStartY > 90 && window.scrollY === 0) {
          setRefreshingPull(true);
          await loadAppState(true);
          setRefreshingPull(false);
          showToast(isAr ? "تم تحديث البيانات والأسعار" : "Refreshed!");
        }
        setTouchStartY(null);
      }}
    >
      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-black/50 z-40 lg:hidden" />}

      {/* Sidebar */}
      <aside className={`fixed top-0 bottom-0 z-50 w-72 bg-[#0F172A] text-slate-100 flex flex-col shadow-2xl transition-transform duration-300 ${isAr ? "right-0" : "left-0"} ${sidebarOpen ? "translate-x-0" : isAr ? "translate-x-full lg:translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center font-extrabold text-white">M</div>
            <div>
              <h1 className="text-lg font-extrabold text-white">{isAr ? "ميزان" : "Mizan"} <span className="text-blue-400 text-xs">AI</span></h1>
              <p className="text-[11px] text-amber-400 font-bold">{isPlus ? (profile?.plan_billing_cycle === "lifetime" ? "Plus Lifetime" : "Plus Active") : "Free Edition"}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 text-slate-400"><X className="w-5 h-5" /></button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button key={item.id} onClick={() => { setTab(item.id); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${active ? "bg-blue-600 text-white shadow-lg" : item.id === "plus" ? "text-amber-300 hover:bg-amber-500/10" : "text-slate-300 hover:bg-slate-800"}`}>
                <Icon className="w-4 h-4" /><span>{isAr ? item.ar : item.en}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button onClick={() => setShowWrapped(true)} className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-l from-indigo-600 to-blue-600 text-white text-xs font-bold flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300" /><span>{isAr ? "ملخص الشهر التفاعلي" : "Monthly Wrapped"}</span>
          </button>
          {profile?.role === "admin" && (
            <Link href="/admin" className="w-full py-2 px-3 rounded-xl bg-purple-600 text-white text-xs font-bold flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4" /><span>{isAr ? "لوحة الإدارة" : "Admin"}</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Shell */}
      <div className={`flex-1 flex flex-col min-w-0 pb-24 lg:pb-8 ${isAr ? "lg:mr-72" : "lg:ml-72"}`}>
        {globalSettings?.announcement_text && (
          <div className="bg-amber-500 text-slate-950 text-xs font-extrabold text-center py-2 px-4">{globalSettings.announcement_text}</div>
        )}

        <header className={`sticky top-0 z-30 border-b px-4 sm:px-6 py-3 backdrop-blur-md ${isDark ? "bg-[#0B0F19]/90 border-slate-800" : "bg-white/90 border-slate-200"}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button onClick={() => setSidebarOpen(true)} className={`lg:hidden p-2 rounded-xl ${isDark ? "bg-slate-800" : "bg-slate-100"}`}><Menu className="w-5 h-5" /></button>
              <h2 className="text-base sm:text-lg font-extrabold truncate">{isAr ? activeNav.ar : activeNav.en}</h2>
              <span className={`hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${isOnline ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600"}`}>
                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                <span>{isOnline ? (isAr ? "متصل" : "Online") : (isAr ? "أوفلاين" : "Offline")}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={exportProPDF} title="PDF" className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"}`}><FileText className="w-4 h-4" /></button>
              <button onClick={() => persistData({ ...data, settings: { ...data.settings, theme: isDark ? "light" : "dark" } })} className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-amber-300" : "bg-slate-100 text-slate-700"}`}>{isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}</button>
              <button onClick={() => persistData({ ...data, settings: { ...data.settings, lang: isAr ? "en" : "ar" } })} className={`px-2.5 py-2 rounded-xl text-xs font-extrabold ${isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"}`}>{isAr ? "EN" : "عربي"}</button>
              <button onClick={() => persistData({ ...data, settings: { ...data.settings, privacyMode: !data.settings.privacyMode } })} className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"}`}>{data?.settings?.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              <button onClick={() => setShowTxModal(true)} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1"><Plus className="w-4 h-4" /><span className="hidden sm:inline">{isAr ? "إضافة" : "Add"}</span></button>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {/* Targeted Notifications, Offers & Ads from Admin */}
          {refreshingPull && <div className="text-center text-xs font-bold text-blue-600 py-1 animate-pulse">{isAr ? "جاري التحديث..." : "Refreshing..."}</div>}
          {bannerNotifs.length > 0 && (
            <div className="space-y-2">
              {bannerNotifs.map((n) => (
                <div key={n.id} className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 text-xs ${n.type === "offer" ? "bg-amber-500/10 border-amber-500/30 text-amber-700" : n.type === "ad" ? "bg-purple-500/10 border-purple-500/30 text-purple-700" : "bg-blue-500/10 border-blue-500/30 text-blue-700"}`}>
                  <div className="flex items-start gap-2.5">
                    <Megaphone className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">{n.title}</p>
                      <p className="mt-0.5 opacity-90">{n.message} {n.promo_code && <strong className="px-1.5 py-0.5 rounded bg-white/60 font-mono">{n.promo_code}</strong>}</p>
                    </div>
                  </div>
                  <button onClick={() => dismissNotif(n.id)} className="opacity-60 hover:opacity-100"><X className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {/* 1. DASHBOARD */}
          {tab === "dashboard" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold">{isAr ? `أهلاً بك يا ${profile?.full_name || "صديقي"} 👋` : `Welcome, ${profile?.full_name || "Friend"} 👋`}</h1>
                  <p className={`text-xs mt-0.5 ${subText}`}>{isAr ? "ملخص وضعك المالي اليوم وأسعار السوق الحية" : "Your live financial overview & market rates"}</p>
                </div>
                {profile?.user_code && <span className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold ${cardCls}`}>{profile.user_code}</span>}
              </div>

              {globalSettings?.live_rates_enabled !== false && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-l from-amber-500/15 via-amber-500/5 to-blue-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-extrabold text-amber-700 dark:text-amber-400">{isAr ? "أسعار الذهب والعملات اليوم:" : "Today's Live Rates:"}</span>
                  <div className="flex flex-wrap gap-3 sm:gap-5 font-bold">
                    <span>USD: <strong>{data.settings.usdRate} EGP</strong></span>
                    <span>EUR: <strong>{data.settings.eurRate} EGP</strong></span>
                    <span>{isAr ? "ذهب 21:" : "Gold 21K:"} <strong>{data.settings.gold21Rate} EGP</strong></span>
                    <span>{isAr ? "ذهب 24:" : "Gold 24K:"} <strong>{data.settings.gold24Rate} EGP</strong></span>
                  </div>
                </div>
              )}

              {isPlus && metrics.leakAlerts.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1.5">
                  {metrics.leakAlerts.map((al, i) => (
                    <p key={i} className="text-xs font-extrabold text-rose-600 flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /><span>{al}</span></p>
                  ))}
                </div>
              )}

              <div className="bg-gradient-to-l from-[#0F172A] via-slate-900 to-blue-950 rounded-2xl p-4 sm:p-5 text-white shadow-lg border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-300" /> {isAr ? "الإدخال الذكي (صوت متعدد + تصوير الفواتير OCR)" : "Smart AI Entry (Multi-Voice & Receipt OCR)"}</h3>
                  {!isPlus && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1"><Lock className="w-3 h-3" /> Plus</span>}
                </div>
                {isPlus ? (
                  <div className="flex gap-2">
                    <input value={aiBarText} onChange={(e) => setAiBarText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSmartAiEntry()} placeholder={isAr ? 'جرب: "دفعت 200 بنزين و 450 سوبر ماركت و 80 قهوة"' : 'e.g. "200 gas and 450 groceries"'} className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none" />
                    <button onClick={startVoice} className={`p-2.5 rounded-xl ${recording ? "bg-rose-500 text-white" : "bg-white/15 text-white"}`}><Mic className="w-4 h-4" /></button>
                    <label className="p-2.5 rounded-xl bg-white/15 text-white cursor-pointer flex items-center justify-center"><Camera className="w-4 h-4" /><input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleReceiptFile} /></label>
                    <button onClick={() => handleSmartAiEntry()} disabled={aiBarBusy} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{aiBarBusy ? "..." : isAr ? "تسجيل" : "Log"}</button>
                  </div>
                ) : (
                  <button onClick={() => setTab("plus")} className="w-full py-2.5 rounded-xl bg-white/10 border border-dashed border-amber-400/50 text-amber-300 text-xs font-bold flex items-center justify-center gap-2">
                    <Lock className="w-3.5 h-3.5" /><span>{isAr ? "اشترك في Plus لفتح الذكاء الاصطناعي ومسح الفواتير وإخفاء الإعلانات" : "Upgrade to Plus for AI & No Ads"}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div className={`p-4 rounded-2xl border ${cardCls}`}><span className={`text-xs font-bold ${subText}`}>{isAr ? "إجمالي السيولة" : "Liquidity"}</span><div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.totalLiquidity)}</div></div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}><span className="text-xs font-bold text-emerald-600">{isAr ? "المتاح للصرف بأمان" : "Safe-to-Spend"}</span><div className="text-xl font-extrabold mt-1 text-emerald-600 money-val">{fmt(metrics.safeToSpend)}</div></div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}><span className={`text-xs font-bold ${subText}`}>{isAr ? "مصاريف الشهر" : "Expenses"}</span><div className="text-xl font-extrabold mt-1 text-rose-500 money-val">{fmt(metrics.totalExpenses)}</div></div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}><span className={`text-xs font-bold ${subText}`}>{isAr ? "صافي الثروة" : "Net Worth"}</span><div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.netWorth)}</div></div>
                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F172A] to-blue-900 text-white"><span className="text-xs font-bold text-blue-200">{isAr ? "الصحة المالية" : "Health"}</span><div className="text-2xl font-extrabold mt-1 text-emerald-300">{metrics.healthScore}/100</div></div>
              </div>

              {/* Quick 1-Tap Expense Presets */}
              <div className={`p-4 rounded-2xl border flex flex-wrap items-center gap-2 ${cardCls}`}>
                <span className="text-xs font-extrabold flex items-center gap-1 text-blue-600 me-1"><Zap className="w-3.5 h-3.5" /> {isAr ? "تسجيل سريع بضغطة:" : "Quick Tap:"}</span>
                {(data.quickPresets || []).map((qp: any) => (
                  <button key={qp.id} onClick={() => logQuickPreset(qp)} className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition active:scale-95 ${isDark ? "bg-[#0B0F19] border-slate-700 hover:border-blue-500" : "bg-slate-50 border-slate-200 hover:bg-blue-50 hover:border-blue-300"}`}>
                    {qp.label} • <span className="text-rose-500">{fmt(qp.amount)}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold">{isAr ? "الميزانية التلقائية (50 / 30 / 20)" : "Auto 50/30/20 Budget"}</h3>
                    {!isPlus && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold">Plus</span>}
                  </div>
                  {isPlus ? (
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className={`p-3 rounded-xl ${isDark ? "bg-[#0B0F19]" : "bg-blue-50"}`}><p className="text-[11px] font-bold text-blue-600">{isAr ? "أساسيات 50%" : "Needs"}</p><p className="text-sm font-extrabold mt-1 money-val">{fmt(metrics.budget503020.needs)}</p></div>
                      <div className={`p-3 rounded-xl ${isDark ? "bg-[#0B0F19]" : "bg-amber-50"}`}><p className="text-[11px] font-bold text-amber-600">{isAr ? "رفاهيات 30%" : "Wants"}</p><p className="text-sm font-extrabold mt-1 money-val">{fmt(metrics.budget503020.wants)}</p></div>
                      <div className={`p-3 rounded-xl ${isDark ? "bg-[#0B0F19]" : "bg-emerald-50"}`}><p className="text-[11px] font-bold text-emerald-600">{isAr ? "ادخار 20%" : "Savings"}</p><p className="text-sm font-extrabold mt-1 money-val">{fmt(metrics.budget503020.savings)}</p></div>
                    </div>
                  ) : (
                    <p className={`text-xs ${subText}`}>{isAr ? "اشترك في Plus لتقسيم دخلك تلقائياً." : "Upgrade to Plus for 50/30/20."}</p>
                  )}
                </div>

                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "توزيع المصاريف حسب الفئة" : "Expenses by Category"}</h3>
                  {Object.keys(metrics.expByCat).length === 0 ? (
                    <p className={`text-xs ${subText}`}>{isAr ? "ابدأ بإضافة أول معاملة من زر (+) بالأعلى." : "Add your first transaction."}</p>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(metrics.expByCat).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([cat, val]) => {
                        const pct = metrics.totalExpenses > 0 ? Math.round((val / metrics.totalExpenses) * 100) : 0;
                        const color = EXPENSE_CATS.find((c) => c.id === cat)?.color || "bg-blue-600";
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs font-bold"><span>{catLabel(cat)}</span><span className="money-val">{fmt(val)} ({pct}%)</span></div>
                            <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-100"}`}><div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} /></div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* 2. WALLETS (FULL) */}
          {tab === "wallets" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {data.wallets.map((w: any) => (
                  <div key={w.id} className="rounded-2xl p-5 text-white bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-extrabold">{w.name}</h3>
                      <span className="text-xs opacity-80">{w.currency}</span>
                    </div>
                    <div className="text-2xl font-extrabold money-val">{fmt(w.balance, w.currency)}</div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <form onSubmit={(e) => { e.preventDefault(); if (!walletForm.name.trim()) return; persistData({ ...data, wallets: [...data.wallets, { id: `w_${Date.now()}`, name: walletForm.name, balance: Number(walletForm.balance) || 0, currency: walletForm.currency }] }); setWalletForm({ name: "", balance: "0", currency: cur }); showToast(isAr ? "تمت إضافة المحفظة" : "Wallet added"); }} className={`p-4 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "إضافة محفظة جديدة" : "Add New Wallet"}</h3>
                  <input value={walletForm.name} onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })} placeholder={isAr ? "اسم المحفظة" : "Wallet Name"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={walletForm.balance} onChange={(e) => setWalletForm({ ...walletForm, balance: e.target.value })} placeholder={isAr ? "الرصيد الابتدائي" : "Initial Balance"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "حفظ" : "Save"}</button>
                </form>
                <form onSubmit={(e) => { e.preventDefault(); const amt = Number(transferForm.amount); if (!amt || transferForm.fromId === transferForm.toId) return; const wallets = data.wallets.map((w: any) => w.id === transferForm.fromId ? { ...w, balance: Number(w.balance) - amt } : w.id === transferForm.toId ? { ...w, balance: Number(w.balance) + amt } : w); persistData({ ...data, wallets }); setTransferForm({ ...transferForm, amount: "" }); showToast(isAr ? "تم التحويل الداخلي" : "Transferred"); }} className={`p-4 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold flex items-center gap-1.5"><Repeat className="w-4 h-4" /> {isAr ? "تحويل داخلي" : "Internal Transfer"}</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={transferForm.fromId} onChange={(e) => setTransferForm({ ...transferForm, fromId: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}>{data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
                    <select value={transferForm.toId} onChange={(e) => setTransferForm({ ...transferForm, toId: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}>{data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
                  </div>
                  <input type="number" value={transferForm.amount} onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="w-full py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">{isAr ? "تنفيذ التحويل" : "Transfer"}</button>
                </form>
              </div>
            </div>
          )}

          {/* 3. TRANSACTIONS & RECURRING (FULL) */}
          {tab === "transactions" && (
            <div className="space-y-5">
              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold flex items-center gap-2"><RefreshCw className="w-4 h-4 text-blue-600" /> {isAr ? "المعاملات المتكررة التلقائية (المرتب / الإيجار)" : "Auto Recurring Transactions"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!Number(recForm.amount)) return; persistData({ ...data, recurring: [...(data.recurring || []), { id: `r_${Date.now()}`, ...recForm, amount: Number(recForm.amount), lastRunMonth: "" }] }); setRecForm({ ...recForm, amount: "", notes: "" }); showToast(isAr ? "تمت الجدولة التلقائية" : "Scheduled"); }} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select value={recForm.type} onChange={(e) => setRecForm({ ...recForm, type: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}>
                    <option value="income">{isAr ? "دخل متكرر (مرتب)" : "Recurring Income"}</option>
                    <option value="expense">{isAr ? "مصروف متكرر (إيجار)" : "Recurring Expense"}</option>
                  </select>
                  <input type="number" value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: e.target.value })} placeholder={isAr ? "المبلغ الشهري" : "Amount"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input value={recForm.notes} onChange={(e) => setRecForm({ ...recForm, notes: e.target.value })} placeholder={isAr ? "الوصف" : "Notes"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "جدولة" : "Schedule"}</button>
                </form>
                {(data.recurring || []).map((r: any) => (
                  <div key={r.id} className="flex justify-between items-center text-xs pt-2 border-t border-slate-200/20">
                    <span>{r.notes || r.category}</span>
                    <div className="flex items-center gap-2"><strong className="money-val">{fmt(r.amount)}</strong><button onClick={() => persistData({ ...data, recurring: data.recurring.filter((x: any) => x.id !== r.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                  </div>
                ))}
              </div>

              <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                <div className="flex flex-wrap gap-2 justify-between items-center">
                  <h3 className="text-sm font-extrabold">{isAr ? "سجل المعاملات" : "Transactions"} ({data.transactions.length})</h3>
                  <div className="flex gap-2">
                    <input value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder={isAr ? "بحث..." : "Search..."} className={`px-3 py-1.5 rounded-xl border text-xs ${inputCls}`} />
                    <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value)} className={`px-3 py-1.5 rounded-xl border text-xs ${inputCls}`}>
                      <option value="all">{isAr ? "الكل" : "All"}</option><option value="expense">{isAr ? "مصروف" : "Expense"}</option><option value="income">{isAr ? "دخل" : "Income"}</option>
                    </select>
                  </div>
                </div>
                <div className="divide-y divide-slate-200/20">
                  {data.transactions.filter((t: any) => (txTypeFilter === "all" || t.type === txTypeFilter) && (!txSearch || `${t.notes} ${t.category}`.toLowerCase().includes(txSearch.toLowerCase()))).map((t: any) => (
                    <div key={t.id} className="py-3 flex justify-between items-center gap-2">
                      <div><p className="text-sm font-bold">{t.notes || catLabel(t.category)}</p><p className={`text-[11px] ${subText}`}>{catLabel(t.category)} • {t.date}</p></div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-extrabold money-val ${t.type === "income" ? "text-emerald-600" : "text-rose-500"}`}>{t.type === "income" ? "+" : "-"}{fmt(t.amount, t.currency)}</span>
                        <button onClick={() => { const prev = data; persistData({ ...data, transactions: data.transactions.filter((x: any) => x.id !== t.id) }); showToast(isAr ? "تم حذف المعاملة" : "Transaction deleted", prev); }} className="text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. DEBTS & SPLIT BILL (FULL) */}
          {tab === "debts" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={`p-4 rounded-2xl border ${cardCls}`}><span className="text-xs font-bold text-rose-500">{isAr ? "فلوس عليا" : "Owed by Me"}</span><div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.debtsOwe)}</div></div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}><span className="text-xs font-bold text-emerald-500">{isAr ? "فلوس ليا" : "Owed to Me"}</span><div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.debtsOwed)}</div></div>
                <button onClick={askDebtPayoffPlan} className="p-4 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white text-right flex flex-col justify-between">
                  <span className="text-xs font-bold text-blue-100 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-amber-300" /> Plus AI</span>
                  <span className="text-sm font-extrabold">{isAr ? "اطلب خطة سداد الديون الذكية ←" : "AI Debt Payoff Plan →"}</span>
                </button>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); const total = Number(splitForm.total); const names = splitForm.friends.split(",").map((s) => s.trim()).filter(Boolean); if (!total || names.length === 0) return; const share = Math.round(total / (names.length + 1)); const newDebts = names.map((person, idx) => ({ id: `split_${Date.now()}_${idx}`, direction: "owed", person, totalAmount: share, paidAmount: 0, notes: `تقسيم فاتورة: ${splitForm.title || "خروجة"}` })); persistData({ ...data, debts: [...newDebts, ...data.debts] }); setSplitForm({ title: "", total: "", friends: "" }); showToast(isAr ? `تم تقسيم الفاتورة (${fmt(share)} لكل شخص)` : "Bill split!"); }} className={`p-4 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold flex items-center gap-2"><Split className="w-4 h-4 text-emerald-600" /> {isAr ? "تقسيم الخروجات والفواتير (Split Bill)" : "Split Bill"}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input value={splitForm.title} onChange={(e) => setSplitForm({ ...splitForm, title: e.target.value })} placeholder={isAr ? "اسم الخروجة" : "Event"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={splitForm.total} onChange={(e) => setSplitForm({ ...splitForm, total: e.target.value })} placeholder={isAr ? "إجمالي الفاتورة" : "Total"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input value={splitForm.friends} onChange={(e) => setSplitForm({ ...splitForm, friends: e.target.value })} placeholder={isAr ? "أصحابك (أحمد, كريم)" : "Friends (Ali, Omar)"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">{isAr ? "قسّم وسجّل" : "Split"}</button>
                </div>
              </form>

              <form onSubmit={(e) => { e.preventDefault(); if (!debtForm.person || !Number(debtForm.totalAmount)) return; persistData({ ...data, debts: [{ id: `d_${Date.now()}`, ...debtForm, totalAmount: Number(debtForm.totalAmount), paidAmount: 0 }, ...data.debts] }); setDebtForm({ ...debtForm, person: "", totalAmount: "", notes: "" }); }} className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-4 gap-2 ${cardCls}`}>
                <select value={debtForm.direction} onChange={(e) => setDebtForm({ ...debtForm, direction: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}><option value="owe">{isAr ? "فلوس عليا" : "Owed by Me"}</option><option value="owed">{isAr ? "فلوس ليا" : "Owed to Me"}</option></select>
                <input value={debtForm.person} onChange={(e) => setDebtForm({ ...debtForm, person: e.target.value })} placeholder={isAr ? "اسم الشخص" : "Person"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                <input type="number" value={debtForm.totalAmount} onChange={(e) => setDebtForm({ ...debtForm, totalAmount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                <button className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
              </form>

              {data.debts.map((d: any) => (
                <div key={d.id} className={`p-4 rounded-2xl border flex justify-between items-center ${cardCls}`}>
                  <div><p className="text-sm font-extrabold">{d.person} <span className={`text-xs ${subText}`}>({d.direction === "owe" ? (isAr ? "عليا" : "Owe") : (isAr ? "ليا" : "Owed")})</span></p><p className={`text-xs ${subText}`}>{d.notes} • <strong className="money-val">{fmt(d.totalAmount)}</strong></p></div>
                  <button onClick={() => persistData({ ...data, debts: data.debts.filter((x: any) => x.id !== d.id) })} className="text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          )}

          {/* 5. OBLIGATIONS (FULL) */}
          {tab === "obligations" && (
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
                <div className="flex items-center gap-2 text-xs font-bold"><Bell className="w-4 h-4 text-amber-500" /><span>{isAr ? "تفعيل إشعارات التذكير قبل ميعاد القسط أو الاشتراك بيومين" : "Enable 2-day Push Reminders"}</span></div>
                <button onClick={async () => showToast(await requestAndScheduleReminders(data.installments, data.subscriptions, isAr))} className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">{isAr ? "تفعيل التذكيرات" : "Enable"}</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "الأقساط الشهرية" : "Installments"}</h3>
                  <form onSubmit={(e) => { e.preventDefault(); if (!insForm.name || !Number(insForm.monthlyAmount)) return; persistData({ ...data, installments: [...data.installments, { id: `i_${Date.now()}`, name: insForm.name, monthlyAmount: Number(insForm.monthlyAmount), totalMonths: Number(insForm.totalMonths) || 12, paidMonths: 0, paidThisMonth: false }] }); setInsForm({ name: "", monthlyAmount: "", totalMonths: "12" }); }} className="grid grid-cols-3 gap-2">
                    <input value={insForm.name} onChange={(e) => setInsForm({ ...insForm, name: e.target.value })} placeholder={isAr ? "اسم القسط" : "Name"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <input type="number" value={insForm.monthlyAmount} onChange={(e) => setInsForm({ ...insForm, monthlyAmount: e.target.value })} placeholder={isAr ? "القسط" : "Monthly"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <button className="rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                  </form>
                  {data.installments.map((i: any) => (
                    <div key={i.id} className="flex justify-between items-center text-xs py-2 border-t border-slate-200/20">
                      <span>{i.name} ({i.paidMonths}/{i.totalMonths})</span>
                      <div className="flex items-center gap-2"><strong className="money-val">{fmt(i.monthlyAmount)}</strong><button onClick={() => persistData({ ...data, installments: data.installments.filter((x: any) => x.id !== i.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                    </div>
                  ))}
                </div>
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "الاشتراكات الدورية" : "Subscriptions"}</h3>
                  <form onSubmit={(e) => { e.preventDefault(); if (!subForm.name || !Number(subForm.amount)) return; persistData({ ...data, subscriptions: [...data.subscriptions, { id: `s_${Date.now()}`, ...subForm, amount: Number(subForm.amount) }] }); setSubForm({ name: "", amount: "", cycle: "monthly" }); }} className="grid grid-cols-3 gap-2">
                    <input value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} placeholder={isAr ? "الخدمة" : "Service"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <input type="number" value={subForm.amount} onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })} placeholder={isAr ? "السعر" : "Price"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <button className="rounded-xl bg-indigo-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                  </form>
                  {data.subscriptions.map((s: any) => (
                    <div key={s.id} className="flex justify-between items-center text-xs py-2 border-t border-slate-200/20">
                      <span>{s.name}</span>
                      <div className="flex items-center gap-2"><strong className="money-val">{fmt(s.amount)}</strong><button onClick={() => persistData({ ...data, subscriptions: data.subscriptions.filter((x: any) => x.id !== s.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. SAVINGS, GOLD & ZAKAT (FULL) */}
          {tab === "savings" && (
            <div className="space-y-5">
              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold flex items-center gap-2"><Scale className="w-4 h-4 text-emerald-600" /> {isAr ? "حاسبة الزكاة والصدقات الذكية" : "Smart Zakat Calculator"}</h3>
                  {!isPlus && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold">Plus</span>}
                </div>
                {isPlus ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className={`p-3 rounded-xl ${isDark ? "bg-[#0B0F19]" : "bg-slate-50"}`}><span className={subText}>{isAr ? "نصاب الزكاة (85 جم ذهب 24)" : "Nisab"}</span><div className="text-base font-extrabold mt-1 money-val">{fmt(metrics.nisabValue)}</div></div>
                    <div className={`p-3 rounded-xl ${isDark ? "bg-[#0B0F19]" : "bg-slate-50"}`}><span className={subText}>{isAr ? "أموالك وأصولك" : "Wealth"}</span><div className="text-base font-extrabold mt-1 money-val">{fmt(metrics.zakatableWealth)}</div></div>
                    <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-700"><span className="font-bold">{isAr ? "الزكاة المستحقة (2.5%)" : "Zakat Due"}</span><div className="text-base font-extrabold mt-1 money-val">{metrics.zakatDue > 0 ? fmt(metrics.zakatDue) : (isAr ? "لم تبلغ النصاب" : "Below Nisab")}</div></div>
                  </div>
                ) : (
                  <p className={`text-xs ${subText}`}>{isAr ? "اشترك في Plus لحساب الزكاة تلقائياً." : "Upgrade to Plus for Zakat."}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "أهداف الادخار" : "Savings Goals"} ({fmt(metrics.goalsSaved)})</h3>
                  <form onSubmit={(e) => { e.preventDefault(); if (!goalForm.name || !Number(goalForm.targetAmount)) return; persistData({ ...data, goals: [...data.goals, { id: `g_${Date.now()}`, name: goalForm.name, targetAmount: Number(goalForm.targetAmount), savedAmount: Number(goalForm.savedAmount) || 0 }] }); setGoalForm({ name: "", targetAmount: "", savedAmount: "0" }); }} className="grid grid-cols-3 gap-2">
                    <input value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} placeholder={isAr ? "الهدف" : "Goal"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <input type="number" value={goalForm.targetAmount} onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })} placeholder={isAr ? "المستهدف" : "Target"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <button className="rounded-xl bg-emerald-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                  </form>
                  {data.goals.map((g: any) => (
                    <div key={g.id} className="text-xs py-2 border-t border-slate-200/20 flex justify-between items-center">
                      <span>{g.name}</span>
                      <div className="flex items-center gap-2"><strong className="money-val">{fmt(g.savedAmount)} / {fmt(g.targetAmount)}</strong><button onClick={() => persistData({ ...data, goals: data.goals.filter((x: any) => x.id !== g.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                    </div>
                  ))}
                </div>
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "الأصول (الذهب والعملات)" : "Gold & FX Assets"} ({fmt(metrics.assetsVal)})</h3>
                  <form onSubmit={(e) => { e.preventDefault(); if (!assetForm.name || !Number(assetForm.quantity)) return; persistData({ ...data, assets: [...data.assets, { id: `a_${Date.now()}`, ...assetForm, quantity: Number(assetForm.quantity), purchasePricePerUnit: Number(assetForm.purchasePricePerUnit) || 0 }] }); setAssetForm({ type: "gold21", name: "", quantity: "", purchasePricePerUnit: "" }); }} className="grid grid-cols-4 gap-2">
                    <select value={assetForm.type} onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })} className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`}><option value="gold21">ذهب 21</option><option value="gold24">ذهب 24</option><option value="usd">USD</option><option value="eur">EUR</option></select>
                    <input value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} placeholder={isAr ? "الوصف" : "Name"} className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <input type="number" value={assetForm.quantity} onChange={(e) => setAssetForm({ ...assetForm, quantity: e.target.value })} placeholder={isAr ? "الكمية" : "Qty"} className={`px-2 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <button className="rounded-xl bg-amber-500 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                  </form>
                  {data.assets.map((a: any) => (
                    <div key={a.id} className="text-xs py-2 border-t border-slate-200/20 flex justify-between items-center">
                      <span>{a.name} ({a.type})</span>
                      <div className="flex items-center gap-2"><strong>{a.quantity}</strong><button onClick={() => persistData({ ...data, assets: data.assets.filter((x: any) => x.id !== a.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. TOOLS: GAM'EYA, CHALLENGES & TRIPS (FULL) */}
          {tab === "tools" && (
            <div className="space-y-6">
              <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "متتبع الجمعيات (Gam'eya Tracker)" : "Gam'eya Tracker"}</h3>
                <form onSubmit={(e) => { e.preventDefault(); if (!gameyaForm.name || !Number(gameyaForm.monthlyShare)) return; persistData({ ...data, gameyas: [...(data.gameyas || []), { id: `gm_${Date.now()}`, name: gameyaForm.name, monthlyShare: Number(gameyaForm.monthlyShare), totalMembers: Number(gameyaForm.totalMembers) || 10, payoutMonth: Number(gameyaForm.payoutMonth) || 1, paidMonths: Number(gameyaForm.paidMonths) || 0 }] }); setGameyaForm({ name: "", monthlyShare: "", totalMembers: "10", payoutMonth: "5", paidMonths: "0" }); }} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <input value={gameyaForm.name} onChange={(e) => setGameyaForm({ ...gameyaForm, name: e.target.value })} placeholder={isAr ? "اسم الجمعية" : "Name"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={gameyaForm.monthlyShare} onChange={(e) => setGameyaForm({ ...gameyaForm, monthlyShare: e.target.value })} placeholder={isAr ? "القسط الشهري" : "Monthly"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={gameyaForm.totalMembers} onChange={(e) => setGameyaForm({ ...gameyaForm, totalMembers: e.target.value })} placeholder={isAr ? "عدد الأفراد" : "Members"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={gameyaForm.payoutMonth} onChange={(e) => setGameyaForm({ ...gameyaForm, payoutMonth: e.target.value })} placeholder={isAr ? "دور القبض" : "Payout Month"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "إضافة جمعية" : "Add"}</button>
                </form>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(data.gameyas || []).map((gm: any) => (
                    <div key={gm.id} className={`p-3.5 rounded-xl border flex justify-between items-center text-xs ${isDark ? "bg-[#0B0F19] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                      <div><p className="font-extrabold text-sm">{gm.name}</p><p className={subText}>{isAr ? "القبض المتوقع:" : "Payout:"} <strong className="text-emerald-600 money-val">{fmt(gm.monthlyShare * gm.totalMembers)}</strong> • {isAr ? `الدور ${gm.payoutMonth}` : `Month ${gm.payoutMonth}`}</p></div>
                      <button onClick={() => persistData({ ...data, gameyas: data.gameyas.filter((x: any) => x.id !== gm.id) })} className="text-rose-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500" /> {isAr ? "تحديات التوفير" : "Saving Challenges"}</h3>
                  <form onSubmit={(e) => { e.preventDefault(); if (!challengeForm.title) return; persistData({ ...data, challenges: [...(data.challenges || []), { id: `ch_${Date.now()}`, title: challengeForm.title, targetDays: Number(challengeForm.targetDays) || 7, doneDays: 0 }] }); setChallengeForm({ title: "", targetDays: "7" }); }} className="grid grid-cols-3 gap-2">
                    <input value={challengeForm.title} onChange={(e) => setChallengeForm({ ...challengeForm, title: e.target.value })} placeholder={isAr ? "مثال: أسبوع بدون دليفري" : "Challenge"} className={`col-span-2 px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <button className="rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">{isAr ? "ابدأ" : "Start"}</button>
                  </form>
                  {(data.challenges || []).map((ch: any) => (
                    <div key={ch.id} className="flex justify-between items-center text-xs py-2 border-t border-slate-200/20">
                      <span>{ch.title} ({ch.doneDays}/{ch.targetDays} {isAr ? "أيام" : "days"})</span>
                      <div className="flex items-center gap-2">
                        <button onClick={() => persistData({ ...data, challenges: data.challenges.map((x: any) => x.id === ch.id ? { ...x, doneDays: Math.min(x.targetDays, x.doneDays + 1) } : x) })} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">+1</button>
                        <button onClick={() => persistData({ ...data, challenges: data.challenges.filter((x: any) => x.id !== ch.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold flex items-center gap-2"><Plane className="w-4 h-4 text-blue-600" /> {isAr ? "وضع السفر والمناسبات" : "Trip & Event Budgets"}</h3>
                  <form onSubmit={(e) => { e.preventDefault(); if (!tripForm.name || !Number(tripForm.budget)) return; persistData({ ...data, trips: [...(data.trips || []), { id: `tr_${Date.now()}`, name: tripForm.name, budget: Number(tripForm.budget), spent: Number(tripForm.spent) || 0 }] }); setTripForm({ name: "", budget: "", spent: "0" }); }} className="grid grid-cols-3 gap-2">
                    <input value={tripForm.name} onChange={(e) => setTripForm({ ...tripForm, name: e.target.value })} placeholder={isAr ? "مثال: مصيف أو عيد" : "Trip / Event"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <input type="number" value={tripForm.budget} onChange={(e) => setTripForm({ ...tripForm, budget: e.target.value })} placeholder={isAr ? "الميزانية" : "Budget"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                    <button className="rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                  </form>
                  {(data.trips || []).map((tr: any) => (
                    <div key={tr.id} className="flex justify-between items-center text-xs py-2 border-t border-slate-200/20">
                      <span>{tr.name}</span>
                      <div className="flex items-center gap-2"><strong className="money-val">{fmt(tr.spent)} / {fmt(tr.budget)}</strong><button onClick={() => persistData({ ...data, trips: data.trips.filter((x: any) => x.id !== tr.id) })} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 8. SIMULATOR (FULL) */}
          {tab === "simulator" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                <h3 className="text-base font-extrabold">{isAr ? "محاكي القرارات + حاسبة ساعات الشغل" : "Simulator & Work-Hour Cost"}</h3>
                <input value={sim.name} onChange={(e) => setSim({ ...sim, name: e.target.value })} placeholder={isAr ? "اسم المنتج" : "Item Name"} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`} />
                <input type="number" value={sim.price} onChange={(e) => setSim({ ...sim, price: Number(e.target.value) })} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`} />
                {simProjection.workHoursCost > 0 && (
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-600 text-xs font-extrabold">
                    {isAr ? `المنتج ده هيكلفك تقريباً ${simProjection.workHoursCost} ساعة شغل من وقتك!` : `Costs ~${simProjection.workHoursCost} hours of work!`}
                  </div>
                )}
                <div className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl ${isDark ? "bg-[#0B0F19]" : "bg-slate-100"}`}>
                  <button type="button" onClick={() => setSim({ ...sim, mode: "cash" })} className={`py-2 rounded-lg text-xs font-extrabold ${sim.mode === "cash" ? "bg-blue-600 text-white" : subText}`}>{isAr ? "كاش" : "Cash"}</button>
                  <button type="button" onClick={() => setSim({ ...sim, mode: "installment" })} className={`py-2 rounded-lg text-xs font-extrabold ${sim.mode === "installment" ? "bg-blue-600 text-white" : subText}`}>{isAr ? "تقسيط" : "Installment"}</button>
                </div>
                {sim.mode === "installment" && (
                  <div className="grid grid-cols-2 gap-3">
                    <input type="number" value={sim.downPayment} onChange={(e) => setSim({ ...sim, downPayment: Number(e.target.value) })} placeholder={isAr ? "المقدم" : "Down"} className={`px-3 py-2 rounded-xl border text-sm ${inputCls}`} />
                    <input type="number" value={sim.months} onChange={(e) => setSim({ ...sim, months: Math.max(1, Number(e.target.value)) })} placeholder={isAr ? "الشهور" : "Months"} className={`px-3 py-2 rounded-xl border text-sm ${inputCls}`} />
                  </div>
                )}
                <div className={`p-3.5 rounded-xl border text-xs font-bold ${simProjection.verdict === "danger" ? "bg-rose-500/10 border-rose-500/30 text-rose-600" : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600"}`}>
                  {simProjection.verdict === "danger" ? (isAr ? "التقييم: غير منصوح به حالياً" : "Not Recommended") : (isAr ? "التقييم: آمن للشراء" : "Safe to Buy")}
                </div>
                <button onClick={askSimulatorAI} disabled={simAiBusy} className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" /><span>{simAiBusy ? "..." : isAr ? "اسأل Gemini AI عن القرار ده" : "Ask Gemini AI"}</span>
                </button>
              </div>
              <div className="lg:col-span-7 space-y-4">
                <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h3 className="text-sm font-extrabold">{isAr ? "توقعات السيولة لـ 6 شهور" : "6-Month Projection"}</h3>
                  {simProjection.monthsArr.map((row) => (
                    <div key={row.month} className={`p-3 rounded-xl flex justify-between text-xs ${isDark ? "bg-[#0B0F19]" : "bg-slate-50"}`}>
                      <span className="font-bold">{isAr ? `الشهر ${row.month}` : `Month ${row.month}`}</span>
                      <span>{isAr ? "بعد الشراء:" : "After:"} <strong className={`${row.withBuy < 0 ? "text-rose-500" : "text-blue-600"} money-val`}>{fmt(row.withBuy)}</strong></span>
                    </div>
                  ))}
                </div>
                {simAiReply && <div className="p-4 rounded-2xl border border-blue-500/30 bg-blue-500/5 text-xs whitespace-pre-wrap leading-relaxed">{simAiReply}</div>}
              </div>
            </div>
          )}

          {/* 9. COPILOT AI */}
          {tab === "copilot" && (
            <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
              {!isPlus ? (
                <div className="text-center py-8 space-y-3">
                  <Lock className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="text-base font-extrabold">{isAr ? "المستشار الذكي حصري لباقة Plus" : "Plus Only"}</h3>
                  <button onClick={() => setTab("plus")} className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">{isAr ? "عرض باقات Plus" : "View Plus Plans"}</button>
                </div>
              ) : (
                <>
                  <h3 className="text-sm font-extrabold flex items-center gap-2"><Bot className="w-4 h-4 text-blue-500" /> {isAr ? "المستشار المالي الذكي (Gemini 3.5 Flash Lite)" : "AI Advisor"}</h3>
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {chatHistory.map((m, i) => (<div key={i} className={`p-3 rounded-xl text-xs whitespace-pre-wrap leading-relaxed ${m.role === "user" ? "bg-blue-600 text-white" : isDark ? "bg-[#0B0F19]" : "bg-slate-100"}`}>{m.text}</div>))}
                  </div>
                  <form onSubmit={async (e) => { e.preventDefault(); if (!chatInput.trim()) return; const msg = chatInput.trim(); setChatHistory((p) => [...p, { role: "user", text: msg }]); setChatInput(""); setChatBusy(true); try { const res = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: msg, context: { currency: cur, ...metrics } }) }); const json = await res.json(); setChatHistory((p) => [...p, { role: "ai", text: json?.reply || json?.error || "Error" }]); } finally { setChatBusy(false); } }} className="flex gap-2">
                    <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder={isAr ? "اسأل مستشارك المالي..." : "Ask..."} className={`flex-1 px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                    <button disabled={chatBusy} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1"><Send className="w-3.5 h-3.5" /> {chatBusy ? "..." : isAr ? "إرسال" : "Send"}</button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* 10. PLUS PAGE (FREE USERS ONLY) */}
          {tab === "plus" && !isPlus && (
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-extrabold"><Crown className="w-4 h-4" /> ميزان بلس (Mizan Plus)</span>
                <h2 className="text-2xl font-extrabold">{isAr ? "افتح القوة الكاملة للذكاء الاصطناعي بدون إعلانات" : "Unlock Full AI Power & Zero Ads"}</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className={`p-5 rounded-3xl border space-y-4 ${cardCls}`}>
                  <div><h3 className="text-base font-extrabold">{isAr ? "باقة شهرية" : "Monthly"}</h3><p className={`text-xs ${subText}`}>30 يوم</p></div>
                  <div className="text-3xl font-extrabold">{globalSettings?.plus_monthly_price || 99} <span className="text-xs font-bold">ج.م</span></div>
                  <button disabled={upgradeBusy} onClick={() => handleRequestPlus("monthly")} className="w-full py-3 rounded-xl bg-slate-900 text-white text-xs font-extrabold">{isAr ? "اشترك شهرياً" : "Subscribe"}</button>
                </div>
                <div className="p-5 rounded-3xl border-2 border-blue-600 bg-blue-600/5 space-y-4 relative">
                  <span className="absolute -top-3 left-4 px-3 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold">{isAr ? "الأكثر توفيراً" : "Best Value"}</span>
                  <div><h3 className="text-base font-extrabold text-blue-600">{isAr ? "باقة سنوية" : "Yearly"}</h3><p className={`text-xs ${subText}`}>365 يوم</p></div>
                  <div className="text-3xl font-extrabold text-blue-600">{globalSettings?.plus_yearly_price || 999} <span className="text-xs font-bold">ج.م</span></div>
                  <button disabled={upgradeBusy} onClick={() => handleRequestPlus("yearly")} className="w-full py-3 rounded-xl bg-blue-600 text-white text-xs font-extrabold">{isAr ? "اشترك سنوياً" : "Subscribe"}</button>
                </div>
                <div className={`p-5 rounded-3xl border border-amber-500/50 space-y-4 ${cardCls}`}>
                  <div><h3 className="text-base font-extrabold text-amber-600">{isAr ? "مدى الحياة" : "Lifetime"}</h3><p className={`text-xs ${subText}`}>دفعة واحدة</p></div>
                  <div className="text-3xl font-extrabold text-amber-600">{globalSettings?.plus_lifetime_price || 2499} <span className="text-xs font-bold">ج.م</span></div>
                  <button disabled={upgradeBusy} onClick={() => handleRequestPlus("lifetime")} className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">{isAr ? "امتلكها مدى الحياة" : "Get Lifetime"}</button>
                </div>
              </div>

              <div className={`p-6 rounded-3xl border space-y-4 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "كل ما ستحصل عليه في ميزان بلس:" : "Included in Plus:"}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
                  {[
                    "إخفاء جميع إعلانات جوجل نهائياً",
                    "المستشار المالي الذكي (Gemini AI) غير محدود",
                    "مسح الفواتير بالكاميرا (Receipt OCR) تلقائياً",
                    "التسجيل الصوتي المتعدد لأكثر من معاملة في جملة واحدة",
                    "كاشف التسرب المالي والمقارنة الشهرية الذكية",
                    "الميزانية التلقائية (50/30/20) وخطة سداد الديون",
                    "حاسبة الزكاة والصدقات الذكية بأسعار الذهب الحية",
                    "تصدير تقارير PDF احترافية بضغطة زر",
                  ].map((f) => (<div key={f} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /><span>{f}</span></div>))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <form onSubmit={async (e) => { e.preventDefault(); if (!promoCode.trim()) return; setPromoBusy(true); setPromoMsg(""); try { const res = await fetch("/api/promo/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode.trim().toUpperCase() }) }); const json = await res.json(); setPromoMsg(json?.message || json?.error || ""); if (res.ok) { setPromoCode(""); await loadAppState(true); } } finally { setPromoBusy(false); } }} className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                  <h4 className="text-xs font-extrabold flex items-center gap-1.5"><Tag className="w-4 h-4 text-amber-500" /> {isAr ? "لديك كود خصم أو تفعيل؟" : "Promo Code"}</h4>
                  <div className="flex gap-2">
                    <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="MIZAN50" className={`flex-1 px-3 py-2 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                    <button disabled={promoBusy} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">{promoBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                  </div>
                  {promoMsg && <p className="text-xs font-bold text-emerald-600">{promoMsg}</p>}
                </form>

                {globalSettings?.referrals_enabled !== false && (
                  <form onSubmit={async (e) => { e.preventDefault(); if (!refInput.trim()) return; setRefBusy(true); setRefMsg(""); try { const res = await fetch("/api/referral/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: refInput.trim().toUpperCase() }) }); const json = await res.json(); setRefMsg(json?.message || json?.error || ""); if (res.ok) { setRefInput(""); await loadAppState(true); } } finally { setRefBusy(false); } }} className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                    <h4 className="text-xs font-extrabold flex items-center gap-1.5"><Gift className="w-4 h-4 text-blue-600" /> {isAr ? "كود دعوة من صديق (7 أيام Plus مجاناً)" : "Referral Code"}</h4>
                    <div className="flex gap-2">
                      <input value={refInput} onChange={(e) => setRefInput(e.target.value.toUpperCase())} placeholder="MZ-10001" className={`flex-1 px-3 py-2 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                      <button disabled={refBusy} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{refBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                    </div>
                    {refMsg && <p className="text-xs font-bold text-emerald-600">{refMsg}</p>}
                  </form>
                )}
              </div>
            </div>
          )}

          {/* 11. SETTINGS (FULL 5 SUB-TABS) */}
          {tab === "profile" && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "account", labelAr: "بيانات الحساب", labelEn: "Account", icon: User },
                  { id: "subscription", labelAr: "الاشتراك والدعوات", labelEn: "Subscription & Referrals", icon: Crown },
                  { id: "security", labelAr: "الأمان والبصمة", labelEn: "Security", icon: KeyRound },
                  { id: "privacy", labelAr: "الخصوصية والبيانات", labelEn: "Privacy & Data", icon: Database },
                  { id: "danger", labelAr: "مسح الحساب", labelEn: "Delete", icon: Trash2 },
                ].map((s) => {
                  const Icon = s.icon;
                  const active = settingsSubTab === s.id;
                  return (
                    <button key={s.id} onClick={() => setSettingsSubTab(s.id as SettingsSubTab)} className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border ${active ? (s.id === "danger" ? "bg-rose-600 text-white border-rose-600" : "bg-blue-600 text-white border-blue-600") : cardCls}`}>
                      <Icon className="w-3.5 h-3.5" /><span>{isAr ? s.labelAr : s.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              {settingsSubTab === "account" && (
                <form onSubmit={async (e) => { e.preventDefault(); await persistData(data, { fullName: accountName, country: accountCountry, age: accountAge ? Number(accountAge) : null, gender: accountGender }); setProfile((p: any) => ({ ...p, full_name: accountName, country: accountCountry, age: accountAge ? Number(accountAge) : null, gender: accountGender })); showToast(isAr ? "تم الحفظ" : "Saved"); }} className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
                  <div className={`p-3 rounded-xl border flex justify-between items-center text-xs ${isDark ? "bg-[#0B0F19] border-slate-800" : "bg-blue-50 border-blue-100"}`}>
                    <span className="flex items-center gap-1.5"><Hash className="w-4 h-4 text-blue-600" /> User ID: <strong className="font-mono text-blue-600">{profile?.user_code}</strong></span>
                    <button type="button" onClick={() => { navigator.clipboard?.writeText(profile?.user_code || ""); showToast("تم النسخ"); }} className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold">نسخ</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div><label className={`block text-xs font-bold mb-1 ${subText}`}>{isAr ? "الاسم الكامل" : "Full Name"}</label><input value={accountName} onChange={(e) => setAccountName(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${inputCls}`} /></div>
                    <div><label className={`block text-xs font-bold mb-1 ${subText}`}>{isAr ? "البلد" : "Country"}</label><select value={accountCountry} onChange={(e) => setAccountCountry(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${inputCls}`}><option value="">--</option>{ARAB_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
                    <div><label className={`block text-xs font-bold mb-1 ${subText}`}>{isAr ? "العمر" : "Age"}</label><input type="number" value={accountAge} onChange={(e) => setAccountAge(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${inputCls}`} /></div>
                    <div><label className={`block text-xs font-bold mb-1 ${subText}`}>{isAr ? "الجنس" : "Gender"}</label><select value={accountGender} onChange={(e) => setAccountGender(e.target.value)} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${inputCls}`}><option value="">--</option><option value="male">{isAr ? "ذكر" : "Male"}</option><option value="female">{isAr ? "أنثى" : "Female"}</option></select></div>
                    <div><label className={`block text-xs font-bold mb-1 ${subText}`}>{isAr ? "الدخل الشهري" : "Monthly Income"}</label><input type="number" value={data.settings.monthlyIncomeTarget || 0} onChange={(e) => setData({ ...data, settings: { ...data.settings, monthlyIncomeTarget: Number(e.target.value) } })} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${inputCls}`} /></div>
                    <div><label className={`block text-xs font-bold mb-1 ${subText}`}>{isAr ? "ساعات العمل شهرياً" : "Work Hours"}</label><input type="number" value={data.settings.monthlyWorkHours || 160} onChange={(e) => setData({ ...data, settings: { ...data.settings, monthlyWorkHours: Number(e.target.value) } })} className={`w-full px-3 py-2.5 rounded-xl border text-sm ${inputCls}`} /></div>
                  </div>
                  <button type="submit" className="px-6 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "حفظ" : "Save"}</button>
                </form>
              )}

              {settingsSubTab === "subscription" && (
                <div className="max-w-2xl space-y-4">
                  <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-extrabold flex items-center gap-2"><Crown className="w-4 h-4 text-amber-500" /> {isAr ? "حالة اشتراكك الحالي" : "Current Subscription"}</h3>
                      <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold">{isPlus ? (profile?.plan_billing_cycle === "lifetime" ? "Plus مدى الحياة" : "Plus نشط") : "Free"}</span>
                    </div>
                    {isPlus ? (
                      <p className="text-xs text-emerald-600 font-bold">
                        {profile?.plan_billing_cycle === "lifetime" ? "اشتراكك مفعّل مدى الحياة بدون تاريخ انتهاء." : `ساري حتى: ${profile?.plan_expires_at ? new Date(profile.plan_expires_at).toLocaleDateString("ar-EG") : ""}`}
                      </p>
                    ) : (
                      <button onClick={() => setTab("plus")} className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">{isAr ? "عرض باقات الترقية لـ Plus" : "View Plus Plans"}</button>
                    )}
                  </div>

                  {globalSettings?.referrals_enabled !== false && (
                    <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                      <h4 className="text-xs font-extrabold flex items-center gap-1.5"><Gift className="w-4 h-4 text-blue-600" /> {isAr ? `كود الدعوة الخاص بك (عدد الدعوات: ${profile?.referrals_count || 0})` : "Your Referral Code"}</h4>
                      <div className={`p-3 rounded-xl flex justify-between items-center ${isDark ? "bg-[#0B0F19]" : "bg-blue-50"}`}>
                        <strong className="font-mono text-blue-600">{profile?.referral_code || profile?.user_code}</strong>
                        <button onClick={() => { navigator.clipboard?.writeText(profile?.referral_code || profile?.user_code || ""); showToast("تم النسخ"); }} className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold">نسخ</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {settingsSubTab === "security" && (
                <div className="space-y-4 max-w-2xl">
                  <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                    <h3 className="text-sm font-extrabold flex items-center gap-2"><Fingerprint className="w-4 h-4 text-emerald-600" /> {isAr ? "قفل التطبيق بالبصمة / رمز PIN" : "Biometric / PIN Lock"}</h3>
                    <label className="flex items-center justify-between text-xs font-bold cursor-pointer">
                      <span>{isAr ? "تفعيل القفل عند فتح التطبيق" : "Require lock on launch"}</span>
                      <input type="checkbox" checked={Boolean(data.settings.biometricLock)} onChange={() => persistData({ ...data, settings: { ...data.settings, biometricLock: !data.settings.biometricLock } })} className="w-4 h-4 accent-blue-600" />
                    </label>
                    <input type="password" value={data.settings.appPin || ""} onChange={(e) => persistData({ ...data, settings: { ...data.settings, appPin: e.target.value } })} placeholder={isAr ? "رمز PIN احتياطي (مثلاً 1234)" : "Backup PIN"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  </div>
                  <ChangePasswordCard isDark={isDark} isAr={isAr} />
                  <button onClick={signOut} className={`w-full py-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 ${isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-200 text-slate-700"}`}>
                    <LogOut className="w-4 h-4" /> {isAr ? "تسجيل الخروج" : "Sign Out"}
                  </button>
                </div>
              )}

              {settingsSubTab === "privacy" && (
                <div className={`p-5 rounded-2xl border space-y-4 max-w-2xl ${cardCls}`}>
                  <label className="flex items-center justify-between text-xs font-bold cursor-pointer">
                    <span>{isAr ? "إخفاء الأرقام المالية (وضع الخصوصية)" : "Privacy Blur Mode"}</span>
                    <input type="checkbox" checked={Boolean(data.settings.privacyMode)} onChange={() => persistData({ ...data, settings: { ...data.settings, privacyMode: !data.settings.privacyMode } })} className="w-4 h-4 accent-blue-600" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={exportProPDF} className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5"><FileText className="w-4 h-4" /> PDF</button>
                    <button onClick={exportCSV} className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> CSV</button>
                    <button onClick={exportJSON} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5"><Download className="w-4 h-4" /> JSON</button>
                  </div>
                </div>
              )}

              {settingsSubTab === "danger" && (
                <div className="p-5 rounded-2xl border border-rose-500/40 bg-rose-500/5 space-y-4 max-w-2xl">
                  <h3 className="text-sm font-extrabold text-rose-600">{isAr ? "مسح الحساب نهائياً" : "Delete Account"}</h3>
                  <input value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold ${inputCls}`} />
                  <button disabled={deletingAccount} onClick={async () => { if (deleteConfirmText !== "DELETE") return; setDeletingAccount(true); const res = await fetch("/api/account/delete", { method: "POST" }); if (res.ok) await signOut(); setDeletingAccount(false); }} className="w-full py-3 rounded-xl bg-rose-600 text-white text-xs font-extrabold">{deletingAccount ? "..." : isAr ? "تأكيد المسح" : "Delete"}</button>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Mobile Bottom Bar */}
        <nav className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-1.5 grid grid-cols-5 safe-bottom ${isDark ? "bg-[#131A2A]/95 border-slate-800" : "bg-white/95 border-slate-200"}`}>
          {["dashboard", "transactions", "tools", "copilot", "profile"].map((id) => {
            const item = ALL_NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = tab === id;
            return (
              <button key={id} onClick={() => setTab(id as TabId)} className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold ${active ? "text-blue-600" : subText}`}>
                <Icon className="w-5 h-5" /><span>{isAr ? item.shortAr : item.shortEn}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Monthly Wrapped Modal */}
      {showWrapped && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-gradient-to-br from-[#0F172A] via-indigo-950 to-blue-900 text-white p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-extrabold flex items-center gap-2"><Sparkles className="w-5 h-5 text-amber-300" /> {isAr ? "ملخص الشهر التفاعلي" : "Monthly Wrapped"}</h3>
              <button onClick={() => setShowWrapped(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-white/10 rounded-2xl p-4"><p className="text-xs text-blue-200">{isAr ? "الصحة المالية" : "Health Score"}</p><p className="text-3xl font-extrabold text-emerald-400 mt-1">{metrics.healthScore}/100</p></div>
              <div className="bg-white/10 rounded-2xl p-4"><p className="text-xs text-blue-200">{isAr ? "نسبة التوفير" : "Savings Rate"}</p><p className="text-3xl font-extrabold text-amber-300 mt-1">{metrics.savingsRate}%</p></div>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between"><span>{isAr ? "إجمالي المصاريف:" : "Total Spent:"}</span><strong className="money-val">{fmt(metrics.totalExpenses)}</strong></div>
              <div className="flex justify-between"><span>{isAr ? "صافي الثروة:" : "Net Worth:"}</span><strong className="text-emerald-300 money-val">{fmt(metrics.netWorth)}</strong></div>
            </div>
            <button onClick={() => setShowWrapped(false)} className="w-full py-3 rounded-xl bg-white text-slate-950 font-extrabold text-xs">{isAr ? "إغلاق" : "Close"}</button>
          </div>
        </div>
      )}

      {/* First-Time Onboarding Modal */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 space-y-5 shadow-2xl ${cardCls}`}>
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white mx-auto flex items-center justify-center"><Rocket className="w-6 h-6" /></div>
              <h2 className="text-lg font-extrabold">{isAr ? `أهلاً بك يا ${profile?.full_name || "صديقي"}!` : "Welcome to Mizan AI!"}</h2>
            </div>
            <div className="space-y-3">
              <select value={onboardForm.currency} onChange={(e) => setOnboardForm({ ...onboardForm, currency: e.target.value })} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`}><option value="EGP">EGP</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="USD">USD</option></select>
              <input type="number" value={onboardForm.currentBalance} onChange={(e) => setOnboardForm({ ...onboardForm, currentBalance: e.target.value })} placeholder={isAr ? "الرصيد الحالي اللي معاك دلوقتي" : "Current Balance"} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`} />
              <div className="grid grid-cols-2 gap-3">
                <input type="number" value={onboardForm.monthlyIncome} onChange={(e) => setOnboardForm({ ...onboardForm, monthlyIncome: e.target.value })} placeholder={isAr ? "الدخل الشهري" : "Monthly Income"} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`} />
                <input type="number" value={onboardForm.monthlySavings} onChange={(e) => setOnboardForm({ ...onboardForm, monthlySavings: e.target.value })} placeholder={isAr ? "الادخار الشهري" : "Savings"} className={`w-full px-3.5 py-2.5 rounded-xl border text-sm ${inputCls}`} />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => completeOnboarding(false)} className="flex-1 py-3 rounded-xl bg-blue-600 text-white text-xs font-extrabold">{isAr ? "ابدأ الآن" : "Start"}</button>
              <button onClick={() => completeOnboarding(true)} className={`px-4 py-3 rounded-xl text-xs font-bold ${isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"}`}>{isAr ? "تخطي" : "Skip"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {showTxModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={async (e) => { e.preventDefault(); const amt = Number(txForm.amount); if (!amt || amt <= 0) return; const wId = txForm.walletId || data.wallets[0]?.id || "w_cash"; const newTx = { id: `tx_${Date.now()}`, type: txForm.type, amount: amt, currency: cur, walletId: wId, category: txForm.category, date: new Date().toISOString().split("T")[0], notes: txForm.notes || catLabel(txForm.category) }; const wallets = data.wallets.map((w: any) => w.id === wId ? { ...w, balance: Number(w.balance) + (newTx.type === "income" ? amt : -amt) } : w); await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] }); setTxForm({ ...txForm, amount: "", notes: "" }); setShowTxModal(false); showToast("تم الحفظ"); maybeShowInterstitialAd(profile?.plan, profile?.plan_expires_at, profile?.plan_billing_cycle, globalSettings?.ads_enabled_global ?? true); }} className={`w-full max-w-md rounded-2xl border p-5 space-y-3.5 ${cardCls}`}>
            <div className="flex justify-between items-center"><h3 className="text-sm font-extrabold">{isAr ? "معاملة جديدة" : "New Transaction"}</h3><button type="button" onClick={() => setShowTxModal(false)}><X className="w-4 h-4" /></button></div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setTxForm({ ...txForm, type: "expense" })} className={`py-2 rounded-xl text-xs font-bold ${txForm.type === "expense" ? "bg-rose-600 text-white" : "bg-slate-500/20"}`}>{isAr ? "مصروف" : "Expense"}</button>
              <button type="button" onClick={() => setTxForm({ ...txForm, type: "income" })} className={`py-2 rounded-xl text-xs font-bold ${txForm.type === "income" ? "bg-emerald-600 text-white" : "bg-slate-500/20"}`}>{isAr ? "دخل" : "Income"}</button>
            </div>
            <div className="space-y-1">
              <input type="number" required value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-3 py-2.5 rounded-xl border text-sm font-bold ${inputCls}`} />
              {Number(txForm.amount) > 0 && <p className="text-[11px] font-bold text-blue-600 px-1">{fmt(Number(txForm.amount))}</p>}
            </div>
            <select value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}>
              {(txForm.type === "income" ? INCOME_CATS : EXPENSE_CATS).map((c) => <option key={c.id} value={c.id}>{isAr ? c.id : c.en}</option>)}
            </select>
            <input value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} placeholder={isAr ? "ملاحظة" : "Notes"} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "حفظ" : "Save"}</button>
          </form>
        </div>
      )}

      {/* Floating Action Button (FAB) for Mobile One-Handed Add */}
      <button
        onClick={() => setShowTxModal(true)}
        title={isAr ? "إضافة معاملة سريعة" : "Quick Add"}
        className={`lg:hidden fixed bottom-20 ${isAr ? "left-4" : "right-4"} z-40 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-2xl shadow-blue-600/40 flex items-center justify-center active:scale-95 transition`}
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Admin Floating Popup Notification / Offer / Ad Modal (Supports Design Image) */}
      {activePopupNotif && !showOnboarding && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border overflow-hidden shadow-2xl ${cardCls}`}>
            {activePopupNotif.image_url && (
              <div className="relative">
                <img src={activePopupNotif.image_url} alt={activePopupNotif.title} className="w-full max-h-64 object-cover" />
                <button
                  onClick={() => dismissNotif(activePopupNotif.id)}
                  className="absolute top-3 left-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="p-5 space-y-3.5">
              {!activePopupNotif.image_url && (
                <div className="flex justify-between items-center">
                  <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-600 text-[11px] font-extrabold">
                    {activePopupNotif.type === "offer" ? (isAr ? "عرض خاص" : "Special Offer") : activePopupNotif.type === "ad" ? (isAr ? "إعلان" : "Ad") : (isAr ? "إشعار هام" : "Notice")}
                  </span>
                  <button onClick={() => dismissNotif(activePopupNotif.id)}><X className="w-5 h-5 opacity-60" /></button>
                </div>
              )}
              <h3 className="text-lg font-extrabold">{activePopupNotif.title}</h3>
              {activePopupNotif.message && <p className={`text-xs leading-relaxed ${subText}`}>{activePopupNotif.message}</p>}
              {activePopupNotif.promo_code && (
                <div className={`p-3 rounded-xl flex items-center justify-between text-xs ${isDark ? "bg-[#0B0F19]" : "bg-amber-50 border border-amber-200"}`}>
                  <span>{isAr ? "كود الخصم:" : "Promo Code:"} <strong className="font-mono text-amber-600 text-sm">{activePopupNotif.promo_code}</strong></span>
                  <button onClick={() => { navigator.clipboard?.writeText(activePopupNotif.promo_code); showToast(isAr ? "تم نسخ الكود" : "Copied!"); }} className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold">نسخ</button>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                {(activePopupNotif.cta_label || activePopupNotif.action_tab || activePopupNotif.cta_url) && (
                  <button
                    onClick={() => {
                      dismissNotif(activePopupNotif.id);
                      if (activePopupNotif.cta_url) window.open(activePopupNotif.cta_url, "_blank");
                      else if (activePopupNotif.action_tab) setTab(activePopupNotif.action_tab as TabId);
                    }}
                    className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <span>{activePopupNotif.cta_label || (isAr ? "عرض التفاصيل" : "Open")}</span>
                    {activePopupNotif.cta_url && <ExternalLink className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  onClick={() => dismissNotif(activePopupNotif.id)}
                  className={`px-4 py-3 rounded-xl text-xs font-bold ${activePopupNotif.cta_label || activePopupNotif.action_tab || activePopupNotif.cta_url ? (isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600") : "flex-1 bg-slate-900 text-white"}`}
                >
                  {isAr ? "إغلاق" : "Close"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast with Undo Action */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-3">
          <span>{toast}</span>
          {undoSnapshot && (
            <button onClick={handleUndoDelete} className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold flex items-center gap-1">
              <Undo2 className="w-3.5 h-3.5" /><span>{isAr ? "تراجع" : "Undo"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
