import { Capacitor } from "@capacitor/core";
import { AdMob, type AdOptions } from "@capacitor-community/admob";
import { normalizePlan } from "./plan-limits";

// أكواد التجربة الرسمية من جوجل (استبدلها بأكوادك الحقيقية قبل النشر على Google Play)
const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";
const FIVE_MINUTES_MS = 5 * 60 * 1000;

let initialized = false;
let adInterval: ReturnType<typeof setInterval> | null = null;
let lastAdTimestamp = 0;

export async function initAdsForUser(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null,
  adsEnabledGlobal = true
) {
  // إيقاف أي مؤقت قديم أولاً
  stopFiveMinuteAdTimer();

  const userPlan = normalizePlan(plan, expiresAt, billingCycle);
  if (!adsEnabledGlobal || userPlan === "plus") {
    return;
  }

  if (Capacitor.isNativePlatform()) {
    try {
      if (!initialized) {
        await AdMob.initialize({ initializeForTesting: true });
        initialized = true;
      }
      // إخفاء أي بانر سفلي حتى لا يغطي أزرار التطبيق إطلاقاً
      await AdMob.hideBanner().catch(() => {});
    } catch (err) {
      console.warn("AdMob init skipped:", err);
    }
  }

  // إعلان إجباري (Interstitial) كل 5 دقائق بالضبط لمستخدمي Free بدون تغطية أي أيقونات
  lastAdTimestamp = Date.now();
  adInterval = setInterval(async () => {
    await triggerMandatoryInterstitial();
  }, FIVE_MINUTES_MS);
}

export function stopFiveMinuteAdTimer() {
  if (adInterval) {
    clearInterval(adInterval);
    adInterval = null;
  }
}

export async function triggerMandatoryInterstitial() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const options: AdOptions = {
      adId: TEST_INTERSTITIAL_ID,
      isTesting: true,
    };
    await AdMob.prepareInterstitial(options);
    await AdMob.showInterstitial();
    lastAdTimestamp = Date.now();
  } catch (err) {
    console.warn("Interstitial skipped:", err);
  }
}

// يتم استدعاؤها عند بعض العمليات، لكنها تلتزم بقاعدة الـ 5 دقائق حتى لا تزعج المستخدم
export async function maybeShowInterstitialAd(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null,
  adsEnabledGlobal = true
) {
  if (!Capacitor.isNativePlatform()) return;
  if (!adsEnabledGlobal || normalizePlan(plan, expiresAt, billingCycle) === "plus") return;
  if (Date.now() - lastAdTimestamp < FIVE_MINUTES_MS) return;
  await triggerMandatoryInterstitial();
}
