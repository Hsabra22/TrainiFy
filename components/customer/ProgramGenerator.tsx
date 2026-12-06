"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BrainCircuit, CheckCircle2, Loader2, Sparkles, UserRoundCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AiDisclaimer, Notice } from "@/components/shared/AiDisclaimer";
import { FormField } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { nextMondayKey } from "@/components/program/ProgramDialogs";
import { useGetMyFitnessProfile } from "@/hooks/queries/customer/useGetCustomers";
import { useQuery } from "@tanstack/react-query";
import { useGetActiveProgram, useGetNextProgramStart } from "@/hooks/queries/program/useGetPrograms";
import { useUser } from "@/hooks/queries/auth/useUser";
import { getProgramConflict } from "@/services/program/program.service";
import { useGetMyCoach } from "@/hooks/queries/trainer/useGetTrainers";
import { useGenerateAiProgram } from "@/hooks/mutations/program/useGenerateAiProgram";
import { useAiCooldown } from "@/hooks/queries/ai/useGetAiCooldown";
import { EXPERIENCE_LEVELS, GOALS } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import { formatDate, todayKey } from "@/lib/format";

const PROGRESS_STEPS = ["Reading your profile", "Planning your training week", "Balancing meals & macros", "Building 4 progressive weeks", "Running safety checks"];

function GeneratingProgress() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => Math.min(i + 1, PROGRESS_STEPS.length - 1)), 4500);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="surface space-y-4 p-6" role="status" aria-live="polite">
      <p className="flex items-center gap-2 font-semibold">
        <Loader2 className="text-primary size-5 animate-spin" /> Creating your program — this usually takes 20–40 seconds
      </p>
      <ul className="space-y-2">
        {PROGRESS_STEPS.map((step, i) => (
          <li key={step} className={i <= index ? "flex items-center gap-2 text-sm" : "text-muted-foreground flex items-center gap-2 text-sm"}>
            {i < index ? <CheckCircle2 className="text-success size-4" /> : i === index ? <Loader2 className="text-primary size-4 animate-spin" /> : <span className="size-4" />}
            {step}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProgramGenerator() {
  const router = useRouter();
  const params = useSearchParams();
  const fitness = useGetMyFitnessProfile();
  const { data: active } = useGetActiveProgram();
  const { data: coach } = useGetMyCoach();
  const generate = useGenerateAiProgram();
  const cooldown = useAiCooldown("generate_program");
  const { data: me } = useUser();
  const nextStart = useGetNextProgramStart(me?.id);
  // Default: today on first onboarding, otherwise next Monday — but never inside an existing program.
  const [chosen, setChosen] = useState<string | null>(null);
  const preferred = params.get("welcome") ? todayKey() : nextMondayKey();
  const startDate = chosen ?? (nextStart.data && nextStart.data > preferred ? nextStart.data : preferred);
  const conflict = useQuery({
    queryKey: ["programs", "conflict", me?.id, startDate],
    queryFn: () => getProgramConflict(me!.id, startDate),
    enabled: Boolean(me?.id && startDate),
  });
  const [notes, setNotes] = useState("");

  const onGenerate = () =>
    generate.mutate(
      { startDate, notes: notes || undefined },
      {
        onSuccess: (result) => {
          if (result.status === "published") {
            toast.success("Your new program is live!");
            router.push("/program");
          } else {
            toast.info(result.reviewReason ?? "Your program was sent for review.");
            router.push("/program/history");
          }
        },
      },
    );

  const profile = fitness.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        back={{ href: "/program", label: "My program" }}
        eyebrow="AI program"
        title="Generate your monthly program"
        description="A 4-week training and nutrition calendar built from your fitness profile."
      />

      {params.get("welcome") && (
        <Notice tone="success" title="Profile saved!">
          Generate your first AI program now, or choose a real trainer to build one for you.
        </Notice>
      )}
      {active && !conflict.data && (
        <Notice tone="info" title="One program per period">
          &ldquo;{active.title}&rdquo; runs {formatDate(active.start_date)} – {formatDate(active.end_date)}. Your new program will follow it, so they never overlap.
        </Notice>
      )}
      {coach && (
        <Notice tone="info" title="You have a coach">
          {coach.trainer.full_name} will review any AI program before it goes live.
        </Notice>
      )}

      {profile && (
        <div className="surface flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="text-sm">
            <p className="font-semibold">
              {GOALS[profile.goal as keyof typeof GOALS]} · {EXPERIENCE_LEVELS[profile.experience_level as keyof typeof EXPERIENCE_LEVELS]}
            </p>
            <p className="text-muted-foreground">
              {profile.available_days.length} training days · {profile.session_minutes} min · {profile.meals_per_day} meals/day
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/settings#fitness">Edit profile</Link>
          </Button>
        </div>
      )}

      {generate.isPending ? (
        <GeneratingProgress />
      ) : (
        <div className="surface space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-[14rem_1fr]">
            <FormField id="start" label="Start date">
              <Input id="start" type="date" min={todayKey()} value={startDate} onChange={(e) => setChosen(e.target.value)} />
            </FormField>
            <FormField id="notes" label="Anything else? (optional)" hint="e.g. 'I play football on Saturdays', 'no running — knee'.">
              <Textarea id="notes" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </FormField>
          </div>
          {conflict.data && (
            <Notice tone="destructive" title="These dates overlap an existing program">
              <span className="flex flex-wrap items-center gap-2">
                &ldquo;{conflict.data.title}&rdquo; ({conflict.data.status.replace("_", " ")}) already covers {formatDate(conflict.data.start_date)} – {formatDate(conflict.data.end_date)}.
                <Button size="sm" variant="outline" onClick={() => setChosen(conflict.data!.next_free)}>
                  Start {formatDate(conflict.data.next_free)} instead
                </Button>
              </span>
            </Notice>
          )}
          {generate.error && <Notice tone="destructive">{getErrorMessage(generate.error)}</Notice>}
          <Button size="lg" className="w-full" onClick={onGenerate} disabled={!startDate || !cooldown.ready || Boolean(conflict.data) || conflict.isLoading}>
            <Sparkles /> Generate my program
          </Button>
          <p className="text-muted-foreground text-center text-xs">
            {cooldown.label ?? "You can generate one AI program per hour."}
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="surface flex gap-3 p-5">
          <BrainCircuit className="text-primary mt-0.5 size-5 shrink-0" />
          <p className="text-muted-foreground text-sm">
            Health conditions or an active coach mean a trainer reviews the AI program before it&apos;s shown as active.
          </p>
        </div>
        <Link href="/coaches" className="surface hover:border-primary/40 flex gap-3 p-5 transition-colors">
          <UserRoundCheck className="text-primary mt-0.5 size-5 shrink-0" />
          <p className="text-sm">
            <span className="font-semibold">Prefer a human?</span> <span className="text-muted-foreground">Order a program built by a real trainer.</span>
          </p>
        </Link>
      </div>
      <AiDisclaimer />
    </div>
  );
}
