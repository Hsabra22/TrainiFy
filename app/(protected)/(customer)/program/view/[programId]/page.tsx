import { PastProgram } from "@/components/customer/MyProgram";

export default async function PastProgramPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  return <PastProgram programId={programId} />;
}
