import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080B14",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://searchpulse-ai.vercel.app"),
  title: {
    default: "SearchPulse AI — Autonomous Search Growth Intelligence Platform",
    template: "%s | SearchPulse AI",
  },
  description:
    "Discover. Analyze. Optimize. Dominate. Autonomous multi-agent SEO, AEO, GEO, DOM bug detection, and competitor intelligence platform.",
  alternates: {
    canonical: "https://searchpulse-ai.vercel.app",
  },
  openGraph: {
    title: "SearchPulse AI — Autonomous Search Growth Intelligence Platform",
    description:
      "Audit technical SEO, DOM bugs, Answer Engine schemas, and Generative Engine readiness (/llms.txt) in one autonomous workflow.",
    url: "https://searchpulse-ai.vercel.app",
    siteName: "SearchPulse AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SearchPulse AI — Autonomous Search Growth Intelligence",
    description:
      "Multi-agent SEO, AEO, GEO & website bug intelligence with live competitor radar.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "SearchPulse AI",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://searchpulse-ai.vercel.app",
        description:
          "Autonomous multi-agent SEO, AEO, GEO, website bug scanner, and competitor intelligence SaaS platform.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "What is SearchPulse AI?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "SearchPulse AI is an autonomous multi-agent platform that audits websites across SEO, AEO, GEO, DOM/layout bugs, and live competitor benchmarks.",
            },
          },
        ],
      },
    ],
  };

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}