import type { Metadata } from "next";
import { TrainerProfileForm } from "@/components/trainer/TrainerProfileForm";

export const metadata: Metadata = { title: "Public profile" };

export default function TrainerProfilePage() {
  return <TrainerProfileForm />;
}
