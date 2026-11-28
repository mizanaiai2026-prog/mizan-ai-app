export type PlanType = "free" | "plus";
export type BillingCycle = "free" | "monthly" | "yearly" | "lifetime";
export type AccountStatus = "active" | "suspended" | "banned";

export interface PlanConfig {
  id: PlanType;
  labelAr: string;
  labelEn: string;
  badge: string;
  aiEnabled: boolean;
  showAds: boolean;
}

export const PLAN_CONFIGS: Record<PlanType, PlanConfig> = {
  free: {
    id: "free",
    labelAr: "النسخة العادية (Free)",
    labelEn: "Free Edition",
    badge: "FREE",
    aiEnabled: false,
    showAds: true,
  },
  plus: {
    id: "plus",
    labelAr: "ميزان بلس (Plus)",
    labelEn: "Mizan Plus",
    badge: "PLUS",
    aiEnabled: true,
    showAds: false,
  },
};

export function isPlanExpired(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null
): boolean {
  if (plan !== "plus" && plan !== "pro" && plan !== "lifetime") return false;
  if (billingCycle === "lifetime" || !expiresAt) return false;
  return new Date(expiresAt).getTime() <= Date.now();
}

export function normalizePlan(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null
): PlanType {
  if (plan === "plus" || plan === "pro" || plan === "lifetime") {
    if (isPlanExpired(plan, expiresAt, billingCycle)) {
      return "free";
    }
    return "plus";
  }
  return "free";
}

export function canUseAi(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null
): { allowed: boolean; reason?: string } {
  const normalized = normalizePlan(plan, expiresAt, billingCycle);
  if (normalized === "plus") {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: "ميزات الذكاء الاصطناعي والإدخال السريع متاحة لمشتركي ميزان بلس (Plus) فقط.",
  };
}

export function isAccountBlocked(
  status?: string | null,
  suspendedUntil?: string | null
): { blocked: boolean; effectiveStatus: AccountStatus } {
  if (status === "banned") {
    return { blocked: true, effectiveStatus: "banned" };
  }
  if (status === "suspended") {
    if (!suspendedUntil || new Date(suspendedUntil).getTime() > Date.now()) {
      return { blocked: true, effectiveStatus: "suspended" };
    }
    return { blocked: false, effectiveStatus: "active" };
  }
  return { blocked: false, effectiveStatus: "active" };
}
