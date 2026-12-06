import { ProgramBuilder } from "@/components/program/ProgramBuilder";

export default async function AdminProgramPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  return <ProgramBuilder programId={programId} basePath="/admin/programs" clientBasePath="/admin/customers" />;
}
