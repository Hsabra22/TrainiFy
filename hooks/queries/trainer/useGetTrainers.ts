"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "../auth/useUser";
import {
  allTrainersQuery,
  approvedTrainersQuery,
  clientsQuery,
  coachQuery,
  myTrainerProfileQuery,
  trainerQuery,
} from "./trainer.query";

export function useGetApprovedTrainers() {
  return useQuery(approvedTrainersQuery());
}

export function useGetAllTrainers() {
  return useQuery(allTrainersQuery());
}

export function useGetTrainer(trainerId: string) {
  return useQuery(trainerQuery(trainerId));
}

export function useGetMyTrainerProfile() {
  const { data: me } = useUser();
  return useQuery(myTrainerProfileQuery(me?.id ?? ""));
}

/** Clients of the signed-in trainer. */
export function useGetMyClients() {
  const { data: me } = useUser();
  return useQuery(clientsQuery(me?.id ?? ""));
}

/** The signed-in customer's active coach (null if none). */
export function useGetMyCoach() {
  const { data: me } = useUser();
  return useQuery(coachQuery(me?.role === "customer" ? me.id : ""));
}
