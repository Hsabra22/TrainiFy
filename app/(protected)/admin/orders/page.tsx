import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { OrdersList } from "@/components/orders/OrdersList";

export const metadata: Metadata = { title: "Orders" };

export default function AdminOrdersPage() {
  return (
    <div>
      <PageHeader title="Orders & payments" description="Verify cash payments, assign trainers, refund and complete orders." />
      <OrdersList role="admin" basePath="/admin/orders" />
    </div>
  );
}
