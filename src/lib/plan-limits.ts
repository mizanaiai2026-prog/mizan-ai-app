export type PlanType = "free" | "plus";

export interface PlanConfig {
  id: PlanType;
  label: string;
  badge: string;
  aiEnabled: boolean;
  showAds: boolean;
}

export const PLAN_CONFIGS: Record<PlanType, PlanConfig> = {
  free: {
    id: "free",
    label: "النسخة العادية",
    badge: "FREE",
    aiEnabled: false,
    showAds: true,
  },
  plus: {
    id: "plus",
    label: "ميزان بلس (Plus)",
    badge: "PLUS",
    aiEnabled: true,
    showAds: false,
  },
};

export function normalizePlan(plan?: string | null): PlanType {
  if (plan === "plus" || plan === "pro" || plan === "lifetime") return "plus";
  return "free";
}

export function canUseAi(plan?: string | null): {
  allowed: boolean;
  reason?: string;
} {
  const normalized = normalizePlan(plan);
  if (normalized === "plus") {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "ميزات الذكاء الاصطناعي والإدخال السريع متاحة لمشتركي ميزان بلس (Plus) فقط.",
  };
}
