import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Literata } from "next/font/google";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter", display: "swap" });
// Newsreader (Lab 5) has no Cyrillic glyphs; Literata is the closest book serif with full Cyrillic support.
const literata = Literata({ subsets: ["latin", "cyrillic"], variable: "--font-literata", display: "swap", weight: ["500"] });
// Mono is only used for ticket codes and snippets: no preload, so it never competes with the LCP.
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", weight: ["500"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "CampusMeet — афиша мероприятий ФПМИ БГУ", template: "%s — CampusMeet" },
  description: "Митапы, хакатоны, лекции и воркшопы ФПМИ БГУ: регистрация с листом ожидания, QR-билеты и личная программа докладов.",
  applicationName: "CampusMeet",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
  openGraph: { type: "website", locale: "ru_RU", siteName: "CampusMeet" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

// Applies a saved manual theme before first paint (no flash). Falls back to prefers-color-scheme.
const themeScript = `try{var t=localStorage.getItem("cm.theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className={`${inter.variable} ${literata.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Перейти к содержимому
        </a>
        <Providers>
          <Header />
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
