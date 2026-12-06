import type { Metadata } from "next";
import { TrainersAdmin } from "@/components/admin/TrainersAdmin";

export const metadata: Metadata = { title: "Trainers" };

export default function AdminTrainersPage() {
  return <TrainersAdmin />;
}
