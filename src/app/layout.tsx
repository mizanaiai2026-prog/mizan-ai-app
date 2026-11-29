import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import "./globals.css";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-alexandria",
});

export const metadata: Metadata = {
  title: "ميزان AI | توازن واضح",
  description: "فلوسك أوضح. قراراتك أهدى. مساعدك المالي الذكي.",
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
    <html lang="ar" dir="rtl" className={alexandria.variable}>
      <body className="font-sans antialiased selection:bg-[#10B981] selection:text-[#0D1117]">
        {children}
      </body>
    </html>
  );
}
