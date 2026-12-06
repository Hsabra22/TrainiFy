"use client";

import { AlertTriangle, CheckCircle2, Lightbulb, ListChecks, ShieldAlert, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AiDisclaimer } from "@/components/shared/AiDisclaimer";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { useGetAiFeedback } from "@/hooks/queries/ai/useGetAiFeedback";
import { useAnalyzeProgram } from "@/hooks/mutations/ai/useAnalyzeProgram";
import { useAiCooldown } from "@/hooks/queries/ai/useGetAiCooldown";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AiFeedback } from "@/types/ai.types";

function FeedbackReport({ feedback }: { feedback: AiFeedback }) {
  const c = feedback.content;
  const scoreTone = c.score >= 8 ? "bg-success-soft text-success" : c.score >= 5 ? "bg-warning-soft text-warning" : "bg-destructive-soft text-destructive";
  return (
    <article className="surface space-y-5 p-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-xs">
            {formatDateTime(feedback.created_at)} · for {feedback.audience === "trainer" ? "trainer" : "client"}
          </p>
          <p className="mt-1 leading-relaxed">{c.summary}</p>
        </div>
        <span className={cn("flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl", scoreTone)}>
          <span className="text-xl leading-none font-bold">{c.score}</span>
          <span className="text-[0.6rem] font-semibold">/ 10</span>
        </span>
      </header>
      {c.strengths.length > 0 && (
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <CheckCircle2 className="text-success size-4" /> Strengths
          </h4>
          <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
            {c.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}
      {c.issues.length > 0 && (
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <AlertTriangle className="text-warning size-4" /> Issues found
          </h4>
          <ul className="space-y-2">
            {c.issues.map((issue, i) => (
              <li key={i} className="bg-muted/50 rounded-xl p-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{issue.title}</span>
                  <Badge variant={issue.severity === "high" ? "destructive" : issue.severity === "medium" ? "warning" : "muted"}>{issue.severity}</Badge>
                </div>
                <p className="text-muted-foreground mt-1">{issue.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {c.suggestions.length > 0 && (
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Lightbulb className="text-primary size-4" /> Suggestions
          </h4>
          <ul className="space-y-2">
            {c.suggestions.map((s, i) => (
              <li key={i} className="text-sm">
                <span className="font-semibold">{s.title}.</span> <span className="text-muted-foreground">{s.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {c.next_program.length > 0 && (
        <section>
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <ListChecks className="text-info size-4" /> For next month
          </h4>
          <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
            {c.next_program.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}
      {c.safety_notes.length > 0 && (
        <section className="bg-warning-soft text-warning rounded-xl p-3 text-sm">
          <h4 className="mb-1 flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="size-4" /> Safety notes
          </h4>
          <ul className="list-disc space-y-1 pl-5">
            {c.safety_notes.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

/** AI analysis reports. Suggestions are advisory only and never change the program. */
export function AiFeedbackPanel({ programId, audience }: { programId: string; audience: "customer" | "trainer" }) {
  const feedback = useGetAiFeedback(programId);
  const analyze = useAnalyzeProgram();
  const cooldown = useAiCooldown("analyze_program");

  return (
    <div className="space-y-4">
      <div className="surface flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <Sparkles className="text-primary size-4" /> AI program review
          </p>
          <p className="text-muted-foreground text-sm">
            Checks balance, recovery, nutrition consistency and progress. Suggestions are never applied automatically. Limited to one analysis per hour.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <Button onClick={() => analyze.mutate({ programId, audience })} loading={analyze.isPending} disabled={!cooldown.ready}>
            {!analyze.isPending && <Sparkles />} {analyze.isPending ? "Analysing…" : "Analyse with AI"}
          </Button>
          {cooldown.label && <p className="text-muted-foreground text-xs">{cooldown.label}</p>}
        </div>
      </div>
      {feedback.isLoading ? (
        <LoadingState />
      ) : feedback.isError ? (
        <ErrorState error={feedback.error} onRetry={() => feedback.refetch()} />
      ) : !feedback.data?.length ? (
        <EmptyState icon={Sparkles} title="No AI reviews yet" description="Run an analysis to get structured feedback on this program." />
      ) : (
        feedback.data.map((item) => <FeedbackReport key={item.id} feedback={item} />)
      )}
      <AiDisclaimer />
    </div>
  );
}
