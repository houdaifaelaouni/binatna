import type { Metadata } from "next";
import {
  ADMIN_LANG_CSS,
  ADMIN_LANG_SCRIPT,
  AdminLanguageProvider,
} from "@/components/admin/admin-language";
import { baseMetadata, RootDocument, rootViewport } from "../root-shared";

export const metadata: Metadata = baseMetadata("es");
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
