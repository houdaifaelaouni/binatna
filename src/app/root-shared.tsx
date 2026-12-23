import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Inter, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { SkipLink } from "@/components/layout/skip-link";
import { dirOf, htmlLang, ogLocales, type Locale } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/translate";
import { siteUrl } from "@/lib/seo/site-url";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-arabic",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono-face",
});

export function baseMetadata(locale: Locale): Metadata {
  const t = createT(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: t("Binatna - Viaja tranquilo, vive intensamente"),
      template: "%s | Binatna",
    },
    description: t(
      "Excursiones de un día desde Barcelona para la comunidad árabe en España: Andorra, el Pirineo, Francia y más. Viaja tranquilo, vive intensamente.",
    ),
    // Admin and driver app are never indexed; the public layout overrides this.
    robots: { index: false, follow: false },
    openGraph: { siteName: "Binatna", locale: ogLocales[locale], type: "website" },
  };
}

export const rootViewport: Viewport = {
  themeColor: "#F8FAFC",
};

/** The <html> document shared by the public site and the admin (two root layouts). */
export function RootDocument({
  locale,
  children,
  head,
}: {
  locale: Locale;
  children: ReactNode;
  /** Extra tags run before the page paints (the admin's language switch). */
  head?: ReactNode;
}) {
  return (
    <html
      lang={htmlLang[locale]}
      dir={dirOf(locale)}
      className={`${inter.variable} ${arabic.variable} ${mono.variable} h-full antialiased`}
      // The admin language script may set lang/data attributes before hydration.
      suppressHydrationWarning={!!head}
    >
      {head ? <head>{head}</head> : null}
      <body className="flex min-h-full flex-col">
        <SkipLink locale={locale} />
        {children}
      </body>
    </html>
  );
}
