import { cn } from "@/lib/cn";

/** Small "bizum" word badge in Bizum's teal, used next to the Bizum pay option. */
export function BizumBadge({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex items-center rounded-md bg-[#05C3DD] px-1.5 py-0.5 text-[0.8em] leading-none font-bold tracking-tight text-white lowercase",
        className,
      )}
      dir="ltr"
    >
      bizum
    </span>
  );
}
