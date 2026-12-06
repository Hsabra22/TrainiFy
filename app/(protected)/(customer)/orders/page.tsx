import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { OrdersList } from "@/components/orders/OrdersList";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div>
      <PageHeader title="Orders" description="Your trainer services, payments and renewals." />
      <OrdersList role="customer" basePath="/orders" />
    </div>
  );
}
