import type { Metadata } from "next";
import { Suspense } from "react";
import { ProgramGenerator } from "@/components/customer/ProgramGenerator";
import { LoadingState } from "@/components/shared/States";

export const metadata: Metadata = { title: "Generate program" };

export default function GenerateProgramPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ProgramGenerator />
    </Suspense>
  );
}
