"use client";

import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingState } from "@/components/shared/States";
import { ProgramsTable } from "@/components/program/ProgramsTable";
import { useUser } from "@/hooks/queries/auth/useUser";

export default function TrainerProgramsPage() {
  const { data: me } = useUser();
  return (
    <div>
      <PageHeader title="Programs" description="Build, review, publish and renew your clients' monthly programs." />
      {me ? <ProgramsTable basePath="/trainer/programs" scope={{ trainerId: me.id }} /> : <LoadingState />}
    </div>
  );
}
