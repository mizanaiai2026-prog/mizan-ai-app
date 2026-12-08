"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, Shield, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { MizanMark } from "@/components/MizanLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [securityPin, setSecurityPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requiredPin = process.env.NEXT_PUBLIC_ADMIN_PIN || "";

  async function handleAdminSignIn(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (requiredPin && securityPin.trim() !== requiredPin.trim()) {
      setError("رمز التحقق الأمني للإدارة غير صحيح.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authErr) {
        setError("بيانات الدخول الإدارية غير صحيحة. تحقق من البريد وكلمة المرور.");
        return;
      }

      // Verify Super Admin role immediately before entering /admin
      const checkRes = await fetch("/api/admin/subscriptions", { cache: "no-store" });
      if (!checkRes.ok) {
        const checkJson = await checkRes.json().catch(() => ({}));
        await supabase.auth.signOut();
        setError(
          checkJson?.error || "هذا الحساب غير مصرح له بدخول لوحة تحكم الإدارة (Super Admin فقط)."
        );
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("تعذر الاتصال بخادم المصادقة. حاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full relative overflow-hidden flex items-center justify-center p-5"
      style={{
        backgroundImage:
          "linear-gradient(140deg, rgb(5, 20, 71) 7%, rgb(18, 66, 199) 43%, rgb(5, 15, 46) 79%)",
      }}
    >
      {/* Ambient Glowing Royal-Blue Orb (Matches Figma Admin 10) */}
      <div className="pointer-events-none absolute w-[520px] h-[520px] rounded-full bg-[#3B82F6]/30 blur-[110px]" />

      {/* Centered White Admin Login Card */}
      <div className="relative z-10 w-full max-w-[460px] bg-white rounded-[36px] p-8 sm:p-9 shadow-[0_18px_48px_rgba(5,15,46,0.38)] flex flex-col items-center">
        {/* Top 68x68 Royal-Blue Brand Tile */}
        <div className="w-[68px] h-[68px] rounded-[22px] bg-[#2563EB] shadow-[0_10px_24px_rgba(37,99,235,0.35)] flex items-center justify-center mb-4">
          <MizanMark size={42} withBadge={false} onBlue={true} />
        </div>

        <h1 className="text-[26px] sm:text-[28px] font-bold text-[#0B1220] tracking-[-0.5px] text-center leading-tight">
          لوحة تحكم ميزان AI
        </h1>
        <p className="text-[12px] text-[#6B7280] text-center mt-1.5 mb-6">
          دخول مصرح به فقط لمسؤولي النظام (Super Admin · Supabase Auth)
        </p>

        {error && (
          <div className="w-full mb-4 p-3.5 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAdminSignIn} className="w-full space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[12px] text-[#6B7280] text-right">
              البريد الإداري
            </label>
            <div className="bg-[#EEF1F6] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563EB] transition rounded-[16px] px-4 py-3 flex items-center gap-2.5">
              <User className="w-[18px] h-[18px] text-[#2563EB] shrink-0" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mizan.ai"
                className="w-full bg-transparent text-[14px] font-medium text-[#0B1220] placeholder:text-[#9CA3AF] text-right focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12px] text-[#6B7280] text-right">
              كلمة المرور الإدارية
            </label>
            <div className="bg-[#EEF1F6] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563EB] transition rounded-[16px] px-4 py-3 flex items-center gap-2.5">
              <Lock className="w-[18px] h-[18px] text-[#2563EB] shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••••"
                className="w-full bg-transparent text-[14px] font-medium text-[#0B1220] placeholder:text-[#9CA3AF] text-right focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[#6B7280] hover:text-[#0B1220]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12px] text-[#6B7280] text-right">
              رمز التحقق الأمني (Admin Pin / 2FA)
            </label>
            <div className="bg-[#EEF1F6] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563EB] transition rounded-[16px] px-4 py-3 flex items-center gap-2.5">
              <Shield className="w-[18px] h-[18px] text-[#2563EB] shrink-0" />
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                required={Boolean(requiredPin)}
                value={securityPin}
                onChange={(e) => setSecurityPin(e.target.value)}
                placeholder={requiredPin ? "أدخل رمز التحقق" : "اختياري (مفعّل عبر Supabase Auth)"}
                className="w-full bg-transparent text-[13.5px] font-medium text-[#0B1220] placeholder:text-[#9CA3AF] text-right tracking-wider focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full mt-2 py-[15px] rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white text-[16px] font-semibold shadow-[0_10px_24px_rgba(37,99,235,0.3)] transition disabled:opacity-60"
          >
            {busy ? "جارٍ التحقق والدخول..." : "تسجيل الدخول للوحة الإدارة ←"}
          </button>
        </form>
      </div>
    </div>
  );
}
