import { Section } from "@/components/admin/bits";
import { requireStaff } from "@/lib/admin/auth";
import { catalogVersion, getCatalog } from "@/lib/catalog";
import { CatalogProvider } from "@/lib/visitor/catalog-context";
import { PinRooms } from "./PinRooms";

export const metadata = { title: "Pin rooms" };

export default async function PinsAdmin() {
  const staff = await requireStaff();
  const catalog = await getCatalog();
  const only = staff.role === "admin" ? null : staff.projectN;
  return (
    <Section
      title="Pin rooms"
      intro="Stand at each project's door in the 360° footage and pin it. Visitors' routes then end at that door, facing it, instead of somewhere on the right floor."
    >
      <CatalogProvider catalog={catalog} catalogVersion={catalogVersion(catalog)}>
        <PinRooms only={only} />
      </CatalogProvider>
    </Section>
  );
}
