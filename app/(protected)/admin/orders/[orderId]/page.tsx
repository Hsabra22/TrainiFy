import { OrderDetail } from "@/components/orders/OrderDetail";

export default async function AdminOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <OrderDetail orderId={orderId} role="admin" backHref="/admin/orders" />;
}
