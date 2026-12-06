import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ProgramsTable } from "@/components/program/ProgramsTable";

export const metadata: Metadata = { title: "Programs" };

export default function AdminProgramsPage() {
  return (
    <div>
      <PageHeader title="Programs" description="Every monthly program across the platform, including AI drafts awaiting review." />
      <ProgramsTable basePath="/admin/programs" scope={{}} />
    </div>
  );
}
