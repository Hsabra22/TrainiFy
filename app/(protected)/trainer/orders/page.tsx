import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { OrdersList } from "@/components/orders/OrdersList";

export const metadata: Metadata = { title: "Requests" };

export default function TrainerOrdersPage() {
  return (
    <div>
      <PageHeader title="Requests & orders" description="Verify cash payments and accept new clients." />
      <OrdersList role="trainer" basePath="/trainer/orders" />
    </div>
  );
}
