import { OrderDetail } from "@/components/orders/OrderDetail";

export default async function TrainerOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <OrderDetail orderId={orderId} role="trainer" backHref="/trainer/orders" />;
}
