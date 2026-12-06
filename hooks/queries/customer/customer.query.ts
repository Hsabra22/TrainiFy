import { queryOptions } from "@tanstack/react-query";
import { getCustomerOverview, getFitnessProfile, listCustomers } from "@/services/customer/customer.service";
import { queryKeys } from "../keys";

export const fitnessQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.fitness(userId),
    queryFn: () => getFitnessProfile(userId),
    enabled: Boolean(userId),
  });

export const customersQuery = () =>
  queryOptions({ queryKey: queryKeys.customers, queryFn: () => listCustomers() });

export const customerOverviewQuery = (customerId: string) =>
  queryOptions({
    queryKey: queryKeys.customer(customerId),
    queryFn: () => getCustomerOverview(customerId),
    enabled: Boolean(customerId),
  });
