import type { Locale } from "@/lib/i18n/config";
import ar from "./legal/ar.json";
import fr from "./legal/fr.json";
import en from "./legal/en.json";

type LegalPack = { titles: Record<string, string>; texts: Record<string, string> };

const PACKS: Partial<Record<Locale, LegalPack>> = { ar, arb: ar, fr, en };

type Node = { type?: string; text?: string; content?: Node[] };

/** Swaps each Spanish text node of the default legal pages for its translation. */
function translateNode(node: Node, texts: Record<string, string>): Node {
  if (node.type === "text" && typeof node.text === "string") {
    const translated = texts[node.text];
    return translated === undefined ? node : { ...node, text: translated };
  }
  if (Array.isArray(node.content)) {
    return { ...node, content: node.content.map((child) => translateNode(child, texts)) };
  }
  return node;
}

/**
 * Default legal pages (privacy, cookies, terms, refunds, legal notice) live in
 * code in Spanish; these packs give the same documents in Arabic, French and
 * English. Values like [tripola dato="nif"] have no translation and stay as is.
 */
export function localizeLegalDefault(
  slug: string,
  locale: Locale,
  fallback: { title: string; content: unknown },
): { title: string; content: unknown } {
  const pack = PACKS[locale];
  if (!pack) return fallback;
  return {
    title: pack.titles[slug] ?? fallback.title,
    content: translateNode(fallback.content as Node, pack.texts),
  };
}
