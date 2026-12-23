import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl } from "@/lib/seo/json-ld";

afterEach(() => vi.unstubAllEnvs());

describe("absoluteUrl (JSON-LD images)", () => {
  it("prefixes local photo paths with the site origin", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(absoluteUrl("/photos/pas-de-la-casa/01.webp")).toBe(
      "https://www.binatnaa.com/photos/pas-de-la-casa/01.webp",
    );
    expect(absoluteUrl("photos/x.webp")).toBe("https://www.binatnaa.com/photos/x.webp");
  });

  it("keeps absolute URLs as they are", () => {
    const u = "https://npuznsfkdnlyykbyynbu.supabase.co/storage/v1/object/public/media/a.webp";
    expect(absoluteUrl(u)).toBe(u);
  });
});
