"use client";

import { useState } from "react";
import { KeyRound, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface ChangePasswordCardProps {
  isDark?: boolean;
  isAr?: boolean;
}

export function ChangePasswordCard({ isDark = false, isAr = true }: ChangePasswordCardProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError(
        isAr
          ? "كلمة المرور الجديدة يجب أن تتكون من 6 أحرف على الأقل."
          : "New password must be at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(
        isAr
          ? "تأكيد كلمة المرور غير مطابق لكلمة المرور الجديدة."
          : "Passwords do not match."
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        setError(updateErr.message || (isAr ? "تعذر تحديث كلمة المرور." : "Failed to update password."));
        return;
      }

      setSuccess(isAr ? "تم تحديث كلمة المرور بنجاح." : "Password updated successfully.");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err?.message || (isAr ? "حدث خطأ غير متوقع." : "Unexpected error."));
    } finally {
      setSaving(false);
    }
  }

  const cardCls = isDark
    ? "bg-[#131A2A] border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900 shadow-xs";
  const inputCls = isDark
    ? "bg-[#0B0F19] border-slate-700 text-white placeholder:text-slate-500 focus:border-blue-500"
    : "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500";
  const subText = isDark ? "text-slate-400" : "text-slate-500";

  return (
    <form onSubmit={handleSubmit} className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${cardCls}`}>
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/60 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-600 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold">
              {isAr ? "تغيير كلمة المرور" : "Change Password"}
            </h3>
            <p className={`text-xs ${subText}`}>
              {isAr ? "تحديث كلمة مرور حسابك الحالي بأمان" : "Update your account password securely"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPass(!showPass)}
          className={`p-2 rounded-xl border text-xs flex items-center gap-1 ${
            isDark ? "border-slate-700 text-slate-300" : "border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={`block text-xs font-bold mb-1.5 ${subText}`}>
            {isAr ? "كلمة المرور الجديدة" : "New Password"}
          </label>
          <input
            type={showPass ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition ${inputCls}`}
          />
        </div>

        <div>
          <label className={`block text-xs font-bold mb-1.5 ${subText}`}>
            {isAr ? "تأكيد كلمة المرور الجديدة" : "Confirm New Password"}
          </label>
          <input
            type={showPass ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none transition ${inputCls}`}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 p-3 rounded-xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm transition disabled:opacity-50"
        >
          {saving
            ? isAr
              ? "جاري الحفظ..."
              : "Saving..."
            : isAr
            ? "حفظ كلمة المرور الجديدة"
            : "Save New Password"}
        </button>
      </div>
    </form>
  );
}
