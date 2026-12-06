import { ClientDetail } from "@/components/trainer/ClientDetail";

export default async function TrainerClientPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  return <ClientDetail customerId={customerId} role="trainer" />;
}
