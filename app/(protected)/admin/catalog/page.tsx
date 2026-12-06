import type { Metadata } from "next";
import { CatalogAdmin } from "@/components/admin/CatalogAdmin";

export const metadata: Metadata = { title: "Catalog" };

export default function AdminCatalogPage() {
  return <CatalogAdmin />;
}
