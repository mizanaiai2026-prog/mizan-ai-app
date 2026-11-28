"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  Sparkles,
  Target,
  Crown,
  Settings,
  Plus,
  TrendingUp,
  TrendingDown,
  Lock,
  Trash2,
  Send,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Wand2,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizePlan, PLAN_CONFIGS, type PlanType } from "@/lib/plan-limits";
import { initAdsForUser, maybeShowInterstitialAd } from "@/lib/admob";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";

type TabType = "home" | "goals" | "ai" | "plus" | "settings";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: string;
  plan: string;
  currency: string;
  monthly_budget: number;
  ai_requests_used: number;
}

interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  note: string;
  wallet: string;
  occurred_at: string;
}

interface Goal {
  id: string;
  title: string;
  target_amount: number;
  saved_amount: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabType>("home");
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);

  // Manual Transaction Form
  const [txType, setTxType] = useState<"expense" | "income">("expense");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("أكل وشرب");
  const [txWallet, setTxWallet] = useState("كاش");
  const [txNote, setTxNote] = useState("");
  const [txSaving, setTxSaving] = useState(false);

  // AI Quick Parse
  const [quickText, setQuickText] = useState("");
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickMsg, setQuickMsg] = useState("");

  // Goal Form
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalSaved, setGoalSaved] = useState("");

  // AI Chat
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  // Plus Upgrade Request (for APK testing before Google Play Billing)
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [upgradeMsg, setUpgradeMsg] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const [{ data: prof }, { data: txs }, { data: gls }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .order("occurred_at", { ascending: false })
          .limit(50),
        supabase
          .from("goals")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      const resolvedProfile: Profile = prof || {
        id: user.id,
        email: user.email || "",
        full_name: user.user_metadata?.full_name || "مستخدم ميزان",
        role: "user",
        plan: "free",
        currency: "EGP",
        monthly_budget: 15000,
        ai_requests_used: 0,
      };

      setProfile(resolvedProfile);
      setTransactions((txs as Transaction[]) || []);
      setGoals((gls as Goal[]) || []);

      // تفعيل أو إخفاء إعلانات جوجل تلقائياً حسب الباقة
      initAdsForUser(resolvedProfile.plan);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const currentPlan: PlanType = normalizePlan(profile?.plan);
  const isPlus = currentPlan === "plus";
  const planMeta = PLAN_CONFIGS[currentPlan];
  const currency = profile?.currency || "EGP";

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (t.type === "income") income += Number(t.amount) || 0;
      else expense += Number(t.amount) || 0;
    }
    return { income, expense, balance: income - expense };
  }, [transactions]);

  async function handleAddTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    const amountNum = Number(txAmount);
    if (!amountNum || amountNum <= 0) return;

    setTxSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("transactions").insert({
        user_id: profile.id,
        type: txType,
        amount: amountNum,
        category: txCategory.trim() || "عام",
        wallet: txWallet,
        note: txNote.trim(),
      });
      if (!error) {
        setTxAmount("");
        setTxNote("");
        await loadAll();
        await maybeShowInterstitialAd(profile.plan);
      }
    } finally {
      setTxSaving(false);
    }
  }

  async function handleDeleteTransaction(id: string) {
    const supabase = createClient();
    await supabase.from("transactions").delete().eq("id", id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleQuickParse(e: React.FormEvent) {
    e.preventDefault();
    if (!isPlus) {
      setTab("plus");
      return;
    }
    if (!quickText.trim()) return;

    setQuickLoading(true);
    setQuickMsg("");
    try {
      const res = await fetch("/api/ai/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: quickText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setQuickMsg(data?.error || "تعذر تحليل النص.");
        return;
      }

      const p = data.parsed;
      if (profile && Number(p?.amount) > 0) {
        const supabase = createClient();
        await supabase.from("transactions").insert({
          user_id: profile.id,
          type: p.type === "income" ? "income" : "expense",
          amount: Number(p.amount),
          category: p.category || "عام",
          wallet: p.wallet || "كاش",
          note: p.note || quickText,
        });
        setQuickText("");
        setQuickMsg(`تمت الإضافة بالذكاء الاصطناعي: ${p.amount} ${currency} (${p.category})`);
        await loadAll();
      } else {
        setQuickMsg("لم يتم التعرف على مبلغ واضح في الجملة.");
      }
    } finally {
      setQuickLoading(false);
    }
  }

  async function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !goalTitle.trim() || !Number(goalTarget)) return;

    const supabase = createClient();
    const { error } = await supabase.from("goals").insert({
      user_id: profile.id,
      title: goalTitle.trim(),
      target_amount: Number(goalTarget),
      saved_amount: Number(goalSaved) || 0,
    });
    if (!error) {
      setGoalTitle("");
      setGoalTarget("");
      setGoalSaved("");
      await loadAll();
    }
  }

  async function handleDeleteGoal(id: string) {
    const supabase = createClient();
    await supabase.from("goals").delete().eq("id", id);
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!isPlus) {
      setTab("plus");
      return;
    }
    if (!chatInput.trim()) return;

    const userMsg = chatInput.trim();
    setChatHistory((prev) => [...prev, { role: "user", text: userMsg }]);
    setChatInput("");
    setChatLoading(true);
    setChatError("");

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userMsg,
          context: {
            currency,
            balance: totals.balance,
            income: totals.income,
            expense: totals.expense,
            recentCount: transactions.length,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setChatError(data?.error || "تعذر الاتصال بالمساعد الذكي.");
        return;
      }
      setChatHistory((prev) => [...prev, { role: "ai", text: data.reply || "" }]);
    } catch (err: any) {
      setChatError(err?.message || "حدث خطأ غير متوقع.");
    } finally {
      setChatLoading(false);
    }
  }

  async function handleRequestPlus() {
    setUpgradeBusy(true);
    setUpgradeMsg("");
    try {
      const res = await fetch("/api/payments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "Google Play (تجربة APK)",
          amount: 99,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUpgradeMsg(data?.error || "تعذر إرسال طلب الترقية.");
        return;
      }
      setUpgradeMsg("تم إرسال طلب تفعيل Plus التجريبي. يمكنك قبوله الآن من لوحة الإدارة أو انتظار التفعيل.");
    } finally {
      setUpgradeBusy(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 pb-28">
      {/* Top App Header */}
      <header className="sticky top-0 z-20 bg-[#0B0F19]/90 backdrop-blur-md border-b border-slate-800/80 px-4 py-3.5">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400">أهلاً بك في ميزان AI</p>
            <h1 className="text-base font-extrabold text-white">
              {profile?.full_name || "مستخدم ميزان"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("plus")}
              className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold flex items-center gap-1 ${
                isPlus
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                  : "bg-slate-800 text-slate-300 border border-slate-700"
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>{planMeta.badge}</span>
            </button>

            <button
              type="button"
              onClick={loadAll}
              title="تحديث البيانات"
              className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-5 space-y-5">
        {/* TAB 1: HOME */}
        {tab === "home" && (
          <>
            {/* Balance Card */}
            <section className="rounded-3xl bg-gradient-to-br from-[#162238] to-[#111827] border border-slate-800 p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-bold">الرصيد الصافي</span>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">
                  {currency}
                </span>
              </div>
              <div className="text-3xl font-extrabold text-white tracking-tight">
                {totals.balance.toLocaleString("en-US")}{" "}
                <span className="text-sm font-bold text-slate-400">{currency}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="bg-[#0B0F19]/60 rounded-2xl p-3 border border-slate-800/80">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                    <TrendingUp className="w-4 h-4" />
                    <span>الدخل</span>
                  </div>
                  <div className="text-base font-extrabold text-white mt-1">
                    {totals.income.toLocaleString("en-US")}
                  </div>
                </div>
                <div className="bg-[#0B0F19]/60 rounded-2xl p-3 border border-slate-800/80">
                  <div className="flex items-center gap-1.5 text-rose-400 text-xs font-bold">
                    <TrendingDown className="w-4 h-4" />
                    <span>المصاريف</span>
                  </div>
                  <div className="text-base font-extrabold text-white mt-1">
                    {totals.expense.toLocaleString("en-US")}
                  </div>
                </div>
              </div>
            </section>

            {/* AI Quick Entry (Locked on Free, Unlocked on Plus) */}
            <section className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-amber-400" />
                  <h2 className="text-xs font-extrabold text-white">الإدخال السريع بالذكاء الاصطناعي</h2>
                </div>
                {!isPlus && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 font-extrabold flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Plus
                  </span>
                )}
              </div>

              {isPlus ? (
                <form onSubmit={handleQuickParse} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={quickText}
                      onChange={(e) => setQuickText(e.target.value)}
                      placeholder="مثال: صرفت 180 جنيه مواصلات وأكل"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      disabled={quickLoading}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold disabled:opacity-50"
                    >
                      {quickLoading ? "..." : "سجّل"}
                    </button>
                  </div>
                  {quickMsg && <p className="text-[11px] text-emerald-400 font-bold">{quickMsg}</p>}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setTab("plus")}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#0B0F19] border border-dashed border-amber-500/40 text-xs text-amber-300 font-bold flex items-center justify-center gap-2"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>اشترك في Plus لفتح الإدخال السريع بالذكاء الاصطناعي</span>
                </button>
              )}
            </section>

            {/* Manual Transaction Entry (Free for Everyone) */}
            <form
              onSubmit={handleAddTransaction}
              className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-3"
            >
              <h2 className="text-xs font-extrabold text-white">إضافة معاملة يدوياً (مجاني)</h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTxType("expense")}
                  className={`py-2 rounded-xl text-xs font-extrabold ${
                    txType === "expense"
                      ? "bg-rose-500 text-white"
                      : "bg-[#0B0F19] text-slate-400 border border-slate-800"
                  }`}
                >
                  مصروف
                </button>
                <button
                  type="button"
                  onClick={() => setTxType("income")}
                  className={`py-2 rounded-xl text-xs font-extrabold ${
                    txType === "income"
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-[#0B0F19] text-slate-400 border border-slate-800"
                  }`}
                >
                  دخل
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="المبلغ"
                  className="px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                >
                  <option value="أكل وشرب">أكل وشرب</option>
                  <option value="مواصلات">مواصلات</option>
                  <option value="فواتير وسكن">فواتير وسكن</option>
                  <option value="تسوق">تسوق</option>
                  <option value="راتب / شغل">راتب / شغل</option>
                  <option value="عام">عام</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={txWallet}
                  onChange={(e) => setTxWallet(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                >
                  <option value="كاش">كاش</option>
                  <option value="حساب بنكي">حساب بنكي</option>
                  <option value="محفظة إلكترونية">محفظة إلكترونية</option>
                </select>
                <input
                  type="text"
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder="ملاحظة (اختياري)"
                  className="px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={txSaving}
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>{txSaving ? "جاري الحفظ..." : "إضافة المعاملة"}</span>
              </button>
            </form>

            {/* Recent Transactions */}
            <section className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-3">
              <h2 className="text-xs font-extrabold text-white">آخر المعاملات ({transactions.length})</h2>
              {transactions.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">لا توجد معاملات مسجلة بعد.</p>
              ) : (
                <div className="divide-y divide-slate-800">
                  {transactions.slice(0, 15).map((t) => (
                    <div key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-white">
                          {t.category}{" "}
                          <span className="text-[10px] text-slate-400 font-normal">• {t.wallet}</span>
                        </p>
                        {t.note && <p className="text-[11px] text-slate-400 mt-0.5">{t.note}</p>}
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`text-xs font-extrabold ${
                            t.type === "income" ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {t.type === "income" ? "+" : "-"}
                          {Number(t.amount).toLocaleString("en-US")}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTransaction(t.id)}
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: GOALS */}
        {tab === "goals" && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddGoal}
              className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-3"
            >
              <h2 className="text-sm font-extrabold text-white">هدف ادخار جديد</h2>
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => setGoalTitle(e.target.value)}
                placeholder="اسم الهدف (مثال: موبايل جديد أو صندوق طوارئ)"
                className="w-full px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder="المبلغ المستهدف"
                  className="px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                />
                <input
                  type="number"
                  value={goalSaved}
                  onChange={(e) => setGoalSaved(e.target.value)}
                  placeholder="المدخر حالياً"
                  className="px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
              >
                حفظ الهدف
              </button>
            </form>

            <div className="space-y-3">
              {goals.map((g) => {
                const pct = Math.min(100, Math.round((Number(g.saved_amount) / Number(g.target_amount)) * 100));
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-white">{g.title}</h3>
                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(g.id)}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>
                        {Number(g.saved_amount).toLocaleString("en-US")} /{" "}
                        {Number(g.target_amount).toLocaleString("en-US")} {currency}
                      </span>
                      <span className="text-emerald-400 font-bold">{pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {goals.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">لم تضف أي أهداف بعد.</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: AI ASSISTANT */}
        {tab === "ai" && (
          <div className="space-y-4">
            {!isPlus ? (
              <div className="rounded-3xl bg-[#131A2A] border border-amber-500/30 p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-400 mx-auto flex items-center justify-center">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-extrabold text-white">
                    المساعد المالي الذكي حصري لمشتركي Plus
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    اشترك في ميزان بلس لفتح التحليل الذكي لمصاريفك، خطط التوفير المخصصة، والإدخال
                    السريع بالذكاء الاصطناعي بدون أي إعلانات.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("plus")}
                  className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs"
                >
                  الترقية إلى ميزان بلس (Plus)
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>المساعد المالي الذكي (Plus)</span>
                  </h2>
                </div>

                <div className="space-y-2.5 max-h-[50vh] overflow-y-auto">
                  {chatHistory.length === 0 && (
                    <p className="text-xs text-slate-400 bg-[#0B0F19] p-3.5 rounded-xl border border-slate-800">
                      اسألني عن تحليل مصاريفك، أفضل طريقة لتقسيم راتبك، أو خطة للوصول لهدفك المالي.
                    </p>
                  )}
                  {chatHistory.map((m, i) => (
                    <div
                      key={i}
                      className={`p-3 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${
                        m.role === "user"
                          ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-100"
                          : "bg-[#0B0F19] border border-slate-800 text-slate-200"
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                </div>

                {chatError && (
                  <p className="text-xs font-bold text-rose-400 bg-rose-500/10 p-3 rounded-xl">
                    {chatError}
                  </p>
                )}

                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="اكتب سؤالك المالي هنا..."
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs flex items-center gap-1 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{chatLoading ? "..." : "إرسال"}</span>
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PLUS SUBSCRIPTION */}
        {tab === "plus" && (
          <div className="space-y-4">
            <div className="rounded-3xl bg-gradient-to-br from-amber-500/20 via-[#131A2A] to-[#131A2A] border border-amber-500/40 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Crown className="w-6 h-6 text-amber-400" />
                  <h2 className="text-lg font-extrabold text-white">ميزان بلس (Plus)</h2>
                </div>
                <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-500 text-slate-950">
                  {isPlus ? "مفعّلة" : "الأفضل"}
                </span>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>إخفاء جميع إعلانات جوجل نهائياً</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>المساعد المالي الذكي (Gemini AI) غير محدود</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>الإدخال السريع للمصاريف بالذكاء الاصطناعي</span>
                </li>
              </ul>

              {isPlus ? (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold text-center">
                  أنت مشترك حالياً في باقة ميزان بلس — الإعلانات مخفية وكل ميزات AI مفتوحة.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={upgradeBusy}
                    onClick={handleRequestPlus}
                    className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs disabled:opacity-50"
                  >
                    {upgradeBusy ? "جاري إرسال الطلب..." : "الاشتراك في Plus عبر Google Play (وضع التجربة)"}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center">
                    في نسخة APK التجريبية يتم تسجيل الطلب في لوحة الإدارة لتجربة الترقية قبل الربط
                    الرسمي على Google Play Console.
                  </p>
                </div>
              )}

              {upgradeMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                  {upgradeMsg}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: SETTINGS */}
        {tab === "settings" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#131A2A] border border-slate-800 p-4 space-y-2">
              <h2 className="text-sm font-extrabold text-white">بيانات الحساب</h2>
              <p className="text-xs text-slate-400">البريد: {profile?.email}</p>
              <p className="text-xs text-slate-400">
                الباقة الحالية:{" "}
                <strong className={isPlus ? "text-amber-400" : "text-slate-200"}>
                  {planMeta.label}
                </strong>
              </p>
              {profile?.role === "admin" && (
                <Link
                  href="/admin"
                  className="mt-2 w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>فتح لوحة الإدارة (Admin)</span>
                </Link>
              )}
            </div>

            <ChangePasswordCard />

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-extrabold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-[#131A2A]/95 backdrop-blur-md border-t border-slate-800 safe-bottom">
        <div className="max-w-lg mx-auto grid grid-cols-5 px-2 py-2">
          {[
            { id: "home", label: "الرئيسية", icon: Home },
            { id: "goals", label: "الأهداف", icon: Target },
            { id: "ai", label: "الذكاء AI", icon: Sparkles },
            { id: "plus", label: "بلس", icon: Crown },
            { id: "settings", label: "الإعدادات", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TabType)}
                className={`flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition ${
                  active ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
