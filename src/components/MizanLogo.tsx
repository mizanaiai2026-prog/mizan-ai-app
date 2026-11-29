"use client";

interface MizanLogoProps {
  variant?: "mark" | "horizontal" | "stacked";
  size?: "sm" | "md" | "lg";
  isDark?: boolean;
  isAr?: boolean;
}

export function MizanMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.82)}
      viewBox="0 0 64 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Mizan AI"
    >
      {/* Left symmetric geometric block */}
      <path d="M2 2H16L29 24V40L15 24V50H2V2Z" fill="#10B981" />
      {/* Right symmetric geometric block */}
      <path d="M62 2H48L35 24V40L49 24V50H62V2Z" fill="#10B981" />
    </svg>
  );
}

export function MizanLogo({
  variant = "horizontal",
  size = "md",
  isDark = true,
  isAr = true,
}: MizanLogoProps) {
  const markSize = size === "sm" ? 24 : size === "lg" ? 44 : 32;
  const wordSize = size === "sm" ? "text-lg" : size === "lg" ? "text-3xl" : "text-2xl";
  const aiSize = size === "sm" ? "text-[11px]" : size === "lg" ? "text-sm" : "text-xs";
  const textColor = isDark ? "text-white" : "text-[#0D1117]";

  if (variant === "mark") {
    return <MizanMark size={markSize} />;
  }

  if (variant === "stacked") {
    return (
      <div className="flex flex-col items-center gap-2.5 select-none">
        <MizanMark size={markSize} />
        <div className="flex flex-col items-center leading-none">
          <span className={`font-semibold tracking-tight ${wordSize} ${textColor}`}>
            {isAr ? "ميزان" : "Mizan"}
          </span>
          <span className={`font-bold text-[#10B981] tracking-widest mt-1 ${aiSize}`}>
            AI
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <MizanMark size={markSize} />
      <div className="inline-flex items-baseline gap-1.5 leading-none">
        <span className={`font-semibold tracking-tight ${wordSize} ${textColor}`}>
          {isAr ? "ميزان" : "Mizan"}
        </span>
        <span className={`font-bold text-[#10B981] tracking-wider ${aiSize}`}>
          AI
        </span>
      </div>
    </div>
  );
}
