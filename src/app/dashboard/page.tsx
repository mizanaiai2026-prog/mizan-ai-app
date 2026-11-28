// @ts-nocheck
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Globe,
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
  ShieldCheck,
  Tag,
  CheckCircle2,
  Repeat,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePlan } from "@/lib/plan-limits";
import { initAdsForUser, maybeShowInterstitialAd } from "@/lib/admob";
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
  | "simulator"
  | "copilot"
  | "plus"
  | "profile";

const EXPENSE_CATS = [
  { id: "أكل وشرب", en: "Food & Dining", color: "#F59E0B" },
  { id: "مواصلات", en: "Transport", color: "#3B82F6" },
  { id: "فواتير وإنترنت", en: "Bills & Internet", color: "#8B5CF6" },
  { id: "سكن وإيجار", en: "Housing & Rent", color: "#EC4899" },
  { id: "تعليم وتطوير", en: "Education", color: "#10B981" },
  { id: "صحة وعلاج", en: "Health & Medical", color: "#EF4444" },
  { id: "تسوق وملابس", en: "Shopping", color: "#14B8A6" },
  { id: "ترفيه وقهوة", en: "Coffee & Leisure", color: "#F97316" },
  { id: "أقساط وديون", en: "Installments & Debts", color: "#64748B" },
  { id: "أخرى", en: "Other", color: "#94A3B8" },
];

const INCOME_CATS = [
  { id: "مرتب شهري", en: "Monthly Salary" },
  { id: "عمل حر ومشاريع", en: "Freelance & Projects" },
  { id: "تحصيل ديون", en: "Debt Collection" },
  { id: "بونص وحوافز", en: "Bonus & Incentives" },
  { id: "أرباح استثمار", en: "Investment Returns" },
];

const NAV_ITEMS: { id: TabId; icon: any; ar: string; en: string; shortAr: string; shortEn: string }[] = [
  { id: "dashboard", icon: LayoutDashboard, ar: "لوحة التحكم", en: "Dashboard", shortAr: "الرئيسية", shortEn: "Home" },
  { id: "wallets", icon: Wallet, ar: "المحافظ والحسابات", en: "Wallets", shortAr: "المحافظ", shortEn: "Wallets" },
  { id: "transactions", icon: ArrowLeftRight, ar: "المعاملات والميزانيات", en: "Transactions", shortAr: "المعاملات", shortEn: "Ledger" },
  { id: "debts", icon: Users, ar: "الديون والمستحقات", en: "Debts", shortAr: "الديون", shortEn: "Debts" },
  { id: "obligations", icon: CalendarClock, ar: "الأقساط والاشتراكات", en: "Obligations", shortAr: "الالتزامات", shortEn: "Bills" },
  { id: "savings", icon: PiggyBank, ar: "المدخرات والأصول", en: "Savings & Assets", shortAr: "المدخرات", shortEn: "Assets" },
  { id: "simulator", icon: Sliders, ar: "محاكي القرارات", en: "Simulator", shortAr: "المحاكي", shortEn: "Sim" },
  { id: "copilot", icon: Bot, ar: "المستشار الذكي AI", en: "AI Advisor", shortAr: "الذكي AI", shortEn: "AI" },
  { id: "plus", icon: Crown, ar: "باقة بلس والأكواد", en: "Plus & Promos", shortAr: "بلس", shortEn: "Plus" },
  { id: "profile", icon: UserCog, ar: "حسابي والإعدادات", en: "Profile & Settings", shortAr: "حسابي", shortEn: "Profile" },
];

function createDefaultAppData(lang: Lang = "ar") {
  return {
    settings: {
      lang,
      theme: "light" as Theme,
      privacyMode: false,
      baseCurrency: "EGP",
      reservedSavingsMonthly: 3000,
      usdRate: 49.5,
      eurRate: 53.2,
      gold21Rate: 3850,
      gold24Rate: 4400,
      budgets: {
        "أكل وشرب": 4500,
        "مواصلات": 2000,
        "فواتير وإنترنت": 1500,
        "سكن وإيجار": 5500,
        "تعليم وتطوير": 2000,
        "ترفيه وقهوة": 1200,
      },
    },
    wallets: [
      { id: "w_cash", name: lang === "en" ? "Cash Wallet" : "كاش (المحفظة)", balance: 0, currency: "EGP", color: "emerald" },
      { id: "w_bank", name: lang === "en" ? "Bank Account" : "حساب بنكي", balance: 0, currency: "EGP", color: "blue" },
      { id: "w_mobile", name: lang === "en" ? "Mobile Wallet" : "محفظة إلكترونية", balance: 0, currency: "EGP", color: "rose" },
    ],
    transactions: [],
    debts: [],
    installments: [],
    subscriptions: [],
    goals: [],
    assets: [],
    expectedIncome: [],
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("dashboard");
  const [profile, setProfile] = useState<any>(null);
  const [data, setData] = useState<any>(createDefaultAppData("ar"));
  const [toast, setToast] = useState<string>("");

  // Quick AI / Voice
  const [aiBarText, setAiBarText] = useState("");
  const [aiBarBusy, setAiBarBusy] = useState(false);
  const [recording, setRecording] = useState(false);

  // Filters & Sub-tabs
  const [txSearch, setTxSearch] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState("all");
  const [txTagFilter, setTxTagFilter] = useState("");
  const [debtTab, setDebtTab] = useState<"owe" | "owed">("owe");

  // Forms
  const [showTxModal, setShowTxModal] = useState(false);
  const [txForm, setTxForm] = useState({ type: "expense", amount: "", walletId: "w_cash", category: "أكل وشرب", notes: "", tags: "" });
  const [walletForm, setWalletForm] = useState({ name: "", balance: "", currency: "EGP", color: "blue" });
  const [transferForm, setTransferForm] = useState({ fromId: "w_cash", toId: "w_bank", amount: "" });
  const [debtForm, setDebtForm] = useState({ direction: "owe", person: "", totalAmount: "", dueDate: new Date().toISOString().split("T")[0], notes: "" });
  const [insForm, setInsForm] = useState({ name: "", monthlyAmount: "", totalMonths: "12", dueDay: "1" });
  const [subForm, setSubForm] = useState({ name: "", amount: "", cycle: "monthly", renewalDate: new Date().toISOString().split("T")[0] });
  const [goalForm, setGoalForm] = useState({ name: "", targetAmount: "", savedAmount: "0" });
  const [assetForm, setAssetForm] = useState({ type: "gold21", name: "", quantity: "", purchasePricePerUnit: "" });
  const [expForm, setExpForm] = useState({ title: "", client: "", amount: "", expectedDate: new Date().toISOString().split("T")[0] });

  // Simulator
  const [sim, setSim] = useState({ name: "لابتوب جديد", price: 30000, mode: "installment", downPayment: 6000, months: 12 });
  const [simAiReply, setSimAiReply] = useState("");
  const [simAiBusy, setSimAiBusy] = useState(false);

  // Copilot Chat
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [chatBusy, setChatBusy] = useState(false);

  // Plus & Promo
  const [promoCode, setPromoCode] = useState("");
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoMsg, setPromoMsg] = useState("");
  const [upgradeBusy, setUpgradeBusy] = useState(false);

  const lang: Lang = data?.settings?.lang === "en" ? "en" : "ar";
  const theme: Theme = data?.settings?.theme === "dark" ? "dark" : "light";
  const isDark = theme === "dark";
  const isAr = lang === "ar";
  const isPlus = normalizePlan(profile?.plan, profile?.plan_expires_at) === "plus";
  const cur = data?.settings?.baseCurrency || "EGP";

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  // Sync HTML dir/lang/privacy
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    if (data?.settings?.privacyMode) document.body.classList.add("privacy-blur");
    else document.body.classList.remove("privacy-blur");
  }, [lang, isAr, data?.settings?.privacyMode]);

  async function loadAppState() {
    setLoading(true);
    try {
      const res = await fetch("/api/app-state", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = await res.json();
      if (json?.profile) {
        setProfile(json.profile);
        initAdsForUser(json.profile.plan, json.profile.plan_expires_at);
      }
      if (json?.appData && Object.keys(json.appData).length > 0) {
        const def = createDefaultAppData(json.appData?.settings?.lang || "ar");
        setData({
          ...def,
          ...json.appData,
          settings: { ...def.settings, ...(json.appData.settings || {}) },
        });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppState();
  }, []);

  async function persistData(nextData: any, fullName?: string) {
    setData(nextData);
    setSaving(true);
    try {
      await fetch("/api/app-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appData: nextData, fullName }),
      });
    } finally {
      setSaving(false);
    }
  }

  const toBase = (amount: number, currency?: string) => {
    const val = Number(amount) || 0;
    const c = currency || cur;
    if (c === cur) return val;
    if (c === "USD") return val * (Number(data.settings.usdRate) || 49.5);
    if (c === "EUR") return val * (Number(data.settings.eurRate) || 53.2);
    return val;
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
    const totalLiquidity = (data.wallets || []).reduce((s: number, w: any) => s + toBase(w.balance, w.currency), 0);
    const remInstallmentsMonth = (data.installments || [])
      .filter((i: any) => !i.paidThisMonth && Number(i.paidMonths) < Number(i.totalMonths))
      .reduce((s: number, i: any) => s + Number(i.monthlyAmount || 0), 0);
    const monthlySubs = (data.subscriptions || []).reduce((s: number, x: any) => {
      const v = Number(x.amount || 0);
      return s + (x.cycle === "yearly" ? v / 12 : v);
    }, 0);
    const reserved = Number(data.settings?.reservedSavingsMonthly) || 0;
    const safeToSpend = totalLiquidity - (remInstallmentsMonth + monthlySubs + reserved);

    const totalIncome = (data.transactions || []).filter((t: any) => t.type === "income").reduce((s: number, t: any) => s + toBase(t.amount, t.currency), 0);
    const totalExpenses = (data.transactions || []).filter((t: any) => t.type === "expense").reduce((s: number, t: any) => s + toBase(t.amount, t.currency), 0);
    const debtsOwe = (data.debts || []).filter((d: any) => d.direction === "owe").reduce((s: number, d: any) => s + Math.max(0, Number(d.totalAmount) - Number(d.paidAmount || 0)), 0);
    const debtsOwed = (data.debts || []).filter((d: any) => d.direction === "owed").reduce((s: number, d: any) => s + Math.max(0, Number(d.totalAmount) - Number(d.paidAmount || 0)), 0);
    const goalsSaved = (data.goals || []).reduce((s: number, g: any) => s + Number(g.savedAmount || 0), 0);
    const assetsVal = (data.assets || []).reduce((s: number, a: any) => {
      const rate = a.type === "gold21" ? data.settings.gold21Rate : a.type === "gold24" ? data.settings.gold24Rate : a.type === "usd" ? data.settings.usdRate : data.settings.eurRate;
      return s + Number(a.quantity || 0) * Number(rate || 1);
    }, 0);
    const remInstallmentsAll = (data.installments || []).reduce((s: number, i: any) => s + Math.max(0, Number(i.totalMonths) - Number(i.paidMonths || 0)) * Number(i.monthlyAmount || 0), 0);
    const netWorth = totalLiquidity + goalsSaved + assetsVal + debtsOwed - (debtsOwe + remInstallmentsAll);
    const savingsRate = totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpenses) / totalIncome) * 100)) : 0;
    const healthScore = Math.min(99, Math.max(25, 50 + Math.round(savingsRate * 0.4) + (safeToSpend > 0 ? 15 : -15)));

    const expByCat: Record<string, number> = {};
    (data.transactions || []).filter((t: any) => t.type === "expense").forEach((t: any) => {
      expByCat[t.category] = (expByCat[t.category] || 0) + toBase(t.amount, t.currency);
    });

    return {
      totalLiquidity, safeToSpend, totalIncome, totalExpenses, debtsOwe, debtsOwed,
      goalsSaved, assetsVal, netWorth, savingsRate, healthScore, monthlySubs, remInstallmentsAll, expByCat,
    };
  }, [data]);

  // Actions
  const toggleTheme = () => {
    const nextTheme: Theme = isDark ? "light" : "dark";
    persistData({ ...data, settings: { ...data.settings, theme: nextTheme } });
  };

  const toggleLang = () => {
    const nextLang: Lang = isAr ? "en" : "ar";
    persistData({ ...data, settings: { ...data.settings, lang: nextLang } });
  };

  const togglePrivacy = () => {
    persistData({ ...data, settings: { ...data.settings, privacyMode: !data.settings.privacyMode } });
  };

  const loadDemoData = () => {
    const today = new Date().toISOString().split("T")[0];
    const next = {
      ...data,
      wallets: [
        { id: "w_cash", name: isAr ? "كاش (المحفظة)" : "Cash Wallet", balance: 4850, currency: cur, color: "emerald" },
        { id: "w_bank", name: isAr ? "حساب بنك CIB" : "Bank Account", balance: 28400, currency: cur, color: "blue" },
        { id: "w_mobile", name: isAr ? "فودافون كاش" : "Mobile Cash", balance: 3150, currency: cur, color: "rose" },
      ],
      transactions: [
        { id: "t1", type: "income", amount: 25000, currency: cur, walletId: "w_bank", category: "مرتب شهري", date: today, notes: isAr ? "المرتب الشهري" : "Monthly Salary", tags: ["#salary"] },
        { id: "t2", type: "expense", amount: 5500, currency: cur, walletId: "w_bank", category: "سكن وإيجار", date: today, notes: isAr ? "إيجار الشقة" : "Rent", tags: ["#fixed"] },
        { id: "t3", type: "expense", amount: 1600, currency: cur, walletId: "w_cash", category: "أكل وشرب", date: today, notes: isAr ? "سوبر ماركت" : "Groceries", tags: ["#home"] },
      ],
      debts: [
        { id: "d1", direction: "owe", person: isAr ? "أحمد محمود" : "Ahmed", totalAmount: 6000, paidAmount: 2500, dueDate: today, notes: isAr ? "سلفة" : "Loan" },
      ],
      installments: [
        { id: "i1", name: isAr ? "قسط لابتوب" : "Laptop Plan", monthlyAmount: 2500, totalMonths: 12, paidMonths: 4, dueDay: 25, paidThisMonth: false },
      ],
      subscriptions: [
        { id: "s1", name: isAr ? "إنترنت منزلي" : "Home Fiber", amount: 420, cycle: "monthly", renewalDate: today },
      ],
      goals: [
        { id: "g1", name: isAr ? "صندوق الطوارئ" : "Emergency Fund", targetAmount: 80000, savedAmount: 24000 },
      ],
      assets: [
        { id: "a1", type: "gold21", name: isAr ? "جنيهات ذهب عيار 21" : "Gold 21K", quantity: 8, purchasePricePerUnit: 3350 },
      ],
      expectedIncome: [
        { id: "e1", title: isAr ? "دفعة مشروع تصميم" : "Client Milestone", client: "Nile Co.", amount: 8500, expectedDate: today, status: "pending" },
      ],
    };
    persistData(next);
    showToast(isAr ? "تم تحميل البيانات التجريبية بنجاح!" : "Demo data loaded!");
  };

  async function handleAddTx(e: any) {
    e.preventDefault();
    const amt = Number(txForm.amount);
    if (!amt || amt <= 0) return;
    const newTx = {
      id: `tx_${Date.now()}`,
      type: txForm.type,
      amount: amt,
      currency: cur,
      walletId: txForm.walletId || data.wallets[0]?.id,
      category: txForm.category,
      date: new Date().toISOString().split("T")[0],
      notes: txForm.notes || catLabel(txForm.category),
      tags: txForm.tags ? txForm.tags.split(/\s+/).map((x) => (x.startsWith("#") ? x : `#${x}`)) : [],
    };
    const wallets = data.wallets.map((w: any) =>
      w.id === newTx.walletId ? { ...w, balance: Number(w.balance) + (newTx.type === "income" ? amt : -amt) } : w
    );
    await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] });
    setTxForm({ ...txForm, amount: "", notes: "", tags: "" });
    setShowTxModal(false);
    showToast(isAr ? "تمت إضافة المعاملة وتحديث المحفظة" : "Transaction saved!");
    maybeShowInterstitialAd(profile?.plan, profile?.plan_expires_at);
  }

  async function handleSmartAiEntry() {
    if (!isPlus) {
      setTab("plus");
      showToast(isAr ? "الإدخال السريع بالذكاء الاصطناعي متاح في باقة Plus فقط" : "AI Quick Entry is a Plus feature");
      return;
    }
    if (!aiBarText.trim()) return;
    setAiBarBusy(true);
    try {
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: aiBarText }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json?.error || "Error");
        return;
      }
      const p = json.parsed || {};
      const amt = Number(p.amount) || 0;
      if (amt > 0) {
        const wId = data.wallets[0]?.id || "w_cash";
        const newTx = {
          id: `tx_${Date.now()}`,
          type: p.type === "income" ? "income" : "expense",
          amount: amt,
          currency: cur,
          walletId: wId,
          category: p.category || "أخرى",
          date: new Date().toISOString().split("T")[0],
          notes: p.note || aiBarText,
          tags: ["#AI"],
        };
        const wallets = data.wallets.map((w: any) =>
          w.id === wId ? { ...w, balance: Number(w.balance) + (newTx.type === "income" ? amt : -amt) } : w
        );
        await persistData({ ...data, wallets, transactions: [newTx, ...data.transactions] });
        setAiBarText("");
        showToast(isAr ? `تم التسجيل بالذكاء الاصطناعي: ${fmt(amt)}` : `Logged via AI: ${fmt(amt)}`);
      }
    } finally {
      setAiBarBusy(false);
    }
  }

  function startVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      showToast(isAr ? "التسجيل الصوتي غير مدعوم في هذا المتصفح" : "Voice input not supported");
      return;
    }
    const rec = new SR();
    rec.lang = isAr ? "ar-EG" : "en-US";
    rec.onstart = () => setRecording(true);
    rec.onend = () => setRecording(false);
    rec.onresult = (e: any) => setAiBarText((prev) => `${prev ? prev + " " : ""}${e.results[0][0].transcript}`);
    rec.start();
  }

  async function handleSendChat(e: any) {
    e.preventDefault();
    if (!isPlus) {
      setTab("plus");
      return;
    }
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    setChatHistory((prev) => [...prev, { role: "user", text: msg }]);
    setChatInput("");
    setChatBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: msg, context: { currency: cur, ...metrics } }),
      });
      const json = await res.json();
      setChatHistory((prev) => [...prev, { role: "ai", text: json?.reply || json?.error || "Error" }]);
    } finally {
      setChatBusy(false);
    }
  }

  async function handleRedeemPromo(e: any) {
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
        await loadAppState();
      }
    } finally {
      setPromoBusy(false);
    }
  }

  async function handleRequestPlus() {
    setUpgradeBusy(true);
    try {
      const res = await fetch("/api/payments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "Google Play (APK Test)", amount: 99 }),
      });
      if (res.ok) {
        showToast(isAr ? "تم إرسال طلب الترقية إلى لوحة الإدارة" : "Upgrade request sent to Admin");
      }
    } finally {
      setUpgradeBusy(false);
    }
  }

  function exportCSV() {
    const rows = [
      ["Date", "Type", "Amount", "Category", "Notes"],
      ...(data.transactions || []).map((t: any) => [t.date, t.type, t.amount, t.category, (t.notes || "").replace(/,/g, " ")]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    a.download = "mizan-ai-report.csv";
    a.click();
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  // Theme classes
  const bgPage = isDark ? "bg-[#0B0F19] text-slate-100" : "bg-slate-50 text-slate-900";
  const cardCls = isDark ? "bg-[#131A2A] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900";
  const inputCls = isDark
    ? "bg-[#0B0F19] border-slate-700 text-white placeholder:text-slate-500"
    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400";
  const subText = isDark ? "text-slate-400" : "text-slate-500";

  const activeNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0F172A] text-white flex flex-col items-center justify-center gap-3">
        <Sparkles className="w-8 h-8 text-blue-400 animate-pulse" />
        <p className="text-sm font-bold">{isAr ? "جاري تحميل ميزان AI..." : "Loading Mizan AI..."}</p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex ${bgPage} transition-colors duration-200`}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 z-50 w-72 bg-[#0F172A] text-slate-100 flex flex-col shadow-2xl transition-transform duration-300 ${
          isAr ? "right-0" : "left-0"
        } ${
          sidebarOpen
            ? "translate-x-0"
            : isAr
            ? "translate-x-full lg:translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center font-extrabold text-white">
              M
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">
                {isAr ? "ميزان" : "Mizan"} <span className="text-blue-400 text-xs">AI</span>
              </h1>
              <p className="text-[11px] text-slate-400">{isPlus ? "Plus Edition" : "Free Edition"}</p>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1.5 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                  active ? "bg-blue-600 text-white shadow-lg" : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{isAr ? item.ar : item.en}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          {profile?.role === "admin" && (
            <Link
              href="/admin"
              className="w-full py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isAr ? "لوحة الإدارة (Admin)" : "Admin Panel"}</span>
            </Link>
          )}
          <button
            onClick={signOut}
            className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-rose-600/20 text-slate-300 hover:text-rose-300 text-xs font-bold flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Shell */}
      <div className={`flex-1 flex flex-col min-w-0 pb-24 lg:pb-6 ${isAr ? "lg:mr-72" : "lg:ml-72"}`}>
        {/* Header */}
        <header
          className={`sticky top-0 z-30 border-b px-4 sm:px-6 py-3 backdrop-blur-md ${
            isDark ? "bg-[#0B0F19]/90 border-slate-800" : "bg-white/90 border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className={`lg:hidden p-2 rounded-xl ${isDark ? "bg-slate-800" : "bg-slate-100"}`}
              >
                <Menu className="w-5 h-5" />
              </button>
              <h2 className="text-base sm:text-lg font-extrabold truncate">
                {isAr ? activeNav.ar : activeNav.en}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={toggleTheme}
                title={isDark ? "Light Mode" : "Dark Mode"}
                className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-amber-300" : "bg-slate-100 text-slate-700"}`}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                onClick={toggleLang}
                className={`px-2.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 ${
                  isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isAr ? "EN" : "عربي"}</span>
              </button>

              <button
                onClick={togglePrivacy}
                className={`p-2 rounded-xl ${isDark ? "bg-slate-800 text-slate-200" : "bg-slate-100 text-slate-700"}`}
              >
                {data?.settings?.privacyMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setShowTxModal(true)}
                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">{isAr ? "إضافة" : "Add"}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. DASHBOARD */}
          {tab === "dashboard" && (
            <>
              {data.transactions.length === 0 && metrics.totalLiquidity === 0 && (
                <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
                  <div>
                    <h3 className="text-sm font-extrabold">
                      {isAr ? `أهلاً بك يا ${profile?.full_name}!` : `Welcome, ${profile?.full_name}!`}
                    </h3>
                    <p className={`text-xs ${subText}`}>
                      {isAr ? "حمّل بيانات تجريبية أو أضف أول معاملة للبدء." : "Load demo data or add your first transaction."}
                    </p>
                  </div>
                  <button onClick={loadDemoData} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                    {isAr ? "تحميل بيانات تجريبية" : "Load Demo Data"}
                  </button>
                </div>
              )}

              {/* Smart AI Bar */}
              <div className="bg-gradient-to-l from-[#0F172A] via-slate-900 to-blue-950 rounded-2xl p-4 sm:p-5 text-white shadow-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <h3 className="text-sm font-extrabold">
                      {isAr ? "الإدخال الذكي بالذكاء الاصطناعي" : "Smart AI Quick Entry"}
                    </h3>
                  </div>
                  {!isPlus && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Plus
                    </span>
                  )}
                </div>

                {isPlus ? (
                  <div className="flex gap-2">
                    <input
                      value={aiBarText}
                      onChange={(e) => setAiBarText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSmartAiEntry()}
                      placeholder={isAr ? 'مثال: "دفعت 250 غدا كاش"' : 'e.g. "Paid 250 lunch cash"'}
                      className="flex-1 px-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      onClick={startVoice}
                      className={`p-2.5 rounded-xl ${recording ? "bg-rose-500 text-white" : "bg-white/15 text-white"}`}
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleSmartAiEntry}
                      disabled={aiBarBusy}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                    >
                      {aiBarBusy ? "..." : isAr ? "تسجيل" : "Log"}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setTab("plus")}
                    className="w-full py-2.5 rounded-xl bg-white/10 border border-dashed border-amber-400/50 text-amber-300 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isAr ? "اشترك في Plus لفتح الإدخال السريع وإخفاء الإعلانات" : "Upgrade to Plus for AI & No Ads"}</span>
                  </button>
                )}
              </div>

              {/* 5 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                <div className={`p-4 rounded-2xl border ${cardCls}`}>
                  <span className={`text-xs font-bold ${subText}`}>{isAr ? "إجمالي السيولة" : "Total Liquidity"}</span>
                  <div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.totalLiquidity)}</div>
                </div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}>
                  <span className="text-xs font-bold text-emerald-500">{isAr ? "المتاح للصرف بأمان" : "Safe-to-Spend"}</span>
                  <div className="text-xl font-extrabold mt-1 text-emerald-500 money-val">{fmt(metrics.safeToSpend)}</div>
                </div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}>
                  <span className={`text-xs font-bold ${subText}`}>{isAr ? "مصاريف الشهر" : "Monthly Expenses"}</span>
                  <div className="text-xl font-extrabold mt-1 text-rose-500 money-val">{fmt(metrics.totalExpenses)}</div>
                </div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}>
                  <span className={`text-xs font-bold ${subText}`}>{isAr ? "صافي الثروة" : "Net Worth"}</span>
                  <div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.netWorth)}</div>
                </div>
                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F172A] to-blue-900 text-white">
                  <span className="text-xs font-bold text-blue-200">{isAr ? "مؤشر الصحة المالية" : "Health Score"}</span>
                  <div className="text-2xl font-extrabold mt-1 text-emerald-300">{metrics.healthScore}/100</div>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "توزيع المصاريف حسب الفئة" : "Expenses by Category"}</h3>
                {Object.keys(metrics.expByCat).length === 0 ? (
                  <p className={`text-xs ${subText}`}>{isAr ? "لا توجد مصاريف مسجلة بعد." : "No expenses recorded yet."}</p>
                ) : (
                  <div className="space-y-2.5">
                    {Object.entries(metrics.expByCat)
                      .sort((a, b) => b[1] - a[1])
                      .map(([cat, val]) => {
                        const pct = metrics.totalExpenses > 0 ? Math.round((val / metrics.totalExpenses) * 100) : 0;
                        return (
                          <div key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs font-bold">
                              <span>{catLabel(cat)}</span>
                              <span className="money-val">{fmt(val)} ({pct}%)</span>
                            </div>
                            <div className={`w-full h-2 rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-100"}`}>
                              <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* 2. WALLETS */}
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
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!walletForm.name.trim()) return;
                    persistData({
                      ...data,
                      wallets: [...data.wallets, { id: `w_${Date.now()}`, name: walletForm.name, balance: Number(walletForm.balance) || 0, currency: walletForm.currency, color: "blue" }],
                    });
                    setWalletForm({ name: "", balance: "", currency: cur, color: "blue" });
                    showToast(isAr ? "تمت إضافة المحفظة" : "Wallet added");
                  }}
                  className={`p-4 rounded-2xl border space-y-3 ${cardCls}`}
                >
                  <h3 className="text-sm font-extrabold">{isAr ? "إضافة محفظة جديدة" : "Add New Wallet"}</h3>
                  <input value={walletForm.name} onChange={(e) => setWalletForm({ ...walletForm, name: e.target.value })} placeholder={isAr ? "اسم المحفظة" : "Wallet Name"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={walletForm.balance} onChange={(e) => setWalletForm({ ...walletForm, balance: e.target.value })} placeholder={isAr ? "الرصيد" : "Balance"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "حفظ" : "Save"}</button>
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const amt = Number(transferForm.amount);
                    if (!amt || transferForm.fromId === transferForm.toId) return;
                    const wallets = data.wallets.map((w: any) => {
                      if (w.id === transferForm.fromId) return { ...w, balance: Number(w.balance) - amt };
                      if (w.id === transferForm.toId) return { ...w, balance: Number(w.balance) + amt };
                      return w;
                    });
                    persistData({ ...data, wallets });
                    setTransferForm({ ...transferForm, amount: "" });
                    showToast(isAr ? "تم التحويل الداخلي بنجاح" : "Transfer completed");
                  }}
                  className={`p-4 rounded-2xl border space-y-3 ${cardCls}`}
                >
                  <h3 className="text-sm font-extrabold flex items-center gap-1.5"><Repeat className="w-4 h-4" /> {isAr ? "تحويل داخلي" : "Internal Transfer"}</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={transferForm.fromId} onChange={(e) => setTransferForm({ ...transferForm, fromId: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}>
                      {data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                    <select value={transferForm.toId} onChange={(e) => setTransferForm({ ...transferForm, toId: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}>
                      {data.wallets.map((w: any) => <option key={w.id} value={w.id}>{w.name}</option>)}
                    </select>
                  </div>
                  <input type="number" value={transferForm.amount} onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="w-full py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">{isAr ? "تنفيذ التحويل" : "Transfer"}</button>
                </form>
              </div>
            </div>
          )}

          {/* 3. TRANSACTIONS */}
          {tab === "transactions" && (
            <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <h3 className="text-sm font-extrabold">{isAr ? "سجل المعاملات" : "Transactions"} ({data.transactions.length})</h3>
                <div className="flex gap-2">
                  <input value={txSearch} onChange={(e) => setTxSearch(e.target.value)} placeholder={isAr ? "بحث..." : "Search..."} className={`px-3 py-1.5 rounded-xl border text-xs ${inputCls}`} />
                  <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value)} className={`px-3 py-1.5 rounded-xl border text-xs ${inputCls}`}>
                    <option value="all">{isAr ? "الكل" : "All"}</option>
                    <option value="expense">{isAr ? "مصروف" : "Expense"}</option>
                    <option value="income">{isAr ? "دخل" : "Income"}</option>
                  </select>
                </div>
              </div>

              <div className="divide-y divide-slate-200/20">
                {data.transactions
                  .filter((t: any) => (txTypeFilter === "all" || t.type === txTypeFilter) && (!txSearch || `${t.notes} ${t.category}`.toLowerCase().includes(txSearch.toLowerCase())))
                  .map((t: any) => (
                    <div key={t.id} className="py-3 flex justify-between items-center gap-2">
                      <div>
                        <p className="text-sm font-bold">{t.notes || catLabel(t.category)}</p>
                        <p className={`text-[11px] ${subText}`}>{catLabel(t.category)} • {t.date}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-extrabold money-val ${t.type === "income" ? "text-emerald-500" : "text-rose-500"}`}>
                          {t.type === "income" ? "+" : "-"}{fmt(t.amount, t.currency)}
                        </span>
                        <button
                          onClick={() => persistData({ ...data, transactions: data.transactions.filter((x: any) => x.id !== t.id) })}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* 4. DEBTS */}
          {tab === "debts" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-4 rounded-2xl border ${cardCls}`}>
                  <span className="text-xs font-bold text-rose-500">{isAr ? "فلوس عليا" : "Owed by Me"}</span>
                  <div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.debtsOwe)}</div>
                </div>
                <div className={`p-4 rounded-2xl border ${cardCls}`}>
                  <span className="text-xs font-bold text-emerald-500">{isAr ? "فلوس ليا" : "Owed to Me"}</span>
                  <div className="text-xl font-extrabold mt-1 money-val">{fmt(metrics.debtsOwed)}</div>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!debtForm.person || !Number(debtForm.totalAmount)) return;
                  persistData({
                    ...data,
                    debts: [{ id: `d_${Date.now()}`, ...debtForm, totalAmount: Number(debtForm.totalAmount), paidAmount: 0 }, ...data.debts],
                  });
                  setDebtForm({ ...debtForm, person: "", totalAmount: "", notes: "" });
                  showToast(isAr ? "تم الحفظ في دفتر الديون" : "Debt saved");
                }}
                className={`p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-4 gap-2 ${cardCls}`}
              >
                <select value={debtForm.direction} onChange={(e) => setDebtForm({ ...debtForm, direction: e.target.value })} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`}>
                  <option value="owe">{isAr ? "فلوس عليا" : "Owed by Me"}</option>
                  <option value="owed">{isAr ? "فلوس ليا" : "Owed to Me"}</option>
                </select>
                <input value={debtForm.person} onChange={(e) => setDebtForm({ ...debtForm, person: e.target.value })} placeholder={isAr ? "اسم الشخص" : "Person"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                <input type="number" value={debtForm.totalAmount} onChange={(e) => setDebtForm({ ...debtForm, totalAmount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`px-3 py-2 rounded-xl border text-xs ${inputCls}`} />
                <button className="py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
              </form>

              <div className="space-y-2.5">
                {data.debts.map((d: any) => (
                  <div key={d.id} className={`p-4 rounded-2xl border flex justify-between items-center ${cardCls}`}>
                    <div>
                      <p className="text-sm font-extrabold">{d.person} <span className={`text-xs ${subText}`}>({d.direction === "owe" ? (isAr ? "عليا" : "Owe") : (isAr ? "ليا" : "Owed")})</span></p>
                      <p className={`text-xs ${subText} money-val`}>{fmt(d.paidAmount || 0)} / {fmt(d.totalAmount)}</p>
                    </div>
                    <button onClick={() => persistData({ ...data, debts: data.debts.filter((x: any) => x.id !== d.id) })} className="text-slate-400 hover:text-rose-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. OBLIGATIONS */}
          {tab === "obligations" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "الأقساط الشهرية" : "Installments"}</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!insForm.name || !Number(insForm.monthlyAmount)) return;
                    persistData({
                      ...data,
                      installments: [...data.installments, { id: `i_${Date.now()}`, name: insForm.name, monthlyAmount: Number(insForm.monthlyAmount), totalMonths: Number(insForm.totalMonths) || 12, paidMonths: 0, dueDay: Number(insForm.dueDay) || 1, paidThisMonth: false }],
                    });
                    setInsForm({ name: "", monthlyAmount: "", totalMonths: "12", dueDay: "1" });
                  }}
                  className="grid grid-cols-3 gap-2"
                >
                  <input value={insForm.name} onChange={(e) => setInsForm({ ...insForm, name: e.target.value })} placeholder={isAr ? "اسم القسط" : "Name"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={insForm.monthlyAmount} onChange={(e) => setInsForm({ ...insForm, monthlyAmount: e.target.value })} placeholder={isAr ? "القسط" : "Monthly"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                </form>
                {data.installments.map((i: any) => (
                  <div key={i.id} className="flex justify-between items-center text-xs py-2 border-t border-slate-200/20">
                    <span>{i.name} ({i.paidMonths}/{i.totalMonths})</span>
                    <strong className="money-val">{fmt(i.monthlyAmount)}</strong>
                  </div>
                ))}
              </div>

              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "الاشتراكات الدورية" : "Subscriptions"}</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!subForm.name || !Number(subForm.amount)) return;
                    persistData({
                      ...data,
                      subscriptions: [...data.subscriptions, { id: `s_${Date.now()}`, ...subForm, amount: Number(subForm.amount) }],
                    });
                    setSubForm({ ...subForm, name: "", amount: "" });
                  }}
                  className="grid grid-cols-3 gap-2"
                >
                  <input value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} placeholder={isAr ? "الخدمة" : "Service"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={subForm.amount} onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })} placeholder={isAr ? "السعر" : "Price"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="rounded-xl bg-indigo-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                </form>
                {data.subscriptions.map((s: any) => (
                  <div key={s.id} className="flex justify-between items-center text-xs py-2 border-t border-slate-200/20">
                    <span>{s.name}</span>
                    <strong className="money-val">{fmt(s.amount)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. SAVINGS & ASSETS */}
          {tab === "savings" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "أهداف الادخار" : "Savings Goals"} ({fmt(metrics.goalsSaved)})</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!goalForm.name || !Number(goalForm.targetAmount)) return;
                    persistData({
                      ...data,
                      goals: [...data.goals, { id: `g_${Date.now()}`, name: goalForm.name, targetAmount: Number(goalForm.targetAmount), savedAmount: Number(goalForm.savedAmount) || 0 }],
                    });
                    setGoalForm({ name: "", targetAmount: "", savedAmount: "0" });
                  }}
                  className="grid grid-cols-3 gap-2"
                >
                  <input value={goalForm.name} onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })} placeholder={isAr ? "الهدف" : "Goal"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={goalForm.targetAmount} onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })} placeholder={isAr ? "المستهدف" : "Target"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="rounded-xl bg-emerald-600 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                </form>
                {data.goals.map((g: any) => (
                  <div key={g.id} className="text-xs py-2 border-t border-slate-200/20 flex justify-between">
                    <span>{g.name}</span>
                    <strong className="money-val">{fmt(g.savedAmount)} / {fmt(g.targetAmount)}</strong>
                  </div>
                ))}
              </div>

              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "الأصول (الذهب والعملات)" : "Gold & FX Assets"} ({fmt(metrics.assetsVal)})</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!assetForm.name || !Number(assetForm.quantity)) return;
                    persistData({
                      ...data,
                      assets: [...data.assets, { id: `a_${Date.now()}`, ...assetForm, quantity: Number(assetForm.quantity), purchasePricePerUnit: Number(assetForm.purchasePricePerUnit) || 0 }],
                    });
                    setAssetForm({ type: "gold21", name: "", quantity: "", purchasePricePerUnit: "" });
                  }}
                  className="grid grid-cols-3 gap-2"
                >
                  <input value={assetForm.name} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} placeholder={isAr ? "الوصف" : "Asset"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <input type="number" value={assetForm.quantity} onChange={(e) => setAssetForm({ ...assetForm, quantity: e.target.value })} placeholder={isAr ? "الكمية" : "Qty"} className={`px-2.5 py-2 rounded-xl border text-xs ${inputCls}`} />
                  <button className="rounded-xl bg-amber-500 text-white text-xs font-bold">{isAr ? "إضافة" : "Add"}</button>
                </form>
                {data.assets.map((a: any) => (
                  <div key={a.id} className="text-xs py-2 border-t border-slate-200/20 flex justify-between">
                    <span>{a.name}</span>
                    <strong>{a.quantity}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. SIMULATOR */}
          {tab === "simulator" && (
            <div className={`p-5 rounded-2xl border space-y-4 max-w-2xl ${cardCls}`}>
              <h3 className="text-base font-extrabold">{isAr ? "محاكي القرارات: هل أقدر أشتري ده؟" : "What-If Purchase Simulator"}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={sim.name} onChange={(e) => setSim({ ...sim, name: e.target.value })} className={`px-3 py-2.5 rounded-xl border text-sm ${inputCls}`} />
                <input type="number" value={sim.price} onChange={(e) => setSim({ ...sim, price: Number(e.target.value) })} className={`px-3 py-2.5 rounded-xl border text-sm ${inputCls}`} />
              </div>
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 text-sm font-bold">
                {metrics.safeToSpend - sim.price >= 0
                  ? isAr ? "التقييم: آمن للشراء بناءً على السيولة الحالية." : "Verdict: Safe to buy."
                  : isAr ? "التقييم: غير منصوح به كاش حالياً — جرب التقسيط أو التأجيل." : "Verdict: Tight liquidity — consider delaying."}
              </div>
            </div>
          )}

          {/* 8. COPILOT AI */}
          {tab === "copilot" && (
            <div className={`p-5 rounded-2xl border space-y-4 ${cardCls}`}>
              {!isPlus ? (
                <div className="text-center py-8 space-y-3">
                  <Lock className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="text-base font-extrabold">{isAr ? "المستشار الذكي متاح في باقة Plus فقط" : "AI Advisor is Plus Only"}</h3>
                  <button onClick={() => setTab("plus")} className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">
                    {isAr ? "الترقية إلى Plus" : "Upgrade to Plus"}
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-sm font-extrabold flex items-center gap-2"><Bot className="w-4 h-4 text-blue-500" /> {isAr ? "المستشار المالي الذكي (Gemini AI)" : "AI Financial Advisor"}</h3>
                  <div className="space-y-2.5 max-h-80 overflow-y-auto">
                    {chatHistory.map((m, i) => (
                      <div key={i} className={`p-3 rounded-xl text-xs whitespace-pre-wrap ${m.role === "user" ? "bg-blue-600 text-white" : isDark ? "bg-[#0B0F19]" : "bg-slate-100"}`}>
                        {m.text}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="flex gap-2">
                    <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder={isAr ? "اسأل مستشارك المالي..." : "Ask your advisor..."} className={`flex-1 px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
                    <button disabled={chatBusy} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1">
                      <Send className="w-3.5 h-3.5" /> {chatBusy ? "..." : isAr ? "إرسال" : "Send"}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* 9. PLUS & PROMO CODES */}
          {tab === "plus" && (
            <div className="max-w-xl space-y-4">
              <div className={`p-6 rounded-3xl border border-amber-500/40 space-y-4 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold flex items-center gap-2"><Crown className="w-5 h-5 text-amber-500" /> {isAr ? "ميزان بلس (Plus)" : "Mizan Plus"}</h3>
                  <span className="px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold">{isPlus ? (isAr ? "مفعّلة" : "Active") : "99 EGP / mo"}</span>
                </div>
                <ul className="space-y-2 text-xs">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {isAr ? "إخفاء جميع إعلانات جوجل نهائياً" : "No Google Ads"}</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {isAr ? "المستشار الذكي + الإدخال السريع بالذكاء الاصطناعي" : "Full AI Advisor & Quick Entry"}</li>
                </ul>
                {!isPlus && (
                  <button onClick={handleRequestPlus} disabled={upgradeBusy} className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold">
                    {upgradeBusy ? "..." : isAr ? "الاشتراك في Plus (Google Play / تجربة APK)" : "Subscribe to Plus"}
                  </button>
                )}
              </div>

              <form onSubmit={handleRedeemPromo} className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h4 className="text-xs font-extrabold flex items-center gap-1.5"><Tag className="w-4 h-4 text-amber-500" /> {isAr ? "لديك كود خصم أو تفعيل؟" : "Have a Promo Code?"}</h4>
                <div className="flex gap-2">
                  <input value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} placeholder="MIZAN50" className={`flex-1 px-3 py-2 rounded-xl border text-xs uppercase font-bold ${inputCls}`} />
                  <button disabled={promoBusy} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">{promoBusy ? "..." : isAr ? "تفعيل" : "Apply"}</button>
                </div>
                {promoMsg && <p className="text-xs font-bold text-emerald-500">{promoMsg}</p>}
              </form>
            </div>
          )}

          {/* 10. PROFILE & SETTINGS */}
          {tab === "profile" && (
            <div className="max-w-2xl space-y-4">
              <div className={`p-5 rounded-2xl border space-y-3 ${cardCls}`}>
                <h3 className="text-sm font-extrabold">{isAr ? "إعدادات الحساب والنسخ الاحتياطي" : "Account & Backups"}</h3>
                <p className={`text-xs ${subText}`}>{profile?.email} • {isPlus ? "Plus" : "Free"}</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={exportCSV} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" /> {isAr ? "تصدير CSV" : "Export CSV"}
                  </button>
                  <button onClick={loadDemoData} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
                    {isAr ? "تحميل بيانات تجريبية" : "Load Demo"}
                  </button>
                </div>
              </div>
              <ChangePasswordCard />
            </div>
          )}
        </main>

        {/* Mobile Bottom Bar */}
        <nav className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-1.5 grid grid-cols-5 safe-bottom ${isDark ? "bg-[#131A2A]/95 border-slate-800" : "bg-white/95 border-slate-200"}`}>
          {["dashboard", "transactions", "debts", "copilot", "plus"].map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = tab === id;
            return (
              <button key={id} onClick={() => setTab(id as TabId)} className={`flex flex-col items-center gap-0.5 py-1 text-[10px] font-bold ${active ? "text-blue-500" : subText}`}>
                <Icon className="w-5 h-5" />
                <span>{isAr ? item.shortAr : item.shortEn}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Add Transaction Modal */}
      {showTxModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleAddTx} className={`w-full max-w-md rounded-2xl border p-5 space-y-3.5 ${cardCls}`}>
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold">{isAr ? "معاملة جديدة" : "New Transaction"}</h3>
              <button type="button" onClick={() => setShowTxModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setTxForm({ ...txForm, type: "expense" })} className={`py-2 rounded-xl text-xs font-bold ${txForm.type === "expense" ? "bg-rose-600 text-white" : "bg-slate-500/20"}`}>{isAr ? "مصروف" : "Expense"}</button>
              <button type="button" onClick={() => setTxForm({ ...txForm, type: "income" })} className={`py-2 rounded-xl text-xs font-bold ${txForm.type === "income" ? "bg-emerald-600 text-white" : "bg-slate-500/20"}`}>{isAr ? "دخل" : "Income"}</button>
            </div>
            <input type="number" required value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} placeholder={isAr ? "المبلغ" : "Amount"} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
            <select value={txForm.category} onChange={(e) => setTxForm({ ...txForm, category: e.target.value })} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`}>
              {(txForm.type === "income" ? INCOME_CATS : EXPENSE_CATS).map((c) => <option key={c.id} value={c.id}>{isAr ? c.id : c.en}</option>)}
            </select>
            <input value={txForm.notes} onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })} placeholder={isAr ? "ملاحظة" : "Notes"} className={`w-full px-3 py-2.5 rounded-xl border text-xs ${inputCls}`} />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold">{isAr ? "حفظ" : "Save"}</button>
          </form>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
