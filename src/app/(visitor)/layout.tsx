import { AppShell } from "@/components/AppShell";
import { getCatalog } from "@/lib/catalog";
import { CatalogProvider } from "@/lib/visitor/catalog-context";

export default async function VisitorLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <CatalogProvider catalog={catalog} forVisitor>
      <AppShell>{children}</AppShell>
    </CatalogProvider>
  );
}
