import type { Metadata } from "next";
import { MyProgram } from "@/components/customer/MyProgram";

export const metadata: Metadata = { title: "My program" };

export default function ProgramPage() {
  return <MyProgram />;
}
