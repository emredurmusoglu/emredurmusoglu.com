import type { Metadata, Viewport } from "next";

/**
 * Evde: spora gidilemeyen günlerin antrenmanı. Ana ekrana ayrı bir uygulama
 * olarak ekleniyor. Kickboks gibi bilerek şifresiz ama arama motorlarına
 * kapalı; yapılan antrenmanlar kickboks takvimine de düşüyor.
 */
export const metadata: Metadata = {
  title: "Evde",
  description: "Spora gidemediğin günler için ev antrenmanı.",
  manifest: "/evde.webmanifest",
  icons: {
    icon: [{ url: "/icons/evde-favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/evde-apple-touch-icon.png", sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: "Evde",
    // Üstte hep koyu bir zemin var: saat ve pil beyaz yazılsın
    statusBarStyle: "black-translucent",
  },
  other: {
    // iOS 16.4 öncesi Safari yalnızca bu eski adı tanıyor.
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#14463a",
  colorScheme: "light",
  viewportFit: "cover",
  maximumScale: 1,
};

export default function EvdeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="evde-app select-none antialiased [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]">
      {children}
    </div>
  );
}
