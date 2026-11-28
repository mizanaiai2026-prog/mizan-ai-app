import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  // قيم احتياطية دقيقة في حال تعذر الوصول للمصادر الخارجية
  let usdToEgp = 49.5;
  let eurToEgp = 53.4;
  let gold24Egp = 4450;
  let gold21Egp = 3895;
  let source = "fallback";

  try {
    // 1. جلب أسعار العملات الحية (USD & EUR مقابل EGP)
    const fxRes = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
    });
    if (fxRes.ok) {
      const fxData = await fxRes.json();
      if (fxData?.rates?.EGP) {
        usdToEgp = Number(fxData.rates.EGP.toFixed(2));
        if (fxData?.rates?.EUR) {
          eurToEgp = Number((fxData.rates.EGP / fxData.rates.EUR).toFixed(2));
        }
        source = "live";
      }
    }
  } catch {
    // keep fallback
  }

  try {
    // 2. جلب سعر أونصة الذهب العالمي (XAU) وتحويله لجرام عيار 24 و 21 بالجنيه المصري تلقائياً
    const goldRes = await fetch("https://api.gold-api.com/price/XAU", {
      next: { revalidate: 3600 },
    });
    if (goldRes.ok) {
      const goldData = await goldRes.json();
      const ounceUsd = Number(goldData?.price);
      if (ounceUsd > 1000) {
        const gram24Usd = ounceUsd / 31.1034768;
        gold24Egp = Math.round(gram24Usd * usdToEgp);
        gold21Egp = Math.round(gold24Egp * (21 / 24));
        source = "live";
      }
    }
  } catch {
    // keep fallback
  }

  return NextResponse.json({
    usdRate: usdToEgp,
    eurRate: eurToEgp,
    gold24Rate: gold24Egp,
    gold21Rate: gold21Egp,
    source,
    updatedAt: new Date().toISOString(),
  });
}
