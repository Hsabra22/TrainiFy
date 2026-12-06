import { queryOptions } from "@tanstack/react-query";
import { getOrder, listOrders, type OrderFilters } from "@/services/order/order.service";
import { queryKeys } from "../keys";

export const ordersQuery = (filters: OrderFilters = {}, enabled = true) =>
  queryOptions({ queryKey: queryKeys.orders.list(filters), queryFn: () => listOrders(filters), enabled });

export const orderQuery = (orderId: string) =>
  queryOptions({ queryKey: queryKeys.orders.one(orderId), queryFn: () => getOrder(orderId), enabled: Boolean(orderId) });
