import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { TrainerDirectory } from "@/components/trainer/TrainerDirectory";

export const metadata: Metadata = { title: "Trainers" };

export default function PublicTrainersPage() {
  return (
    <div className="page-container py-12">
      <PageHeader
        eyebrow="Our coaches"
        title="Train with a real coach"
        description="Every TrainiFy trainer is reviewed and approved by our team. Pick someone whose focus matches your goal."
      />
      <TrainerDirectory basePath="/trainers" />
    </div>
  );
}
