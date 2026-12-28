import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { E2E } from "./constants";

test.describe("languages", () => {
  for (const [lang, htmlLang, trips] of [
    ["ar", "ar-MA", "الرحلات"],
    ["arb", "ar", "الرحلات"],
    ["fr", "fr", "Voyages"],
  ] as const) {
    test(`/${lang} renders in ${lang} with hreflang and no a11y violations`, async ({ page }) => {
      await page.goto(`/${lang}`);
      await expect(page.locator("html")).toHaveAttribute("lang", htmlLang);
      await expect(page.getByRole("link", { name: trips, exact: true }).first()).toBeVisible();
      const alternates = await page.locator('link[rel="alternate"][hreflang]').count();
      expect(alternates).toBeGreaterThanOrEqual(4);
      await page.goto(`/${lang}/ofertas-de-viajes`);
      await expect(page.getByRole("button", { name: /./ }).first()).toBeVisible();
      // Let the 0.4s route-enter fade on <main> finish, or axe reads half-faded text.
      await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
      await expect(page.locator("main")).toHaveCSS("opacity", "1");
      await page.waitForTimeout(500);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test("tour page keeps the language through links", async ({ page }) => {
    await page.goto(`/fr/excursiones/${E2E.tourSlug}`);
    await expect(page.getByRole("heading", { name: "Programme du voyage" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Réserver une place", exact: true }),
    ).toBeVisible();
    // With two or more open dates nothing is pre-selected: pick one first.
    await page.locator("label:has(input[name=salida]:not([disabled]))").last().click();
    await page.getByRole("button", { name: "Réserver une place", exact: true }).click();
    await page.waitForURL(/\/fr\/reservar\?/);
    await expect(page.getByRole("heading", { name: "Finaliser la commande" })).toBeVisible();
  });

  test("database text follows the language, with Spanish as fallback", async ({ page }) => {
    await page.goto(`/ar/excursiones/${E2E.tourSlug}`);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(E2E.tourTitleAr);
    // No French translation exists: the Spanish title is shown, not an empty one.
    await page.goto(`/fr/excursiones/${E2E.tourSlug}`);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(E2E.tourTitleAr);
    await expect(page.getByRole("heading", { level: 1 })).not.toBeEmpty();
  });

  test("/es/ redirects to the unprefixed Spanish URL", async ({ request }) => {
    const res = await request.get("/es/blog", { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers().location).toMatch(/\/blog$/);
  });
});
