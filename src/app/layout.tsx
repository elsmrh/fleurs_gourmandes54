import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
});

const SITE_URL = "https://fleurs-gourmandes54.fr";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Fleurs Gourmandes 54 — Bouquets de Cupcakes Floraux à Nancy",
    template: "%s | Fleurs Gourmandes 54",
  },
  description:
    "Bouquets de cupcakes floraux faits main à Nancy (54). Pâtisserie florale 100 % personnalisable pour mariages, anniversaires et cadeaux.",
  keywords: [
    "bouquet de cupcakes",
    "cupcakes floraux Nancy",
    "pâtisserie florale Nancy",
    "gâteau fleurs Meurthe-et-Moselle",
    "cupcakes sur-mesure 54",
    "Fleurs Gourmandes 54",
  ],
  authors: [{ name: "Fleurs Gourmandes 54" }],
  creator: "Fleurs Gourmandes 54",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: SITE_URL,
    siteName: "Fleurs Gourmandes 54",
    title: "Fleurs Gourmandes 54 — Bouquets de Cupcakes Floraux à Nancy (54)",
    description:
      "Des bouquets de cupcakes pochés à la main pétale après pétale à Nancy. L'illusion parfaite des fleurs, la gourmandise en plus.",
    images: [
      {
        url: "/images/hero-desktop.jpg",
        width: 1024,
        height: 576,
        alt: "Bouquet de cupcakes floraux artisanaux Fleurs Gourmandes 54",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fleurs Gourmandes 54 — Bouquets de Cupcakes Floraux à Nancy (54)",
    description:
      "Bouquets de cupcakes floraux faits main à Nancy. Créations 100 % personnalisables.",
    images: ["/images/hero-desktop.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
