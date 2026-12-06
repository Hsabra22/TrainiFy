import type { Metadata } from "next";
import { TrainerDashboard } from "@/components/trainer/TrainerDashboard";

export const metadata: Metadata = { title: "Trainer dashboard" };

export default function TrainerDashboardPage() {
  return <TrainerDashboard />;
}
