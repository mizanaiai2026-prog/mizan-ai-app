import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  BannerAdSize,
  BannerAdPosition,
  type BannerAdOptions,
  type AdOptions,
} from "@capacitor-community/admob";
import { normalizePlan } from "./plan-limits";

// أكواد التجربة الرسمية من جوجل (استبدلها بأكوادك الحقيقية قبل النشر على جوجل بلاي)
const TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";

let initialized = false;
let actionCounter = 0;

export async function initAdsForUser(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null,
  adsEnabledGlobal = true
) {
  if (!Capacitor.isNativePlatform()) return;

  const userPlan = normalizePlan(plan, expiresAt, billingCycle);

  if (!adsEnabledGlobal || userPlan === "plus") {
    await hideBannerAd();
    return;
  }

  try {
    if (!initialized) {
      await AdMob.initialize({ initializeForTesting: true });
      initialized = true;
    }
    await showBannerAd();
  } catch (err) {
    console.warn("AdMob init skipped:", err);
  }
}

export async function showBannerAd() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const options: BannerAdOptions = {
      adId: TEST_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 68,
      isTesting: true,
    };
    await AdMob.showBanner(options);
  } catch (err) {
    console.warn("Banner error:", err);
  }
}

export async function hideBannerAd() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await AdMob.hideBanner();
  } catch {
    // Ignore when no banner is visible
  }
}

export async function maybeShowInterstitialAd(
  plan?: string | null,
  expiresAt?: string | null,
  billingCycle?: string | null,
  adsEnabledGlobal = true
) {
  if (!Capacitor.isNativePlatform()) return;
  if (!adsEnabledGlobal || normalizePlan(plan, expiresAt, billingCycle) === "plus") return;

  actionCounter += 1;
  if (actionCounter % 4 !== 0) return;

  try {
    const options: AdOptions = {
      adId: TEST_INTERSTITIAL_ID,
      isTesting: true,
    };
    await AdMob.prepareInterstitial(options);
    await AdMob.showInterstitial();
  } catch (err) {
    console.warn("Interstitial error:", err);
  }
}
