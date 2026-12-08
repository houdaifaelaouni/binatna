import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { adminEn } from "@/lib/admin/i18n/en";
import { createTranslator, translateDates } from "@/lib/admin/i18n/translate";

const t = createTranslator();

describe("admin English", () => {
  it("translates exact texts and keeps the spaces around them", () => {
    expect(t("Reservas")).toBe("Bookings");
    expect(t("  Guardar cambios ")).toBe("  Save changes ");
    expect(t("Guardar\n   cambios")).toBe("Save changes");
  });

  it("leaves unknown and non-text values alone", () => {
    expect(t("El Cañón del Vero: Alquézar")).toBeNull();
    expect(t("TC-2026-0001")).toBeNull();
    expect(t("   ")).toBeNull();
    expect(t("118 €")).toBeNull();
  });

  it("fills numbers into {n} templates", () => {
    expect(t("5 excursiones publicadas")).toBe("5 published trips");
    expect(t("1 salida")).toBe("1 departure");
  });

  it("translates each part of a ' · ' line", () => {
    expect(t("2 presupuestos · 1 mensaje")).toBe("2 quotes · 1 message");
  });

  it("fills {placeholders}, translating what they capture", () => {
    expect(t("Cuando una salida pase del 85 % de ocupación, avisarme por email.")).toBe(
      "When a departure passes 85% occupancy, email me.",
    );
    expect(t("Añadir uno (Adultos)")).toBe("Add one (Adultos)");
  });

  it("writes Spanish dates in English", () => {
    expect(translateDates("dom, 27 dic")).toBe("Sun, 27 Dec");
    expect(translateDates("domingo, 6 de diciembre")).toBe("Sunday, 6 December");
    expect(translateDates("Diciembre de 2026")).toBe("December 2026");
    expect(translateDates("6 de diciembre de 2026")).toBe("6 December 2026");
    expect(translateDates("mar, 3 mar")).toBe("Tue, 3 Mar");
    expect(
      t(
        "domingo, 6 de diciembre · Resumen de las próximas salidas, las ventas y lo que tienes pendiente.",
      ),
    ).toBe(
      "Sunday, 6 December · Overview of upcoming departures, sales and what you have pending.",
    );
  });

  it("has an English entry for every text written in the admin pages", () => {
    const dirs = ["src/app/admin", "src/components/admin"];
    const missing = new Set<string>();
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith(".tsx")) {
          const sf = ts.createSourceFile(
            p,
            fs.readFileSync(p, "utf8"),
            ts.ScriptTarget.Latest,
            true,
          );
          const visit = (n: ts.Node) => {
            if (ts.isJsxText(n)) {
              const text = n.text.replace(/\s+/g, " ").trim();
              // Spanish words only; brand names, symbols and code samples need no entry.
              if (
                /[a-záéíóúñ]{3}/i.test(text) &&
                adminEn[text] === undefined &&
                t(text) === null &&
                !KEEP.has(text) &&
                !n.parent.parent?.getText().includes("data-no-translate")
              ) {
                missing.add(`${p}: ${text}`);
              }
            }
            ts.forEachChild(n, visit);
          };
          visit(sf);
        }
      }
    };
    dirs.forEach((d) => walk(path.join(process.cwd(), d)));
    expect([...missing]).toEqual([]);
  });

  it("keeps every entry translated", () => {
    for (const [es, en] of Object.entries(adminEn)) expect(en.trim(), es).not.toBe("");
  });
});

/** Admin texts that read the same in English (names, paths, samples). */
const KEEP = new Set([
  "/blog/",
  "/excursiones/",
  "supabase/migrations",
  "La Garrotxa",
  "Google (GA4 / dataLayer)",
  "Display XL · 28/700",
  "Display LG · 22/500",
  "Display MD · 21/700",
  "Display SM · 20/600",
  "[tripola dato=&quot;…&quot;]",
  "· WhatsApp",
  ...["Admin", "Blog", "Editor", "Email", "Landings", "Legal", "Pax", "Plan", "Total"],
  ...["Facebook (Meta)", "Instagram (Meta)", "Google Ads", "Meta", "TikTok", "WhatsApp"],
  ...["PAYCOMET (Banco Sabadell)", "Redsys", "Stripe", "Ticket PDF", "Binatna"],
]);
