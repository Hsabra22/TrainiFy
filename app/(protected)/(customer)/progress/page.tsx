"use client";

import { ProgressView } from "@/components/progress/ProgressView";
import { LoadingState } from "@/components/shared/States";
import { useUser } from "@/hooks/queries/auth/useUser";

export default function ProgressPage() {
  const { data: me } = useUser();
  return me ? <ProgressView customerId={me.id} /> : <LoadingState />;
}
