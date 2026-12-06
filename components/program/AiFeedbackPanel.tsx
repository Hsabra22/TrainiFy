"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Lightbulb, ListChecks, MessageSquareQuote, Send, ShieldAlert, Sparkles, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AiDisclaimer } from "@/components/shared/AiDisclaimer";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { useGetAiFeedback } from "@/hooks/queries/ai/useGetAiFeedback";
import { useAnalyzeProgram } from "@/hooks/mutations/ai/useAnalyzeProgram";
import { useAiCooldown } from "@/hooks/queries/ai/useGetAiCooldown";
import { useGetMyCoach } from "@/hooks/queries/trainer/useGetTrainers";
import { useReviewAiFeedback, useShareAiFeedback } from "@/hooks/mutations/ai/useShareAiFeedback";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AiFeedback } from "@/types/ai.types";

function FeedbackReport({ feedback, children }: { feedback: AiFeedback; children?: ReactNode }) {
  const c = feedback.content;
  const scoreTone = c.score >= 8 ? "bg-success-soft text-success" : c.score >= 5 ? "bg-warning-soft text-warning" : "bg-destructive-soft text-destructive";
  return (
    <article className="surface space-y-5 p-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            {formatDateTime(feedback.created_at)} · for {feedback.audience === "trainer" ? "trainer" : "client"}
            {feedback.shared_at && (
              <Badge variant={feedback.coach_reviewed_at ? "success" : "warning"}>
                {feedback.coach_reviewed_at ? "Coach reviewed" : "Shared with coach"}
              </Badge>
            )}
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
      {children}
    </article>
  );
}

/** Small expanding form: a button that opens a textarea + confirm. */
function NoteForm({
  label,
  icon,
  placeholder,
  submitLabel,
  maxLength,
  pending,
  onSubmit,
}: {
  label: string;
  icon: ReactNode;
  placeholder: string;
  submitLabel: string;
  maxLength: number;
  pending: boolean;
  onSubmit: (text: string, done: () => void) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (!open)
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        {icon} {label}
      </Button>
    );
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(text, () => {
          setOpen(false);
          setText("");
        });
      }}
    >
      <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={maxLength} rows={3} autoFocus aria-label={placeholder} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <span className="text-muted-foreground mr-auto text-xs tabular-nums">
          {text.length}/{maxLength}
        </span>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          {!pending && icon} {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function CoachReply({ feedback, viewer }: { feedback: AiFeedback; viewer: "customer" | "trainer" }) {
  if (!feedback.coach_reviewed_at) return null;
  return (
    <div className="bg-success-soft rounded-xl p-3 text-sm">
      <p className="text-success flex items-center gap-1.5 font-semibold">
        <UserCheck className="size-4" /> {viewer === "customer" ? "Your coach reviewed this" : "You reviewed this"} · {formatDateTime(feedback.coach_reviewed_at)}
      </p>
      {feedback.coach_response && <p className="text-foreground/80 mt-1.5 whitespace-pre-line">{feedback.coach_response}</p>}
    </div>
  );
}

/** Client: send the review to their coach, then follow its status. */
function ShareWithCoach({ feedback }: { feedback: AiFeedback }) {
  const coach = useGetMyCoach();
  const share = useShareAiFeedback();
  const coachName = coach.data?.trainer.full_name ?? "your coach";

  if (feedback.audience !== "customer") return null;
  return (
    <footer className="space-y-3 border-t pt-4">
      {feedback.coach_reviewed_at ? (
        <CoachReply feedback={feedback} viewer="customer" />
      ) : feedback.shared_at ? (
        <p className="bg-info/10 text-info flex items-center gap-1.5 rounded-xl p-3 text-sm font-medium">
          <Clock3 className="size-4 shrink-0" /> Sent to {coachName} on {formatDateTime(feedback.shared_at)}. Waiting for their review.
        </p>
      ) : coach.isLoading ? null : coach.data ? (
        <div className="space-y-2">
          <p className="text-muted-foreground text-sm">Want a professional opinion? Your coach gets this review in Messages and can adjust your program.</p>
          <NoteForm
            label={`Send to ${coachName}`}
            icon={<Send />}
            placeholder="Add a note for your coach (optional), e.g. what you'd like changed"
            submitLabel="Send review"
            maxLength={1000}
            pending={share.isPending}
            onSubmit={(text, done) => share.mutate({ feedbackId: feedback.id, programId: feedback.program_id, text }, { onSuccess: done })}
          />
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Want a coach to check this?{" "}
          <Link href="/trainers" className="text-primary font-medium hover:underline">
            Find a coach
          </Link>
        </p>
      )}
    </footer>
  );
}

/** Coach: shared reviews are flagged; mark them reviewed with an optional reply to the client. */
function CoachReview({ feedback }: { feedback: AiFeedback }) {
  const review = useReviewAiFeedback();
  if (!feedback.shared_at) return null;
  return (
    <footer className="space-y-3 border-t pt-4">
      {feedback.share_note && (
        <blockquote className="bg-muted/60 rounded-xl p-3 text-sm">
          <p className="text-muted-foreground mb-1 flex items-center gap-1.5 text-xs font-semibold">
            <MessageSquareQuote className="size-3.5" /> Client&apos;s note
          </p>
          <p className="whitespace-pre-line">{feedback.share_note}</p>
        </blockquote>
      )}
      {feedback.coach_reviewed_at ? (
        <CoachReply feedback={feedback} viewer="trainer" />
      ) : (
        <NoteForm
          label="Mark as reviewed & reply"
          icon={<UserCheck />}
          placeholder="Tell your client what you'll change (optional). They get it in Messages."
          submitLabel="Mark as reviewed"
          maxLength={2000}
          pending={review.isPending}
          onSubmit={(text, done) => review.mutate({ feedbackId: feedback.id, programId: feedback.program_id, text }, { onSuccess: done })}
        />
      )}
    </footer>
  );
}

/** AI analysis reports. Suggestions are advisory only and never change the program. */
export function AiFeedbackPanel({ programId, audience }: { programId: string; audience: "customer" | "trainer" }) {
  const feedback = useGetAiFeedback(programId);
  const analyze = useAnalyzeProgram();
  const cooldown = useAiCooldown("analyze_program");
  const pendingShared = (feedback.data ?? []).filter((item) => item.shared_at && !item.coach_reviewed_at).length;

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
        <>
          {audience === "trainer" && pendingShared > 0 && (
            <p className="bg-warning-soft text-warning flex items-center gap-2 rounded-2xl p-4 text-sm font-medium">
              <MessageSquareQuote className="size-4 shrink-0" />
              Your client sent {pendingShared === 1 ? "an AI review" : `${pendingShared} AI reviews`} for you to look at. Review it below and reply.
            </p>
          )}
          {feedback.data.map((item) => (
            <FeedbackReport key={item.id} feedback={item}>
              {audience === "customer" ? <ShareWithCoach feedback={item} /> : <CoachReview feedback={item} />}
            </FeedbackReport>
          ))}
        </>
      )}
      <AiDisclaimer />
    </div>
  );
}
