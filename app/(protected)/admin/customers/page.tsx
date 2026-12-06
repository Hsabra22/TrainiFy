import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { CustomersTable } from "@/components/admin/CustomersTable";

export const metadata: Metadata = { title: "Customers" };

export default function AdminCustomersPage() {
  return (
    <div>
      <PageHeader title="Customers" description="Everyone training on TrainiFy. Deactivating keeps all history." />
      <CustomersTable />
    </div>
  );
}
