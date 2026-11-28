// @ts-nocheck
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Phone,
  Globe,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const ARAB_COUNTRIES = [
  "مصر", "السعودية", "الإمارات", "الكويت", "قطر", "البحرين", "عمان",
  "الأردن", "المغرب", "الجزائر", "تونس", "العراق", "لبنان", "فلسطين", "أخرى",
];

export default function LoginPage() {
  const router = useRouter();
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  // Sign Up Extra Fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("مصر");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isAr = lang === "ar";

  async function handleLogin(e: any) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (err) {
        setError(
          isAr
            ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
            : "Invalid email or password."
        );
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
    setSuccess("");

    if (!acceptedTerms) {
      setError(
        isAr
          ? "يجب الموافقة على سياسة الخصوصية والشروط والأحكام أولاً للمتابعة."
          : "You must agree to the Privacy Policy & Terms to continue."
      );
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
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            country,
            age: age ? Number(age) : null,
            gender,
            base_currency: currency,
          },
        },
      });

      if (signErr) {
        setError(signErr.message || (isAr ? "تعذر إنشاء الحساب." : "Could not create account."));
        return;
      }

      // حفظ البيانات الشخصية وتاريخ الموافقة على السياسات فور الدخول
      if (signData?.session) {
        await fetch("/api/app-state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: fullName.trim(),
            country,
            age: age ? Number(age) : null,
            gender,
            appData: {
              settings: {
                lang,
                theme: "dark",
                baseCurrency: currency,
                phone: phone.trim(),
                onboardingCompleted: false,
              },
            },
          }),
        }).catch(() => {});

        await fetch("/api/account/accept-terms", { method: "POST" }).catch(() => {});
        router.replace("/dashboard");
      } else {
        setSuccess(
          isAr
            ? "تم إنشاء حسابك! يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول."
            : "Account created! Please check your email to confirm, then sign in."
        );
        setMode("login");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword(e: any) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!email.trim()) {
      setError(isAr ? "أدخل بريدك الإلكتروني أولاً." : "Please enter your email.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/dashboard`,
      });
      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setSuccess(
        isAr
          ? "تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح! راجع البريد الوارد أو الرسائل غير المرغوب فيها."
          : "Password reset link sent to your email! Check your inbox or spam folder."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen bg-[#0D1117] text-[#F5F7FA] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden"
    >
      {/* Subtle Brand Ambient Light */}
      <div
        className="pointer-events-none fixed -top-32 -left-24 w-80 h-80 rounded-full blur-3xl opacity-35"
        style={{ background: "radial-gradient(circle, rgba(37,99,235,0.6) 0%, transparent 72%)" }}
      />
      <div
        className="pointer-events-none fixed -bottom-32 -right-24 w-80 h-80 rounded-full blur-3xl opacity-25"
        style={{ background: "radial-gradient(circle, rgba(16,185,129,0.55) 0%, transparent 72%)" }}
      />

      {/* Language Switcher */}
      <button
        onClick={() => setLang(isAr ? "en" : "ar")}
        className="fixed top-5 end-5 z-20 px-3.5 py-2 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold flex items-center gap-1.5 transition"
      >
        <Globe className="w-3.5 h-3.5 text-[#E5C07B]" />
        <span>{isAr ? "English" : "العربية"}</span>
      </button>

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Official Mizan Geometric Emblem & Brand Wordmark */}
        <div className="text-center space-y-3">
          <div className="w-20 h-20 rounded-[24px] bg-[#14191F] border border-white/10 shadow-2xl mx-auto flex items-center justify-center">
            <svg width="44" height="44" viewBox="0 0 64 64" fill="none">
              <path d="M14 22L32 14L50 22" stroke="#10B981" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M16 48V24L32 36L48 24V48" stroke="#F5F5F0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="32" cy="14" r="3.8" fill="#E5C07B" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-display font-extrabold tracking-tight text-white">
              {isAr ? "ميزان" : "Mizan"} <span className="text-emerald-400 text-lg">AI</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {isAr ? "مساعدك الشخصي لتنظيم مصاريفك ومدخراتك بوضوح" : "Your smart personal finance companion"}
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-[#141A22] border border-white/[0.08] rounded-[30px] p-6 shadow-2xl space-y-5">
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0D1117] border border-white/[0.06]">
              <button
                type="button"
                onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
                className={`py-2.5 rounded-xl text-xs font-display font-extrabold transition ${
                  mode === "login" ? "bg-white text-[#14191F] shadow-sm" : "text-slate-400 hover:text-white"
                }`}
              >
                {isAr ? "تسجيل الدخول" : "Sign In"}
              </button>
              <button
                type="button"
                onClick={() => { setMode("signup"); setError(""); setSuccess(""); }}
                className={`py-2.5 rounded-xl text-xs font-display font-extrabold transition ${
                  mode === "signup" ? "bg-emerald-500 text-[#0D1117] shadow-sm" : "text-slate-400 hover:text-white"
                }`}
              >
                {isAr ? "حساب جديد" : "Create Account"}
              </button>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1.5">
                  {isAr ? "البريد الإلكتروني" : "Email Address"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full ps-10 pe-3.5 py-3 rounded-2xl bg-[#0D1117] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-400">
                    {isAr ? "كلمة المرور" : "Password"}
                  </label>
                  <button
                    type="button"
                    onClick={() => { setMode("forgot"); setError(""); setSuccess(""); }}
                    className="text-[11px] font-bold text-emerald-400 hover:underline"
                  >
                    {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full ps-10 pe-10 py-3 rounded-2xl bg-[#0D1117] border border-white/10 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute end-3.5 top-3.5 text-slate-500 hover:text-slate-300"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-l from-blue-600 to-blue-500 hover:opacity-95 text-white text-sm font-display font-extrabold shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-50"
              >
                <span>{busy ? (isAr ? "جاري الدخول..." : "Signing in...") : isAr ? "دخول إلى حسابي" : "Sign In"}</span>
                {isAr ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          )}

          {/* SIGN UP FORM (WITH FULL DEMOGRAPHICS + MANDATORY TERMS CHECKBOX) */}
          {mode === "signup" && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "الاسم الكامل" : "Full Name"}</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute start-3.5 top-3.5" />
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={isAr ? "مثلاً: أحمد محمد" : "John Doe"} className="w-full ps-10 pe-3.5 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-500" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "البريد الإلكتروني" : "Email"}</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="w-full px-3.5 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-500" />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "كلمة المرور (6 أحرف على الأقل)" : "Password (min 6 chars)"}</label>
                <div className="relative">
                  <input type={showPass ? "text" : "password"} required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full ps-3.5 pe-10 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-500" />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute end-3.5 top-3 text-slate-500">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "رقم الهاتف (اختياري)" : "Phone (Optional)"}</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010xxxxxxxx" className="w-full px-3 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "العملة الأساسية" : "Currency"}</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full px-3 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-xs text-white font-bold">
                    <option value="EGP">EGP</option>
                    <option value="SAR">SAR</option>
                    <option value="AED">AED</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "البلد" : "Country"}</label>
                  <select value={country} onChange={(e) => setCountry(e.target.value)} className="w-full px-2.5 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-xs text-white">
                    {ARAB_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "العمر" : "Age"}</label>
                  <input type="number" min="12" max="100" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" className="w-full px-2.5 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-xs text-white" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">{isAr ? "الجنس" : "Gender"}</label>
                  <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full px-2.5 py-2.5 rounded-2xl bg-[#0D1117] border border-white/10 text-xs text-white">
                    <option value="">--</option>
                    <option value="male">{isAr ? "ذكر" : "Male"}</option>
                    <option value="female">{isAr ? "أنثى" : "Female"}</option>
                  </select>
                </div>
              </div>

              {/* Mandatory Privacy & Terms Consent */}
              <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#0D1117] border border-white/[0.08] cursor-pointer text-[11px] text-slate-300 leading-relaxed">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-500 shrink-0"
                />
                <span>
                  {isAr
                    ? "أوافق على سياسة الخصوصية والشروط والأحكام، وإخلاء المسؤولية القانونية، وسياسة عدم استرداد مبالغ الاشتراكات."
                    : "I agree to the Privacy Policy, Terms of Use, Legal Disclaimer, and Non-Refundable Subscription Policy."}
                </span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0D1117] text-sm font-display font-extrabold active:scale-[0.98] transition disabled:opacity-50"
              >
                {busy ? (isAr ? "جاري إنشاء الحساب..." : "Creating...") : isAr ? "إنشاء حسابي مجاناً" : "Create Free Account"}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {mode === "forgot" && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-display font-extrabold text-white">{isAr ? "استعادة كلمة المرور" : "Reset Password"}</h2>
                  <p className="text-[11px] text-slate-400">{isAr ? "أدخل بريدك الإلكتروني وسنرسل لك رابط تعيين كلمة مرور جديدة" : "Enter your email to receive a reset link"}</p>
                </div>
              </div>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-4 py-3 rounded-2xl bg-[#0D1117] border border-white/10 text-sm text-white focus:outline-none focus:border-emerald-500"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 text-[#0D1117] text-sm font-display font-extrabold disabled:opacity-50"
              >
                {busy ? "..." : isAr ? "إرسال رابط الاستعادة" : "Send Reset Link"}
              </button>

              <button
                type="button"
                onClick={() => { setMode("login"); setError(""); setSuccess(""); }}
                className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white"
              >
                {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>{isAr ? "بياناتك محمية ومشفرة بالكامل" : "Your data is encrypted & protected"}</span>
        </p>
      </div>
    </div>
  );
}
