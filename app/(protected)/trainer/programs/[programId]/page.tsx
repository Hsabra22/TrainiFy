import { ProgramBuilder } from "@/components/program/ProgramBuilder";

export default async function TrainerProgramPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  return <ProgramBuilder programId={programId} basePath="/trainer/programs" clientBasePath="/trainer/clients" />;
}
