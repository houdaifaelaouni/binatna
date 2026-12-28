import { expect, test } from "@playwright/test";
import { E2E } from "./constants";

test.describe("booking", () => {
  test("home → catalog → tour → checkout → card payment → confirmation @mobile", async ({
    page,
  }) => {
    const csp: string[] = [];
    page.on("console", (m) => {
      if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text());
    });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/ofertas-de-viajes");
    const card = page.locator(`a[href="/excursiones/${E2E.tourSlug}"]`).first();
    await expect(card).toBeVisible();
    await card.click();
    await page.waitForURL(`**/excursiones/${E2E.tourSlug}`);

    // Pick the e2e departure (the last open one) for 2 travellers.
    // The radios are visually hidden inside the date cells; click the cell.
    await page.locator("label:has(input[name=salida]:not([disabled]))").last().click();
    await expect(page.locator("input[name=salida]:not([disabled])").last()).toBeChecked();
    await page.getByRole("button", { name: "Añadir uno (Pasajeros)" }).click();
    await expect(page.locator("input[name=personas]")).toHaveValue("2");
    await page.getByRole("button", { name: "Reservar plaza" }).click();
    await page.waitForURL(/\/reservar\?/);

    await page.locator("input[name=name]").fill("Prueba E2E");
    await page.locator("input[name=email]").fill("e2e-booking@example.com");
    // Country box shows +34 by default; the number goes in the box next to it.
    await page.locator("input[type=tel]").first().fill("600 000 000");
    await expect(page.locator("input[name=phone]")).toHaveValue("+34 600000000");
    // Every companion's name is required; their phone is optional.
    await page.locator('input[name="companionName:2"]').fill("Acompañante E2E");
    await page.locator("input[name=terms]").check();
    await page.getByRole("button", { name: "Confirmar y pagar" }).click();
    await page.waitForURL(/\/reservar\/pendiente/);

    // Declined first: the booking stays payable.
    await page.getByRole("button", { name: /^Pagar .+ con tarjeta$/ }).click();
    await expect(page.locator("text=firma válida")).toBeVisible();
    await page.getByRole("button", { name: "Denegar" }).click();
    await page.waitForURL(/pago=error/);
    await expect(page.getByText("El pago no se ha completado.")).toBeVisible();

    await page.getByRole("button", { name: /^Pagar .+ con tarjeta$/ }).click();
    await page.getByRole("button", { name: "Autorizar" }).click();
    await page.waitForURL(/\/reservar\/confirmada/);
    await expect(page.getByText("¡Reserva confirmada!")).toBeVisible({ timeout: 15_000 });

    const id = new URL(page.url()).searchParams.get("id");
    const ics = await page.request.get(`/reservar/confirmada/calendario?id=${id}`);
    expect(ics.ok()).toBe(true);
    expect(await ics.text()).toContain("BEGIN:VEVENT");
    expect(csp, "CSP violations during booking").toEqual([]);
  });
  test("two open dates: none is pre-selected, the chosen one is booked", async ({ page }) => {
    await page.goto(`/excursiones/${E2E.tourSlug}`);
    const open = page.locator("input[name=salida]:not([disabled])");
    test.skip((await open.count()) < 2, "needs two open departures");

    await expect(page.locator("input[name=salida]:checked")).toHaveCount(0);
    await page.getByRole("button", { name: "Reservar plaza" }).click();
    await expect(page.getByText("Elige una fecha para continuar.")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/excursiones/${E2E.tourSlug}`));

    const wanted = await open.last().getAttribute("value");
    await page.locator("label:has(input[name=salida]:not([disabled]))").last().click();
    await page.getByRole("button", { name: "Reservar plaza" }).click();
    await page.waitForURL(/\/reservar\?/);
    expect(new URL(page.url()).searchParams.get("salida")).toBe(wanted);
  });

  test("cart: two dates, one payment, both confirmed", async ({ page }) => {
    await page.goto(`/excursiones/${E2E.tourSlug}`);
    const open = page.locator("label:has(input[name=salida]:not([disabled]))");
    test.skip((await open.count()) < 2, "needs two open departures");

    await open.first().click();
    await page.getByRole("button", { name: "Añadir al carrito" }).click();
    await expect(page.getByRole("link", { name: "Ver carrito" })).toBeVisible();
    await open.last().click();
    await page.getByRole("button", { name: "Añadir al carrito" }).click();

    await page.getByRole("link", { name: "Ver carrito" }).click();
    await page.waitForURL("**/carrito");
    await expect(page.getByRole("heading", { name: "Tu carrito" })).toBeVisible();
    // The header has no cart icon any more: count the two dates on the cart page.
    await expect(page.getByRole("button", { name: /^Quitar .+ del carrito$/ })).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Continuar al pago" })).toBeVisible();
    await page.getByRole("link", { name: "Continuar al pago" }).click();
    await page.waitForURL(/\/reservar\?carrito=1/);

    await page.waitForLoadState("networkidle");
    await page.locator("input[name=name]").fill("Carrito E2E");
    await page.locator("input[name=email]").fill("e2e-cart@example.com");
    // Country box shows +34 by default; the number goes in the box next to it.
    await page.locator("input[type=tel]").first().fill("600 000 001");
    await expect(page.locator("input[name=phone]")).toHaveValue("+34 600000001");
    // Trips with several boarding points: pick the first one of each trip.
    const pickups = page.locator('input[type=radio][name^="pickupPoint:"]');
    const groups = new Set(
      await pickups.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).name)),
    );
    for (const name of groups) await page.locator(`input[name="${name}"]`).first().check();
    await page.locator("input[name=terms]").check();
    await page.getByRole("button", { name: "Confirmar y pagar" }).click();
    await page.waitForURL(/\/reservar\/pendiente/);
    await expect(page.getByText("Referencia").first()).toBeVisible();

    await page.getByRole("button", { name: /^Pagar .+ con tarjeta$/ }).click();
    await page.getByRole("button", { name: "Autorizar" }).click();
    await page.waitForURL(/\/reservar\/confirmada/);
    await expect(page.getByText("¡Reserva confirmada!")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Referencia BN-/)).toHaveCount(2);

    // The cart is emptied once the bookings exist.
    await page.goto("/carrito");
    await expect(page.getByText("Tu carrito está vacío")).toBeVisible();
  });
});
