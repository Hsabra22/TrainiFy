import { queryOptions } from "@tanstack/react-query";
import {
  getMyCoach,
  getMyTrainerProfile,
  getTrainer,
  listAllTrainers,
  listApprovedTrainers,
  listTrainerClients,
} from "@/services/trainer/trainer.service";
import { queryKeys } from "../keys";

export const approvedTrainersQuery = () =>
  queryOptions({ queryKey: queryKeys.trainers.approved, queryFn: () => listApprovedTrainers() });

export const allTrainersQuery = () => queryOptions({ queryKey: queryKeys.trainers.admin, queryFn: () => listAllTrainers() });

export const trainerQuery = (trainerId: string) =>
  queryOptions({ queryKey: queryKeys.trainers.one(trainerId), queryFn: () => getTrainer(trainerId), enabled: Boolean(trainerId) });

export const myTrainerProfileQuery = (userId: string) =>
  queryOptions({ queryKey: queryKeys.trainers.mine(userId), queryFn: () => getMyTrainerProfile(userId), enabled: Boolean(userId) });

export const clientsQuery = (trainerId: string) =>
  queryOptions({ queryKey: queryKeys.clients(trainerId), queryFn: () => listTrainerClients(trainerId), enabled: Boolean(trainerId) });

export const coachQuery = (customerId: string) =>
  queryOptions({ queryKey: queryKeys.coach(customerId), queryFn: () => getMyCoach(customerId), enabled: Boolean(customerId) });
