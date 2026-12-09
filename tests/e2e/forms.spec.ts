import { expect, test } from "@playwright/test";

test("old group-quote page redirects to the catalogue", async ({ page }) => {
  await page.goto("/crea-tu-tour");
  await expect(page).toHaveURL(/\/ofertas-de-viajes$/);
});

test("contact message", async ({ page }) => {
  await page.goto("/contactanos");
  await page.locator("input[name=name]").fill("Contacto E2E");
  await page.locator("input[name=email]").fill("e2e-contact@example.com");
  await page.locator("textarea[name=message]").fill("¿Tenéis salidas privadas para empresas?");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.locator("#privacy-error")).toBeVisible();
  await page.locator("input[name=privacy]").check();
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Mensaje enviado" })).toBeVisible();
});
