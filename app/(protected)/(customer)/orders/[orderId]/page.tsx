import { OrderDetail } from "@/components/orders/OrderDetail";

export default async function OrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <OrderDetail orderId={orderId} role="customer" backHref="/orders" />;
}
