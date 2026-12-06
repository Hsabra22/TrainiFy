import { ProgramDayView } from "@/components/customer/ProgramDayView";

export default async function ProgramDayPage({ params }: { params: Promise<{ dayId: string }> }) {
  const { dayId } = await params;
  return <ProgramDayView dayId={dayId} />;
}
