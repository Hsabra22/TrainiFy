"use client";

import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { FitnessProfileForm } from "@/components/customer/FitnessProfileForm";
import { LoadingState } from "@/components/shared/States";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetMyFitnessProfile } from "@/hooks/queries/customer/useGetCustomers";

export function Onboarding() {
  const router = useRouter();
  const { data: me } = useUser();
  const fitness = useGetMyFitnessProfile();

  if (!me || fitness.isPending) return <LoadingState />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="hero-gradient rounded-3xl p-7 text-white">
        <span className="text-mint inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase">
          <Sparkles className="size-3.5" /> Welcome{me.fullName ? `, ${me.fullName.split(" ")[0]}` : ""}
        </span>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Let&apos;s build your fitness profile</h1>
        <p className="mt-2 text-white/75">
          It takes about two minutes. Your answers shape every workout, meal and timing in your monthly program.
        </p>
      </div>
      <div className="surface p-6">
        <FitnessProfileForm userId={me.id} profile={fitness.data ?? null} stepped onSaved={() => router.push("/program/generate?welcome=1")} />
      </div>
    </div>
  );
}
