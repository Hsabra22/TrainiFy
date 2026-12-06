import type { Metadata } from "next";
import { ProgramHistory } from "@/components/customer/ProgramHistory";

export const metadata: Metadata = { title: "Program history" };

export default function ProgramHistoryPage() {
  return <ProgramHistory />;
}
