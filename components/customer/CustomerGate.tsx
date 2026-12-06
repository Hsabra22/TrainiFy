"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LoadingState, ErrorState } from "@/components/shared/States";
import { useGetMyFitnessProfile } from "@/hooks/queries/customer/useGetCustomers";

const ALLOWED_WITHOUT_PROFILE = ["/onboarding", "/settings", "/messages"];

/** Sends customers without a fitness profile to onboarding first. */
export function CustomerGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const fitness = useGetMyFitnessProfile();
  const allowed = ALLOWED_WITHOUT_PROFILE.some((path) => pathname.startsWith(path));
  const mustOnboard = fitness.isSuccess && !fitness.data && !allowed;

  useEffect(() => {
    if (mustOnboard) router.replace("/onboarding");
  }, [mustOnboard, router]);

  if (fitness.isError) return <ErrorState error={fitness.error} onRetry={() => fitness.refetch()} />;
  if (fitness.isPending || mustOnboard) return <LoadingState />;
  return <>{children}</>;
}
