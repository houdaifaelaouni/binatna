import { ArrowLeftRight, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { StatusBadge } from "@/components/admin/ui";

/**
 * One platform, laid out like an app-install approval screen (after the
 * shadcn.io "Approval screen" integration block): Binatna ⇄ platform,
 * the main ID, what the site will send, then the optional settings.
 */
export function ConnectCard({
  mark,
  name,
  active,
  id,
  events,
  help,
  children,
}: {
  mark: string;
  name: string;
  active: boolean;
  id: ReactNode;
  events: [string, string][];
  help: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={name}
      className="flex flex-col overflow-hidden rounded-2xl bg-bg-primary shadow-xs ring-1 ring-border-secondary"
    >
      <div className="flex flex-col items-center gap-3 border-b border-border-secondary px-5 py-5">
        <div className="flex items-center gap-2">
          <span className="flex size-12 items-center justify-center rounded-xl bg-bg-primary ring-1 ring-border-secondary ring-inset">
            <LogoMark className="size-9" />
          </span>
          <span className="flex size-6 items-center justify-center rounded-full bg-bg-secondary text-fg-quaternary ring-1 ring-border-secondary ring-inset">
            <ArrowLeftRight aria-hidden className="size-3" />
          </span>
          <span
            aria-hidden
            className="flex size-12 items-center justify-center rounded-xl bg-brand-solid text-sm font-semibold text-white"
          >
            {mark}
          </span>
        </div>
        <div className="text-center">
          <h3 className="text-md font-semibold text-fg-primary">{name}</h3>
          <div className="mt-1.5 flex justify-center">
            {active ? (
              <StatusBadge tone="success">Conectado</StatusBadge>
            ) : (
              <StatusBadge tone="neutral">Sin configurar</StatusBadge>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 border-b border-border-secondary px-5 py-5">
        {id}
        <p className="text-xs text-fg-tertiary">{help}</p>
      </div>
      <div className="border-b border-border-secondary px-5 py-5">
        <p className="text-sm font-medium text-fg-primary">La web enviará</p>
        <ul className="mt-2 divide-y divide-secondary border-y border-border-secondary">
          {events.map(([code, what]) => (
            <li key={code} className="flex gap-3 py-2.5">
              <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-fg-quaternary" />
              <div className="min-w-0">
                <code className="rounded-md bg-bg-secondary px-1.5 py-0.5 font-mono text-xs text-fg-primary ring-1 ring-border-secondary ring-inset">
                  {code}
                </code>
                <p className="mt-1 text-sm text-fg-tertiary">{what}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-1 flex-col gap-4 px-5 py-5">
        <p className="text-sm font-medium text-fg-primary">Tus opciones</p>
        {children}
      </div>
    </section>
  );
}
