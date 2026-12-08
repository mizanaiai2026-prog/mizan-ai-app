"use client";

interface MizanLogoProps {
  variant?: "mark" | "horizontal" | "stacked";
  size?: "sm" | "md" | "lg";
  isDark?: boolean;
  isAr?: boolean;
  withBadge?: boolean;
}

export function MizanMark({
  size = 32,
  withBadge = true,
  onBlue = false,
}: {
  size?: number;
  withBadge?: boolean;
  onBlue?: boolean;
}) {
  const strokeColor = withBadge || onBlue ? "#FFFFFF" : "#1D4ED8";

  const vector = (
    <svg
      width={withBadge ? Math.round(size * 0.68) : size}
      height={withBadge ? Math.round(size * 0.68) : size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Mizan AI"
    >
      {/* Top 4-Point Emerald AI Spark */}
      <path
        d="M32 7L34.6 13.4L41 16L34.6 18.6L32 25L29.4 18.6L23 16L29.4 13.4L32 7Z"
        fill="#34D399"
      />
      {/* Twin Balance Fulcrum Dots */}
      <circle cx="12" cy="22" r="3.4" fill="#34D399" />
      <circle cx="52" cy="22" r="3.4" fill="#34D399" />
      {/* Balanced M-Scale Pillars */}
      <path
        d="M12 46V27L24 38.5L32 29.5L40 38.5L52 27V46"
        stroke={strokeColor}
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Base Equilibrium Line */}
      <path
        d="M9 54H55"
        stroke={withBadge || onBlue ? "rgba(255,255,255,0.55)" : "#10B981"}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
    </svg>
  );

  if (!withBadge) return vector;

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-[30%] bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#0F2F9C] shadow-[0_6px_18px_rgba(37,99,235,0.35)] border border-white/25 inline-flex items-center justify-center shrink-0"
    >
      {vector}
    </div>
  );
}

export function MizanLogo({
  variant = "horizontal",
  size = "md",
  isDark = true,
  isAr = true,
  withBadge = true,
}: MizanLogoProps) {
  const markSize = size === "sm" ? 32 : size === "lg" ? 48 : 38;
  const wordSize = size === "sm" ? "text-lg" : size === "lg" ? "text-3xl" : "text-2xl";
  const aiSize = size === "sm" ? "text-[10px]" : size === "lg" ? "text-xs" : "text-[11px]";
  const textColor = isDark ? "text-white" : "text-[#0B1220]";

  if (variant === "mark") {
    return <MizanMark size={markSize} withBadge={withBadge} onBlue={isDark} />;
  }

  if (variant === "stacked") {
    return (
      <div className="flex flex-col items-center gap-2.5 select-none">
        <MizanMark size={markSize} withBadge={withBadge} onBlue={isDark} />
        <div className="flex flex-col items-center leading-none">
          <span className={`font-extrabold tracking-tight ${wordSize} ${textColor}`}>
            {isAr ? "ميزان" : "Mizan"}
          </span>
          <span className={`font-extrabold text-[#10B981] tracking-widest mt-1 ${aiSize}`}>
            AI
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <MizanMark size={markSize} withBadge={withBadge} onBlue={isDark} />
      <div className="inline-flex items-baseline gap-1.5 leading-none">
        <span className={`font-extrabold tracking-tight ${wordSize} ${textColor}`}>
          {isAr ? "ميزان" : "Mizan"}
        </span>
        <span
          className={`font-extrabold px-1.5 py-0.5 rounded-md bg-[#10B981]/15 text-[#10B981] tracking-wider ${aiSize}`}
        >
          AI
        </span>
      </div>
    </div>
  );
}
