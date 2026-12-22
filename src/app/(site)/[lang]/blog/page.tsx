import type { Metadata } from "next";
import Image from "next/image";
import { PhotoCredit } from "@/components/ui/photo-credit";
import Link from "@/components/i18n/link";
import { PageHero } from "@/components/layout/page-hero";
import { getPublishedPosts } from "@/lib/content/queries";
import { createT } from "@/lib/i18n/translate";
import { pageMeta } from "@/lib/i18n/seo";
import { isLocale, localizePath } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import { INTL } from "@/lib/tours/format";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = createT(lang);
  return pageMeta(lang, "/blog", {
    title: t("Blog: ideas y guías para excursiones desde Barcelona"),
    description: t(
      "Guías de destinos, consejos y qué llevar en tus excursiones de un día desde Barcelona.",
    ),
  });
}

export default async function BlogIndex({ params }: PageProps<"/[lang]/blog">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = createT(lang);
  const dateFmt = new Intl.DateTimeFormat(INTL[lang], {
    dateStyle: "long",
    timeZone: "Europe/Madrid",
  });
  const posts = await getPublishedPosts(lang);
  return (
    <>
      <PageHero
        eyebrow={t("Blog")}
        title={t("Ideas y guías para tus excursiones")}
        intro={t("Guías de destinos y consejos para tus excursiones.")}
      />
      <div className="container-site py-10 md:py-14">
        {posts.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-bg-secondary px-6 py-12 text-center text-fg-tertiary">
            {t("Pronto publicaremos nuevas guías.")}
          </p>
        ) : (
          <ul className="mt-8 grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <article className="group relative flex flex-col gap-3">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-bg-secondary">
                    {p.cover && (
                      <Image
                        src={p.cover.url}
                        alt=""
                        fill
                        sizes="(min-width: 1128px) 400px, (min-width: 744px) 50vw, 100vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    )}
                    <PhotoCredit credit={p.cover?.credit} link={false} />
                  </div>
                  <div>
                    <p className="text-caption text-fg-tertiary">
                      {p.publishedAt && (
                        <time dateTime={p.publishedAt}>
                          {dateFmt.format(new Date(p.publishedAt))}
                        </time>
                      )}
                      {p.readingMinutes
                        ? ` · ${t("{n} min de lectura", { n: p.readingMinutes })}`
                        : ""}
                    </p>
                    <h2 className="mt-1 line-clamp-2 text-base font-semibold">
                      <Link
                        href={`/blog/${p.slug}`}
                        className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none group-hover:underline group-focus-within:underline"
                      >
                        {p.title}
                      </Link>
                    </h2>
                    {p.excerpt && (
                      <p className="mt-1 line-clamp-2 text-sm text-fg-tertiary">{p.excerpt}</p>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
