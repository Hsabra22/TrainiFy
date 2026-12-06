import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { ClientsList } from "@/components/trainer/ClientsList";

export const metadata: Metadata = { title: "Clients" };

export default function TrainerClientsPage() {
  return (
    <div>
      <PageHeader title="Clients" description="Everyone you coach, with their goals and health notes." />
      <ClientsList />
    </div>
  );
}
