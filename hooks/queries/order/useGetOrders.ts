"use client";

import { useQuery } from "@tanstack/react-query";
import type { OrderFilters } from "@/services/order/order.service";
import { useUser } from "../auth/useUser";
import { orderQuery, ordersQuery } from "./order.query";

/** Orders scoped to the signed-in user's role (admins see all). */
export function useGetOrders(filters: OrderFilters = {}) {
  const { data: me } = useUser();
  const scoped: OrderFilters =
    me?.role === "customer" ? { ...filters, customerId: me.id } : me?.role === "trainer" ? { ...filters, trainerId: me.id } : filters;
  return useQuery(ordersQuery(scoped, Boolean(me)));
}

export function useGetOrder(orderId: string) {
  return useQuery(orderQuery(orderId));
}
