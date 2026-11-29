"use client";

import { useEffect, useState } from "react";
import { MizanLogo } from "./MizanLogo";

interface MotionIntroProps {
  userName?: string;
  isAr?: boolean;
  isDark?: boolean;
  onDone: () => void;
}

export function MotionIntro({
  userName,
  isAr = true,
  isDark = true,
  onDone,
}: MotionIntroProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setExiting(true), 1550);
    const t2 = setTimeout(() => onDone(), 1900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  const first = (userName || "").trim().split(" ")[0];

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between py-16 px-6 ${
        isDark ? "bg-[#0D1117] text-white" : "bg-[#F7F8FA] text-[#0D1117]"
      } ${exiting ? "animate-intro-exit pointer-events-none" : ""}`}
    >
      <div />

      <div className="flex flex-col items-center text-center space-y-5">
        <div className="animate-logo-pop">
          <MizanLogo variant="horizontal" size="lg" isDark={isDark} isAr={isAr} />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold animate-text-reveal">
            {first
              ? isAr
                ? `أهلاً برجوعك يا ${first}`
                : `Welcome back, ${first}`
              : isAr
              ? "أهلاً بك في ميزان"
              : "Welcome to Mizan"}
          </h2>
          <p className={`text-xs animate-text-reveal-delay ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            {isAr ? "فلوسك أوضح. قراراتك أهدى." : "Clearer money. Calmer decisions."}
          </p>
        </div>
      </div>

      <p className={`text-[11px] font-medium animate-text-reveal-delay ${isDark ? "text-slate-500" : "text-slate-400"}`}>
        {isAr ? "توازن واضح" : "Clear Balance"}
      </p>
    </div>
  );
}
