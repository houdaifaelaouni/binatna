import { afterEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "@/lib/seo/site-url";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl", () => {
  it.each(["", "http://localhost:3000", "https://binatna-tau.vercel.app"])(
    "uses the public domain in production when the variable is %j",
    (value) => {
      vi.stubEnv("VERCEL_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", value);
      expect(siteUrl()).toBe("https://www.binatnaa.com");
    },
  );

  it("keeps a real domain, without the trailing slash", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.binatnaa.com/");
    expect(siteUrl()).toBe("https://www.binatnaa.com");
  });

  it("stays on localhost in development", () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});
