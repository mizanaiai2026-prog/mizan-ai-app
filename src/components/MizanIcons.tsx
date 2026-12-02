"use client";

type IconProps = { className?: string };

export function IconGoldBar({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 17L7.5 8H16.5L19 17H5Z" />
      <path d="M9.5 8L8 17" />
    </svg>
  );
}

export function IconArrowNE({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17L17 7" />
      <path d="M9 7H17V15" />
    </svg>
  );
}

export function IconHome({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10.5L12 4L20 10.5V19C20 19.55 19.55 20 19 20H15V14H9V20H5C4.45 20 4 19.55 4 19V10.5Z" />
    </svg>
  );
}

export function IconLedger({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="5" cy="7" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="5" cy="17" r="1" fill="currentColor" stroke="none" />
      <path d="M9 7H19" />
      <path d="M9 12H19" />
      <path d="M9 17H19" />
    </svg>
  );
}

export function IconAdvisor({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 5H19C19.55 5 20 5.45 20 6V16C20 16.55 19.55 17 19 17H9L5 20V6C5 5.45 5.45 5 5 5Z" />
      <path d="M9 9.5H15" />
      <path d="M9 13H13" />
    </svg>
  );
}

export function IconHub({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  );
}

export function IconScanAI({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8V6C4 4.9 4.9 4 6 4H8" />
      <path d="M16 4H18C19.1 4 20 4.9 20 6V8" />
      <path d="M20 16V18C20 19.1 19.1 20 18 20H16" />
      <path d="M8 20H6C4.9 20 4 19.1 4 18V16" />
      <path d="M8 9H16" />
      <path d="M8 12H16" />
      <path d="M8 15H13" />
    </svg>
  );
}

export function IconBars({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="3" height="8" rx="1" />
      <rect x="10.5" y="6" width="3" height="13" rx="1" />
      <rect x="16" y="14" width="3" height="5" rx="1" />
    </svg>
  );
}

export function IconDollar({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2V22" />
      <path d="M17 5.5C17 4.1 14.8 3 12 3C9.2 3 7 4.1 7 5.5C7 7.5 9.5 8.5 12 9.5C14.5 10.5 17 11.5 17 14C17 16 14.8 17.5 12 17.5C9.2 17.5 7 16 7 14.5" />
    </svg>
  );
}

export function IconEuro({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6.5C16.7 5 14.9 4 12.8 4C8.9 4 6 7.5 6 12C6 16.5 8.9 20 12.8 20C14.9 20 16.7 19 18 17.5" />
      <path d="M4 10H14" />
      <path d="M4 14H13" />
    </svg>
  );
}

export function BankLogoBadge({ name, type }: { name: string; type?: string }) {
  const n = (name || "").toLowerCase();
  let bg = "bg-[#10B981]/15 text-[#10B981]";
  let code = "💰";

  if (n.includes("الأهلي") || n.includes("الاهلي") || n.includes("nbe")) {
    bg = "bg-[#006B3F] text-[#F5C542]";
    code = "NBE";
  } else if (n.includes("مصر") || n.includes("misr") || n.includes("bm")) {
    bg = "bg-[#8B1D3D] text-[#F5C542]";
    code = "BM";
  } else if (n.includes("cib") || n.includes("التجاري")) {
    bg = "bg-[#004B87] text-white";
    code = "CIB";
  } else if (n.includes("qnb") || n.includes("قطر")) {
    bg = "bg-[#5C1A52] text-white";
    code = "QNB";
  } else if (n.includes("القاهرة") || n.includes("bdc")) {
    bg = "bg-[#D97706] text-white";
    code = "BDC";
  } else if (n.includes("الإسكندرية") || n.includes("alex")) {
    bg = "bg-[#EA580C] text-white";
    code = "ALEX";
  } else if (n.includes("فودافون") || n.includes("vodafone")) {
    bg = "bg-[#E60000] text-white";
    code = "VF";
  } else if (n.includes("إنستاباي") || n.includes("انستاباي") || n.includes("instapay")) {
    bg = "bg-[#4F46E5] text-[#2DD4BF]";
    code = "IP";
  } else if (n.includes("تيلدا") || n.includes("telda")) {
    bg = "bg-black text-white border border-white/20";
    code = "T";
  } else if (n.includes("أورنج") || n.includes("orange")) {
    bg = "bg-[#FF6600] text-white";
    code = "OR";
  } else if (n.includes("اتصالات") || n.includes("etisalat") || n.includes("e&")) {
    bg = "bg-[#16A34A] text-white";
    code = "e&";
  } else if (type === "cash" || n.includes("كاش") || n.includes("نقدي") || n.includes("cash")) {
    bg = "bg-[#10B981]/15 text-[#10B981]";
    code = "EGP";
  } else {
    bg = "bg-[#2563EB]/15 text-[#2563EB]";
    code = (name || "BK").trim().slice(0, 2).toUpperCase();
  }

  return (
    <div className={`w-10 h-10 rounded-xl font-bold text-[10px] tracking-tight flex items-center justify-center shrink-0 ${bg}`}>
      {code}
    </div>
  );
}
