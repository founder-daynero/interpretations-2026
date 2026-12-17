import { AppShell } from "@/components/AppShell";
import { catalogVersion, getCatalog } from "@/lib/catalog";
import { CatalogProvider } from "@/lib/visitor/catalog-context";
import { Splash } from "@/components/Splash";
import { SPLASH_SCRIPT } from "@/lib/splash";

export default async function VisitorLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <CatalogProvider catalog={catalog} catalogVersion={catalogVersion(catalog)} forVisitor>
      {/* Before the splash is painted: skip it if this session has seen it already. */}
      <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
      <Splash />
      <AppShell>{children}</AppShell>
    </CatalogProvider>
  );
}
