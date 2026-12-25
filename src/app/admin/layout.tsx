import type { Metadata } from "next";
import {
  ADMIN_LANG_CSS,
  ADMIN_LANG_SCRIPT,
  AdminLanguageProvider,
} from "@/components/admin/admin-language";
import { baseMetadata, RootDocument, rootViewport } from "../root-shared";

const base = baseMetadata("es");
// The admin can be added to the iPhone Home Screen as "Binatna", which is
// what lets iOS show the booking notifications (Web Push).
export const metadata: Metadata = {
  ...base,
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Binatna", statusBarStyle: "default" },
  icons: {
    ...(typeof base.icons === "object" && base.icons && !Array.isArray(base.icons)
      ? base.icons
      : {}),
    apple: "/icon.png",
  },
};
export const viewport = rootViewport;

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <RootDocument
      locale="es"
      head={
        <>
          <script dangerouslySetInnerHTML={{ __html: ADMIN_LANG_SCRIPT }} />
          <style dangerouslySetInnerHTML={{ __html: ADMIN_LANG_CSS }} />
        </>
      }
    >
      <AdminLanguageProvider>{children}</AdminLanguageProvider>
    </RootDocument>
  );
}
