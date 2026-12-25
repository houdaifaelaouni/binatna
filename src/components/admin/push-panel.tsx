"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/admin/button";
import { Panel, StatusBadge } from "@/components/admin/ui";
import {
  deletePushDevice,
  getPushKey,
  savePushDevice,
  sendTestPush,
} from "@/lib/admin/push-actions";

type State = "loading" | "unsupported" | "install" | "off" | "on" | "denied";

const SW = "/admin-sw.js";

function urlKey(base64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function deviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows";
  return "Navegador";
}

/** Admin → Avisos: turn Binatna's own phone notification on for this device. */
export function PushPanel({ devices }: { devices: number }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const ios = /iPhone|iPad/.test(navigator.userAgent);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        setState(ios && !standalone ? "install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.register(SW, { scope: "/admin/" });
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setBusy(true);
    setNote(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register(SW, { scope: "/admin/" });
      await navigator.serviceWorker.ready;
      const key = await getPushKey();
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlKey(key),
      });
      const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const res = await savePushDevice(json, deviceLabel());
      setState(res.ok ? "on" : "off");
      if (!res.ok) setNote("No se pudo activar. Vuelve a intentarlo.");
    } catch {
      setNote("No se pudo activar. Vuelve a intentarlo.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/admin/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await deletePushDevice(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    try {
      const { sent } = await sendTestPush();
      setNote(sent > 0 ? "Aviso de prueba enviado." : "No se pudo enviar el aviso.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel
      title="Notificaciones en el móvil"
      badge={
        state === "on" ? <StatusBadge tone="success">Activas en este móvil</StatusBadge> : undefined
      }
      description="Cada vez que alguien paga una reserva te llega un aviso al móvil: quién, cuántas plazas y cuántas quedan en esa salida y en las demás."
    >
      {state === "install" && (
        <ol className="list-decimal space-y-2 ps-5 text-md text-secondary">
          <li>
            Abre esta página en <strong>Safari</strong> y pulsa el botón <strong>Compartir</strong>{" "}
            (el cuadrado con la flecha ⬆️).
          </li>
          <li>
            Elige <strong>«Añadir a pantalla de inicio»</strong> y pulsa <strong>Añadir</strong>.
          </li>
          <li>
            Abre <strong>Binatna</strong> desde el icono nuevo, entra en <strong>Avisos</strong> y
            pulsa <strong>Activar notificaciones</strong>.
          </li>
        </ol>
      )}
      {state === "unsupported" && (
        <p className="text-sm text-tertiary">
          Este navegador no puede recibir avisos. En iPhone usa Safari (iOS 16.4 o más nuevo).
        </p>
      )}
      {state === "denied" && (
        <p className="text-sm text-tertiary">
          Las notificaciones están bloqueadas. Actívalas en Ajustes del móvil, Notificaciones,
          Binatna, y vuelve a abrir esta página.
        </p>
      )}
      {state === "off" && (
        <Button onClick={turnOn} disabled={busy}>
          Activar notificaciones en este móvil
        </Button>
      )}
      {state === "on" && (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={test} disabled={busy} variant="secondary">
            Enviar prueba
          </Button>
          <Button onClick={turnOff} disabled={busy} variant="tertiary">
            Desactivar en este móvil
          </Button>
        </div>
      )}
      {note && <p className="mt-3 text-sm text-tertiary">{note}</p>}
      {devices > 0 && (
        <p className="mt-3 text-sm text-tertiary">Móviles con notificaciones: {devices}</p>
      )}
    </Panel>
  );
}
