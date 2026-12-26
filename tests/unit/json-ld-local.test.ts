import { describe, expect, it } from "vitest";
import { organizationJsonLd } from "@/lib/seo/json-ld";
import type { SiteSettings } from "@/lib/settings";

const settings = {
  socials: { instagram: "https://www.instagram.com/binatna_bcn" },
  phoneDisplay: "+34 664 219 269",
  whatsappHref: "https://wa.me/34664219269",
  email: null,
} as unknown as SiteSettings;

describe("organizationJsonLd (local signals)", () => {
  const org = organizationJsonLd(settings) as {
    address: Record<string, string>;
    areaServed: { name: string }[];
    contactPoint: { url: string };
  };

  it("gives a city-level address only, never a street", () => {
    expect(org.address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Barcelona",
      addressRegion: "Cataluña",
      addressCountry: "ES",
    });
    expect(org.address.streetAddress).toBeUndefined();
  });

  it("names both departure towns in areaServed", () => {
    const names = org.areaServed.map((a) => a.name);
    expect(names).toEqual(["Barcelona", "Mataró", "España"]);
  });

  it("uses the WhatsApp link as contact point", () => {
    expect(org.contactPoint.url).toBe("https://wa.me/34664219269");
    expect(JSON.stringify(org)).not.toContain("tel:");
  });
});
