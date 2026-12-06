import type { Metadata } from "next";
import { AddTrainerForm } from "@/components/admin/AddTrainerForm";

export const metadata: Metadata = { title: "Add trainer" };

export default function AdminNewTrainerPage() {
  return <AddTrainerForm />;
}
