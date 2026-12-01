import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#040711",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://searchpulse-ai.vercel.app"),
  title: {
    default: "SearchPulse AI — Autonomous SEO, AEO & GEO Audit Intelligence Platform",
    template: "%s | SearchPulse AI",
  },
  description:
    "Run autonomous 5-agent SEO, Answer Engine (AEO), Generative Engine (GEO), website bug detection, and live competitor radar audits with production JSON-LD & /llms.txt generation.",
  keywords: [
    "AI SEO audit tool",
    "AEO Answer Engine Optimization",
    "GEO Generative Engine Optimization",
    "llms.txt generator",
    "website bug scanner",
    "competitor SEO radar",
    "SearchPulse AI",
  ],
  alternates: {
    canonical: "https://searchpulse-ai.vercel.app",
  },
  openGraph: {
    title: "SearchPulse AI — Enterprise SEO, AEO & GEO Intelligence",
    description:
      "Autonomous 5-agent web crawler, website bug detector, 6-axis competitor radar, and AI citation simulator.",
    url: "https://searchpulse-ai.vercel.app",
    siteName: "SearchPulse AI",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SearchPulse AI — Autonomous SEO, AEO & GEO Platform",
    description:
      "Audit websites for Google, ChatGPT Search, Perplexity & AI Overviews in seconds.",
  },
  robots: {
    index: true,
    follow: true,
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
              text: "SearchPulse AI is an autonomous 5-agent platform that audits websites across SEO, Answer Engine Optimization (AEO), Generative Engine Optimization (GEO), DOM/layout bugs, and live competitor benchmarks.",
            },
          },
          {
            "@type": "Question",
            name: "How does SearchPulse AI optimize websites for ChatGPT and Perplexity?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "SearchPulse AI inspects /llms.txt manifests, Schema.org JSON-LD entities, question-based headings, and AI crawler permissions, then generates copy-ready files to boost AI search citations.",
            },
          },
        ],
      },
    ],
  };

  return (
    <html lang="en" className="dark">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-[#040711] text-slate-100 antialiased">{children}</body>
    </html>
  );
}