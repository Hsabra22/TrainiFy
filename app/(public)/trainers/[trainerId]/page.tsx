import { TrainerProfileView } from "@/components/trainer/TrainerProfileView";

export default async function PublicTrainerPage({ params }: { params: Promise<{ trainerId: string }> }) {
  const { trainerId } = await params;
  return (
    <div className="page-container py-10">
      <TrainerProfileView trainerId={trainerId} backHref="/trainers" />
    </div>
  );
}
