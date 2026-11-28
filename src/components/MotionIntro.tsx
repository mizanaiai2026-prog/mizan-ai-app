"use client";

import { useEffect, useState } from "react";

interface MotionIntroProps {
  userName?: string;
  isAr?: boolean;
  onDone: () => void;
}

export function MotionIntro({ userName, isAr = true, onDone }: MotionIntroProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setExiting(true), 1750);
    const t2 = setTimeout(() => onDone(), 2150);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onDone]);

  const first = (userName || "").trim().split(" ")[0];

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      className={`fixed inset-0 z-[100] bg-[#0A0A0C] text-white flex flex-col items-center justify-center p-6 ${
        exiting ? "animate-intro-exit pointer-events-none" : ""
      }`}
    >
      {/* Subtle Ambient Glow */}
      <div className="absolute w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

      {/* Custom Geometric Mizan Scale Emblem */}
      <div className="relative animate-logo-pop">
        <div className="w-24 h-24 rounded-[28px] bg-[#141417] border border-white/10 shadow-2xl flex items-center justify-center">
          <svg width="52" height="52" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Balance Beam */}
            <path
              d="M14 22L32 14L50 22"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-draw-beam"
            />
            {/* Geometric M Pillars */}
            <path
              d="M16 48V24L32 36L48 24V48"
              stroke="#F5F5F0"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-draw-beam"
            />
            {/* Center Gold Pivot Dot */}
            <circle cx="32" cy="14" r="3.5" fill="#E5C07B" />
          </svg>
        </div>
      </div>

      {/* Brand Wordmark */}
      <div className="mt-6 text-center space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight animate-text-reveal">
          {isAr ? "ميزان" : "Mizan"}
          <span className="text-emerald-400 font-medium ms-1 text-base">AI</span>
        </h1>
        <p className="text-xs text-zinc-400 font-medium animate-text-reveal-delay">
          {first
            ? isAr
              ? `أهلاً بعودتك يا ${first}`
              : `Welcome back, ${first}`
            : isAr
            ? "توازنك المالي يبدأ من هنا"
            : "Your financial balance starts here"}
        </p>
      </div>
    </div>
  );
}
