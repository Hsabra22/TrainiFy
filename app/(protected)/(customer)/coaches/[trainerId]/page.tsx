import { TrainerProfileView } from "@/components/trainer/TrainerProfileView";

export default async function CoachPage({ params }: { params: Promise<{ trainerId: string }> }) {
  const { trainerId } = await params;
  return <TrainerProfileView trainerId={trainerId} backHref="/coaches" />;
}
