import { describe, expect, it } from "vitest";
import {
  AREAS,
  LEGACY_EDITOR_AREAS,
  TITLE_PRESETS,
  allows,
  areaForPath,
  cleanAreas,
} from "@/lib/auth/access";

const marketing = { isOwner: false, areas: [...TITLE_PRESETS.marketing] };
const owner = { isOwner: true, areas: [] };

describe("team access", () => {
  it("maps every sidebar area to its own page", () => {
    for (const a of AREAS) expect(areaForPath(a.href)).toBe(a.key);
    expect(areaForPath("/admin/excursiones/123")).toBe("excursiones");
  });

  it("keeps payments, team, settings and exports owner-only", () => {
    for (const p of [
      "/admin/pagos",
      "/admin/equipo",
      "/admin/equipo/x",
      "/admin/ajustes",
      "/admin/ajustes/qr-resenas",
      "/admin/exportar/reservas",
      "/admin/exportar/pasajeros/x",
    ])
      expect(areaForPath(p)).toBe("owner");
  });

  it("puts passenger lists and tickets under reservas", () => {
    expect(areaForPath("/admin/salidas")).toBe("salidas");
    expect(areaForPath("/admin/salidas/abc")).toBe("reservas");
    expect(areaForPath("/admin/billetes/BN-1")).toBe("reservas");
    expect(areaForPath("/admin/exportar/pasajeros/abc/pdf")).toBe("reservas");
    expect(areaForPath("/admin/exportar/ticket/abc")).toBe("reservas");
    expect(areaForPath("/admin/pasajeros/abc")).toBe("pasajeros");
    expect(areaForPath("/admin/exportar/pasajeros/abc/lista")).toBe("pasajeros");
    expect(areaForPath("/admin/reservas/nueva")).toBe("owner");
  });

  it("marketing sees its tabs but not reservas or pagos", () => {
    expect(allows(marketing, "blog")).toBe(true);
    expect(allows(marketing, "reservas")).toBe(false);
    expect(allows(marketing, "owner")).toBe(false);
    expect(allows(marketing, ["reservas", "landings"])).toBe(true);
  });

  it("owners pass everything", () => {
    expect(allows(owner, "owner")).toBe(true);
    expect(allows(owner, "reservas")).toBe(true);
  });

  it("cleans unknown area names", () => {
    expect(cleanAreas(["blog", "pagos", "x", "blog", "reservas"])).toEqual(["reservas", "blog"]);
    expect(LEGACY_EDITOR_AREAS).not.toContain("reservas");
  });
});

describe("trips board order", () => {
  it("puts filling trips first, full ones last, nearest first in each", async () => {
    const { sortBoard } = await import("@/lib/admin/trip-board");
    const t = (id: string, startsAt: string, full: boolean) => ({ id, startsAt, full });
    const out = sortBoard([
      t("noel26", "2026-12-26T09:00:00Z", true),
      t("pas2", "2027-01-02T07:00:00Z", false),
      t("noel9", "2027-01-09T09:00:00Z", true),
      t("x16", "2027-01-16T07:00:00Z", false),
    ]);
    expect(out.map((x) => x.id)).toEqual(["pas2", "x16", "noel26", "noel9"]);
  });
});
