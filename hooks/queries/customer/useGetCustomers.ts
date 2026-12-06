"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "../auth/useUser";
import { customerOverviewQuery, customersQuery, fitnessQuery } from "./customer.query";

/** The signed-in customer's fitness profile (null until onboarding is done). */
export function useGetMyFitnessProfile() {
  const { data: me } = useUser();
  return useQuery(fitnessQuery(me?.id ?? ""));
}

/** A customer's fitness profile (coach/admin view). */
export function useGetFitnessProfile(customerId: string) {
  return useQuery(fitnessQuery(customerId));
}

export function useGetCustomers() {
  return useQuery(customersQuery());
}

export function useGetCustomerOverview(customerId: string) {
  return useQuery(customerOverviewQuery(customerId));
}
