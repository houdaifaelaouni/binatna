import Image from "next/image";
import { cn } from "@/lib/cn";
import logo from "../../../public/brand/binatna-logo.png";
import mark from "../../../public/brand/binatna-mark.png";

/**
 * The owner's Binatna logo (supplied 2026-12-09): the V/A mark and the BINATNA
 * wordmark in brand navy #0F172A. Size it with a height class; the width follows.
 */
export function Logo({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src={logo}
      alt="Binatna"
      priority={priority}
      sizes="200px"
      className={cn("h-11 w-auto", className)}
    />
  );
}

/** Just the V/A mark, for small square spots (admin menu, app tiles). */
export function LogoMark({ className }: { className?: string }) {
  return <Image src={mark} alt="Binatna" sizes="64px" className={cn("size-8", className)} />;
}
