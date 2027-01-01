import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope, Caveat } from "next/font/google";
import "./globals.css";
import { FAQS } from "@/components/landing/content";
import { AuthProvider } from "@/lib/auth-context";
import { Navbar } from "@/components/Navbar";
import { GlobalToast } from "@/components/ui/toast";
import { PWAManager } from "@/components/pwa-manager";
import { OfflineOverlay } from "@/components/OfflineOverlay";
import { ServerWarmupIndicator } from "@/components/server-warmup-indicator";

// Self-hosted at build time: no third-party font request and no render-blocking CSS.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
  preload: false,
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://log2def.com";

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Log2Def — SIWES Logbook to Defence Technical Report Generator",
    template: "%s | Log2Def",
  },
  description:
    "Photograph your SIWES logbook, check what was read, and get an editable four-chapter technical report in Word and PDF.",
  keywords: [
    "SIWES report",
    "SIWES logbook to report",
    "industrial training report",
    "technical report generator",
    "LASUSTECH SIWES",
    "ITF technical report",
    "SIWES defence rehearsal",
    "engineering technical report",
  ],
  authors: [{ name: "Log2Def Team" }],
  creator: "Log2Def",
  publisher: "Log2Def",
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.json",
  applicationName: "Log2Def",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Log2Def",
  },
  openGraph: {
    title: "Log2Def — SIWES Logbook to Defence Technical Report Generator",
    description:
      "Photograph your SIWES logbook, check what was read, and get an editable four-chapter technical report in Word and PDF.",
    url: appUrl,
    siteName: "Log2Def",
    locale: "en_NG",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Log2Def Logo — SIWES Technical Report Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Log2Def — SIWES Logbook to Defence Technical Report Generator",
    description:
      "Photograph your SIWES logbook and get an editable four-chapter technical report.",
    images: ["/og-image.png"],
    creator: "@log2def",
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

const jsonLdData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${appUrl}/#app`,
      name: "Log2Def",
      url: appUrl,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, Android, iOS, Windows, macOS, Linux",
      description:
        "Turns SIWES logbook photos into an editable four-chapter technical report, available in Word and PDF.",
      featureList: [
        "Logbook capture by camera, scan, PDF or Word upload",
        "Handwriting extraction with unclear words highlighted for review",
        "Four-chapter report following the LASUSTECH guideline",
        "Section editor with autosave and version history",
        "Word and PDF export",
      ],
    },
    {
      "@type": "Organization",
      "@id": `${appUrl}/#organization`,
      name: "Log2Def",
      url: appUrl,
      logo: {
        "@type": "ImageObject",
        url: `${appUrl}/icons/icon-512.png`,
        width: 512,
        height: 512,
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${appUrl}/#faq`,
      mainEntity: FAQS.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${manrope.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
        />
        {/* Icon font: one small stylesheet; the app falls back to ligature text only if it fails. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0&display=block"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#FAF9F5] text-[#191919] selection:bg-emerald-100 selection:text-emerald-900">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AuthProvider>
          <Suspense fallback={null}>
            <PWAManager />
            <Navbar />
          </Suspense>
          <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col outline-none">{children}</main>
          <GlobalToast />
          <OfflineOverlay />
          <ServerWarmupIndicator />
        </AuthProvider>
      </body>
    </html>
  );
}
