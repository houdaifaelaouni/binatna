import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LocaleProvider } from "@/components/i18n/provider";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { SiteBanner } from "@/components/layout/site-banner";
import { WhatsAppFloat } from "@/components/layout/whatsapp-float";
import { SiteMotion } from "@/components/motion/site-motion";
import { TrackingLoader } from "@/components/tracking/tracking-loader";
import { isLocale, locales } from "@/lib/i18n/config";
import { getSiteSettings, indexingEnabled } from "@/lib/settings";
import { baseMetadata, RootDocument, rootViewport } from "../../root-shared";

export const viewport = rootViewport;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const { verification } = await getSiteSettings();
  return {
    ...baseMetadata(lang),
    // iPhone Safari underlines words it takes for addresses or dates ("en
    // ruta", "Llegada") and turns them into map links; only our own links
    // should open a map (owner 2026-12-23).
    formatDetection: { telephone: false, date: false, address: false, email: false },
    // Pre-launch and previews stay out of search until indexing is switched on.
    robots: (await indexingEnabled()) ? undefined : { index: false, follow: false },
    verification: {
      google: verification.google ?? undefined,
      other: verification.bing ? { "msvalidate.01": verification.bing } : undefined,
    },
  };
}

/** Public site chrome. The admin has its own layout under /admin. */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <RootDocument locale={lang}>
      <LocaleProvider locale={lang}>
        <Suspense fallback={null}>
          <SiteMotion />
        </Suspense>
        <SiteBanner />
        <Header locale={lang} />
        <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
        <Footer locale={lang} />
        <WhatsAppFloat locale={lang} />
        <Suspense fallback={null}>
          <TrackingLoader />
        </Suspense>
      </LocaleProvider>
    </RootDocument>
  );
}
