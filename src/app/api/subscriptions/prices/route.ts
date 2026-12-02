import { NextRequest, NextResponse } from "next/server";

type RegionalCatalog = {
  currency: string;
  items: { name: string; nameAr: string; amount: number; cycle: "monthly" | "yearly" }[];
};

const REGIONAL_PRICES: Record<string, RegionalCatalog> = {
  EGP: {
    currency: "EGP",
    items: [
      { name: "Adobe Creative Cloud", nameAr: "Adobe CC", amount: 1450, cycle: "monthly" },
      { name: "ChatGPT Plus", nameAr: "ChatGPT Plus", amount: 1000, cycle: "monthly" },
      { name: "Netflix", nameAr: "Netflix", amount: 165, cycle: "monthly" },
      { name: "Google One (2TB)", nameAr: "Google One", amount: 150, cycle: "monthly" },
      { name: "YouTube Premium", nameAr: "YouTube Premium", amount: 75, cycle: "monthly" },
      { name: "Spotify", nameAr: "Spotify", amount: 70, cycle: "monthly" },
      { name: "Shahid VIP", nameAr: "شاهد VIP", amount: 90, cycle: "monthly" },
      { name: "Home Internet", nameAr: "إنترنت منزلي", amount: 350, cycle: "monthly" },
      { name: "Gym", nameAr: "جيم", amount: 600, cycle: "monthly" },
    ],
  },
  SAR: {
    currency: "SAR",
    items: [
      { name: "Adobe Creative Cloud", nameAr: "Adobe CC", amount: 225, cycle: "monthly" },
      { name: "ChatGPT Plus", nameAr: "ChatGPT Plus", amount: 75, cycle: "monthly" },
      { name: "Netflix", nameAr: "Netflix", amount: 49, cycle: "monthly" },
      { name: "Google One (2TB)", nameAr: "Google One", amount: 35, cycle: "monthly" },
      { name: "YouTube Premium", nameAr: "YouTube Premium", amount: 27, cycle: "monthly" },
      { name: "Spotify", nameAr: "Spotify", amount: 22, cycle: "monthly" },
      { name: "Shahid VIP", nameAr: "شاهد VIP", amount: 40, cycle: "monthly" },
      { name: "Home Internet", nameAr: "إنترنت منزلي", amount: 280, cycle: "monthly" },
      { name: "Gym", nameAr: "جيم", amount: 300, cycle: "monthly" },
    ],
  },
  AED: {
    currency: "AED",
    items: [
      { name: "Adobe Creative Cloud", nameAr: "Adobe CC", amount: 220, cycle: "monthly" },
      { name: "ChatGPT Plus", nameAr: "ChatGPT Plus", amount: 74, cycle: "monthly" },
      { name: "Netflix", nameAr: "Netflix", amount: 49, cycle: "monthly" },
      { name: "Google One (2TB)", nameAr: "Google One", amount: 37, cycle: "monthly" },
      { name: "YouTube Premium", nameAr: "YouTube Premium", amount: 27, cycle: "monthly" },
      { name: "Spotify", nameAr: "Spotify", amount: 22, cycle: "monthly" },
      { name: "Shahid VIP", nameAr: "شاهد VIP", amount: 40, cycle: "monthly" },
      { name: "Home Internet", nameAr: "إنترنت منزلي", amount: 320, cycle: "monthly" },
      { name: "Gym", nameAr: "جيم", amount: 280, cycle: "monthly" },
    ],
  },
  USD: {
    currency: "USD",
    items: [
      { name: "Adobe Creative Cloud", nameAr: "Adobe CC", amount: 60, cycle: "monthly" },
      { name: "ChatGPT Plus", nameAr: "ChatGPT Plus", amount: 20, cycle: "monthly" },
      { name: "Netflix", nameAr: "Netflix", amount: 15, cycle: "monthly" },
      { name: "Google One (2TB)", nameAr: "Google One", amount: 10, cycle: "monthly" },
      { name: "YouTube Premium", nameAr: "YouTube Premium", amount: 14, cycle: "monthly" },
      { name: "Spotify", nameAr: "Spotify", amount: 12, cycle: "monthly" },
      { name: "Home Internet", nameAr: "إنترنت منزلي", amount: 50, cycle: "monthly" },
      { name: "Gym", nameAr: "جيم", amount: 40, cycle: "monthly" },
    ],
  },
};

function mapCountryToRegion(country: string, currency: string): string {
  const c = (country || "").toLowerCase();
  if (c.includes("مصر") || c.includes("egypt")) return "EGP";
  if (c.includes("السعود") || c.includes("saudi")) return "SAR";
  if (c.includes("الإمارات") || c.includes("الامارات") || c.includes("uae")) return "AED";
  if (REGIONAL_PRICES[currency]) return currency;
  return "USD";
}

export async function GET(req: NextRequest) {
  const country = req.nextUrl.searchParams.get("country") || "";
  const currency = req.nextUrl.searchParams.get("currency") || "EGP";
  const regionKey = mapCountryToRegion(country, currency);
  const catalog = REGIONAL_PRICES[regionKey] || REGIONAL_PRICES.USD;

  return NextResponse.json({
    region: regionKey,
    currency: catalog.currency,
    updatedAt: new Date().toISOString(),
    items: catalog.items,
  });
}
