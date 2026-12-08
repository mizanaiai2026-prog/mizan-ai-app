// @ts-nocheck
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MizanLogo } from "@/components/MizanLogo";

const ARAB_COUNTRIES = [
  "مصر", "السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "عمان",
  "الأردن", "المغرب", "الجزائر", "تونس", "العراق", "لبنان", "فلسطين", "أخرى",
];

export default function LoginPage() {
  const router = useRouter();
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [isDark, setIsDark] = useState(false);
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "forgot_sent">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("مصر");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isAr = lang === "ar";
  const bg = isDark ? "bg-[#0B0F14] text-white" : "bg-[#F2F4F8] text-[#0B1220]";
  const cardCls = isDark
    ? "bg-[#121821] border border-[#1F2937] shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
    : "bg-white border border-slate-200/80 shadow-[0_18px_45px_rgba(15,52,166,0.1)]";
  const inputCls = isDark
    ? "bg-[#0E141C] border-[#243244] text-white placeholder:text-slate-500 focus:border-[#3B82F6]"
    : "bg-[#F8FAFD] border-slate-200 text-[#0B1220] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white";
  const muted = isDark ? "text-slate-400" : "text-slate-500";

  async function handleLogin(e: any) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err) {
        setError(isAr ? "تعذر تسجيل الدخول. راجع البريد وكلمة المرور وحاول تاني." : "Could not sign in. Check your email and password.");
        return;
      }
      router.replace("/dashboard");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignup(e: any) {
    e.preventDefault();
    setError("");
    if (!acceptedTerms) {
      setError(isAr ? "يجب الموافقة على الخصوصية والشروط وسياسة الإلغاء وعدم الاسترداد." : "Please accept the Privacy Policy & Terms.");
      return;
    }
    if (password.length < 6) {
      setError(isAr ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل." : "Password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: signData, error: signErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), phone: phone.trim(), country, age: age ? Number(age) : null, gender, base_currency: currency },
        },
      });
      if (signErr) {
        setError(signErr.message || (isAr ? "تعذر إنشاء الحساب." : "Could not create account."));
        return;
      }
      if (signData?.session) {
        await fetch("/api/app-state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            country,
            age: age ? Number(age) : null,
            gender,
            appData: { settings: { lang, theme: isDark ? "dark" : "light", baseCurrency: currency, phone: phone.trim(), onboardingCompleted: false } },
          }),
        }).catch(() => {});
        await fetch("/api/account/accept-terms", { method: "POST" }).catch(() => {});
        router.replace("/dashboard");
      } else {
        setMode("forgot_sent");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot(e: any) {
    e.preventDefault();
    setError("");
    if (!email.trim()) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/dashboard` });
      if (err) { setError(err.message); return; }
      setMode("forgot_sent");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div dir={isAr ? "rtl" : "ltr"} className={`min-h-screen ${bg} relative overflow-hidden flex flex-col justify-between p-5 safe-top safe-bottom transition-colors`}>
      {/* Royal Blue Top Atmospheric Gradient */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[#1D4ED8] via-[#2563EB]/75 to-transparent" />

      {/* Top Bar */}
      <div className="relative z-10 max-w-md w-full mx-auto flex items-center justify-between">
        <button
          onClick={() => setLang(isAr ? "en" : "ar")}
          className="px-3.5 py-1.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-extrabold"
        >
          {isAr ? "English" : "العربية"}
        </button>
        <button
          onClick={() => setIsDark(!isDark)}
          className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center"
        >
          {isDark ? <Sun className="w-4 h-4 text-[#E5C07B]" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Auth Card */}
      <div className={`relative z-10 max-w-md w-full mx-auto my-auto p-6 sm:p-8 rounded-[30px] ${cardCls} space-y-6`}>
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <MizanLogo variant="horizontal" size="md" isDark={isDark} isAr={isAr} />
          </div>

          {mode === "login" && (
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold">{isAr ? "أهلاً برجوعك." : "Welcome back."}</h1>
              <p className={`text-xs ${muted}`}>{isAr ? "خطوة بسيطة، وصورتك المالية تبقى أوضح." : "One simple step for clearer finances."}</p>
            </div>
          )}
          {mode === "signup" && (
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold">{isAr ? "نبدأ على وضوح." : "Start with clarity."}</h1>
              <p className={`text-xs ${muted}`}>{isAr ? "اعمل حسابك وخلي أموالك في صورة واحدة." : "Create your account and see everything in one place."}</p>
            </div>
          )}
          {mode === "forgot" && (
            <div className="space-y-1">
              <h1 className="text-2xl font-extrabold">{isAr ? "نرجّع لك الدخول." : "Reset your access."}</h1>
              <p className={`text-xs ${muted}`}>{isAr ? "اكتب بريد حسابك، وهنبعت لك رابط تعيين كلمة مرور جديدة." : "Enter your email and we will send a reset link."}</p>
            </div>
          )}
        </div>

        {(mode === "login" || mode === "signup") && (
          <div className={`grid grid-cols-2 p-1 rounded-2xl border ${isDark ? "bg-[#0B0F14] border-[#1F2937]" : "bg-[#F2F4F8] border-slate-200"}`}>
            <button
              type="button"
              onClick={() => { setMode("login"); setError(""); }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${mode === "login" ? "bg-[#2563EB] text-white shadow-sm" : muted}`}
            >
              {isAr ? "دخول" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => { setMode("signup"); setError(""); }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${mode === "signup" ? "bg-[#2563EB] text-white shadow-sm" : muted}`}
            >
              {isAr ? "حساب جديد" : "Sign Up"}
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className={`block text-[11px] font-bold mb-1.5 ${muted}`}>{isAr ? "البريد الإلكتروني" : "Email"}</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="omar@example.com" className={`w-full ps-10 pe-4 py-3 rounded-2xl border text-sm focus:outline-none ${inputCls}`} />
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className={`text-[11px] font-bold ${muted}`}>{isAr ? "كلمة المرور" : "Password"}</label>
                <button type="button" onClick={() => { setMode("forgot"); setError(""); }} className="text-[11px] font-extrabold text-[#2563EB]">
                  {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute start-3.5 top-3.5" />
                <input type={showPass ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={`w-full ps-10 pe-10 py-3 rounded-2xl border text-sm focus:outline-none ${inputCls}`} />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute end-3.5 top-3.5 text-slate-400">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={busy} className="w-full py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-extrabold shadow-[0_8px_22px_rgba(37,99,235,0.32)] active:scale-[0.98] transition disabled:opacity-50">
              {busy ? "..." : error ? (isAr ? "المحاولة مرة أخرى" : "Try Again") : isAr ? "دخول لحسابك" : "Sign In"}
            </button>
          </form>
        )}

        {mode === "signup" && (
          <form onSubmit={handleSignup} className="space-y-3.5">
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الاسم الكامل" : "Full Name"}</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={isAr ? "عمر أحمد" : "Omar Ahmed"} className={`w-full px-4 py-2.5 rounded-2xl border text-sm focus:outline-none ${inputCls}`} />
            </div>
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "البريد الإلكتروني" : "Email"}</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className={`w-full px-4 py-2.5 rounded-2xl border text-sm focus:outline-none ${inputCls}`} />
            </div>
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "كلمة المرور (6 أحرف على الأقل)" : "Password (min 6 chars)"}</label>
              <input type={showPass ? "text" : "password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={`w-full px-4 py-2.5 rounded-2xl border text-sm focus:outline-none ${inputCls}`} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "رقم الهاتف · اختياري" : "Phone · Optional"}</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20..." className={`w-full px-3.5 py-2.5 rounded-2xl border text-xs ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "العملة الأساسية" : "Currency"}</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={`w-full px-3 py-2.5 rounded-2xl border text-xs font-extrabold ${inputCls}`}>
                  <option value="EGP">EGP</option><option value="SAR">SAR</option><option value="AED">AED</option><option value="USD">USD</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "البلد" : "Country"}</label>
                <select value={country} onChange={(e) => setCountry(e.target.value)} className={`w-full px-2.5 py-2.5 rounded-2xl border text-xs ${inputCls}`}>
                  {ARAB_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "العمر" : "Age"}</label>
                <input type="number" min="12" max="100" value={age} onChange={(e) => setAge(e.target.value)} placeholder="28" className={`w-full px-2.5 py-2.5 rounded-2xl border text-xs ${inputCls}`} />
              </div>
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>{isAr ? "الجنس" : "Gender"}</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className={`w-full px-2.5 py-2.5 rounded-2xl border text-xs ${inputCls}`}>
                  <option value="">--</option><option value="male">{isAr ? "ذكر" : "Male"}</option><option value="female">{isAr ? "أنثى" : "Female"}</option>
                </select>
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-[11px] leading-relaxed cursor-pointer pt-1">
              <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="w-4 h-4 mt-0.5 accent-[#2563EB] shrink-0" />
              <span className={muted}>
                {isAr ? "أوافق على الخصوصية والشروط وسياسة الإلغاء وعدم الاسترداد." : "I agree to the Privacy Policy, Terms & Non-Refundable Policy."}
              </span>
            </label>
            <button type="submit" disabled={busy} className="w-full py-3.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-extrabold shadow-md active:scale-[0.98] transition disabled:opacity-50">
              {busy ? "..." : isAr ? "إنشاء حساب" : "Create Account"}
            </button>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="omar@example.com" className={`w-full px-4 py-3 rounded-2xl border text-sm ${inputCls}`} />
            <button type="submit" disabled={busy} className="w-full py-3.5 rounded-2xl bg-[#2563EB] text-white text-sm font-extrabold">
              {busy ? "..." : isAr ? "إرسال رابط الاستعادة" : "Send Reset Link"}
            </button>
            <button type="button" onClick={() => setMode("login")} className={`w-full py-3 rounded-2xl border text-xs font-bold ${isDark ? "border-[#1F2937]" : "border-slate-200"}`}>
              {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
            </button>
          </form>
        )}

        {mode === "forgot_sent" && (
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#10B981]/15 text-[#10B981] mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold">{isAr ? "راجع بريدك." : "Check your email."}</h2>
            <p className={`text-xs leading-relaxed ${muted}`}>
              {isAr ? "لو البريد مرتبط بحساب، هيوصلك الرابط خلال دقائق. راجع صندوق الرسائل غير المرغوب فيها لو ما وصلتش." : "If the email is linked to an account, you will receive a link within minutes."}
            </p>
            <button onClick={() => setMode("login")} className="w-full py-3.5 rounded-2xl bg-[#2563EB] text-white text-sm font-extrabold">
              {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <p className={`relative z-10 text-center text-[11px] flex items-center justify-center gap-1.5 ${muted}`}>
        <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
        <span>{isAr ? "بياناتك مشفرة وتحت سيطرتك" : "Your data is encrypted & under your control"}</span>
      </p>
    </div>
  );
}
