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
