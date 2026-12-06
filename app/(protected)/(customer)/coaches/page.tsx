import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { TrainerDirectory } from "@/components/trainer/TrainerDirectory";

export const metadata: Metadata = { title: "Coaches" };

export default function CoachesPage() {
  return (
    <div>
      <PageHeader title="Find a coach" description="Order a trainer-built program or monthly coaching from an approved TrainiFy trainer." />
      <TrainerDirectory basePath="/coaches" />
    </div>
  );
}
