import type { Metadata, Viewport } from "next";
import { Cairo, IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";

const cairoDisplay = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["700", "800", "900"],
  variable: "--font-display-ar",
});

const ibmBody = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body-ar",
});

const jakartaDisplay = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display-en",
});

const interBody = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body-en",
});

export const metadata: Metadata = {
  title: "ميزان | Mizan AI",
  description: "تطبيق الإدارة المالية الشخصية الذكي",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ميزان AI",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0D1117",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairoDisplay.variable} ${ibmBody.variable} ${jakartaDisplay.variable} ${interBody.variable}`}
    >
      <body className="antialiased selection:bg-emerald-500 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
