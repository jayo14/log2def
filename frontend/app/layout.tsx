import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { PAGES, SITE_GRAPH, SITE_URL } from "@/lib/site";
import { IconFont } from "@/components/site/IconFont";
import { JsonLd } from "@/components/site/JsonLd";
import { AuthProvider } from "@/lib/auth-context";
import { Navbar } from "@/components/Navbar";
import { GlobalToast } from "@/components/ui/toast";
import { PWAManager } from "@/components/pwa-manager";
import { OfflineOverlay } from "@/components/OfflineOverlay";
import { ServerWarmupIndicator } from "@/components/server-warmup-indicator";

// Self-hosted at build time: no third-party font request and no render-blocking CSS.
// Fraunces is used only inside the app, so public pages should not preload it.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
  preload: false,
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

// Defaults only. Canonical and social tags are set per page, so private pages never inherit the homepage's.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Log2Def",
    template: "%s | Log2Def",
  },
  description: PAGES.home.description,
  authors: [{ name: "Log2Def" }],
  creator: "Log2Def",
  publisher: "Log2Def",
  manifest: "/manifest.json",
  applicationName: "Log2Def",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Log2Def",
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en-NG"
      className={`${fraunces.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF9F5] text-[#191919] selection:bg-emerald-100 selection:text-emerald-900">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <JsonLd graph={SITE_GRAPH} />
        <AuthProvider>
          <Suspense fallback={null}>
            <PWAManager />
            <Navbar />
          </Suspense>
          <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col outline-none">{children}</main>
          <GlobalToast />
          <OfflineOverlay />
          <ServerWarmupIndicator />
          <IconFont />
        </AuthProvider>
      </body>
    </html>
  );
}
