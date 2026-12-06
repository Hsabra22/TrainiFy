"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MessageCircle, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetContacts, useGetConversations, useGetThread } from "@/hooks/queries/message/useGetMessages";
import { useSendMessage } from "@/hooks/mutations/message/useSendMessage";
import { useMarkConversationRead } from "@/hooks/mutations/message/useMarkConversationRead";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProfileSummary } from "@/types/profile.types";

/** Where a shared AI review opens for the signed-in role. */
function reviewHref(role: string, programId: string) {
  if (role === "trainer") return `/trainer/programs/${programId}?tab=ai`;
  if (role === "admin") return `/admin/programs/${programId}?tab=ai`;
  return `/program/view/${programId}?tab=ai`;
}

const ROLE_NAMES: Record<string, string> = { customer: "Member", trainer: "Trainer", admin: "TrainiFy team" };

function Thread({ partner, meId, meRole }: { partner: ProfileSummary; meId: string; meRole: string }) {
  const thread = useGetThread(partner.user_id);
  const send = useSendMessage();
  const markRead = useMarkConversationRead();
  const [body, setBody] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const unreadFromPartner = (thread.data ?? []).some((m) => m.sender_id === partner.user_id && !m.read_at);
  const mutateRead = markRead.mutate;

  useEffect(() => {
    if (unreadFromPartner) mutateRead(partner.user_id);
  }, [unreadFromPartner, partner.user_id, mutateRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread.data?.length]);

  const submit = () => {
    const text = body.trim();
    if (!text) return;
    send.mutate({ senderId: meId, recipientId: partner.user_id, body: text }, { onSuccess: () => setBody("") });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b p-4">
        <UserAvatar name={partner.full_name} path={partner.avatar_path} />
        <div>
          <p className="font-semibold">{partner.full_name ?? "Member"}</p>
          <p className="text-muted-foreground text-xs">{ROLE_NAMES[partner.role] ?? partner.role}</p>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {thread.isLoading ? (
          <LoadingState />
        ) : thread.isError ? (
          <ErrorState error={thread.error} />
        ) : thread.data?.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center text-sm">No messages yet — say hello 👋</p>
        ) : (
          thread.data?.map((m) => {
            const mine = m.sender_id === meId;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm",
                    mine ? "bg-primary text-primary-foreground rounded-br-md" : "bg-muted rounded-bl-md",
                  )}
                >
                  {m.review && (
                    <div
                      className={cn(
                        "-mx-1 mb-2 flex items-center gap-2 rounded-xl px-2.5 py-2",
                        mine ? "bg-primary-foreground/12" : "bg-card ring-border ring-1",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-8 shrink-0 items-center justify-center rounded-lg",
                          mine ? "bg-primary-foreground/15" : "bg-primary/10 text-primary",
                        )}
                      >
                        <Sparkles className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold">AI program review</span>
                        {m.review.score !== null && (
                          <span className={cn("block text-[0.7rem]", mine ? "text-primary-foreground/75" : "text-muted-foreground")}>
                            Score {m.review.score}/10
                          </span>
                        )}
                      </span>
                      <Link
                        href={reviewHref(meRole, m.review.program_id)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold transition",
                          mine ? "bg-primary-foreground text-primary hover:opacity-90" : "bg-primary text-primary-foreground hover:opacity-90",
                        )}
                      >
                        Open <ArrowRight className="size-3" />
                      </Link>
                    </div>
                  )}
                  <p className="break-words whitespace-pre-line">{m.body}</p>
                  <p className={cn("mt-1 text-[0.65rem]", mine ? "text-primary-foreground/70" : "text-muted-foreground")}>
                    {formatDateTime(m.created_at)}
                    {mine && m.read_at ? " · Seen" : ""}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      <form
        className="flex items-end gap-2 border-t p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={1}
          maxLength={4000}
          placeholder="Write a message…"
          aria-label="Message"
          className="max-h-40 min-h-10 resize-none"
        />
        <Button type="submit" size="icon" loading={send.isPending} disabled={!body.trim()} aria-label="Send">
          {!send.isPending && <Send />}
        </Button>
      </form>
    </div>
  );
}

export function MessagesView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { data: me } = useUser();
  const conversations = useGetConversations();
  const { data: contacts = [] } = useGetContacts();
  const selectedId = params.get("with");

  const people = useMemo(() => {
    const map = new Map<string, ProfileSummary>();
    for (const c of conversations.data ?? []) map.set(c.partner.user_id, c.partner);
    for (const c of contacts) if (!map.has(c.user_id)) map.set(c.user_id, c);
    return map;
  }, [conversations.data, contacts]);
  const partner = selectedId ? (people.get(selectedId) ?? null) : null;
  const newContacts = contacts.filter((c) => !(conversations.data ?? []).some((conv) => conv.partner.user_id === c.user_id));

  const select = (id: string | null) => router.replace(id ? `${pathname}?with=${id}` : pathname, { scroll: false });

  if (!me) return <LoadingState />;

  return (
    <div>
      <PageHeader title="Messages" description="Talk with your coach, clients or the TrainiFy team." />
      <div className="surface grid h-[calc(100dvh-14rem)] min-h-[28rem] overflow-hidden md:grid-cols-[20rem_1fr]">
        <aside className={cn("flex min-h-0 flex-col border-r", partner && "hidden md:flex")}>
          <div className="space-y-2 border-b p-3">
            <select
              aria-label="Start a new conversation"
              value=""
              onChange={(e) => e.target.value && select(e.target.value)}
              className="border-input bg-card h-10 w-full rounded-xl border px-3 text-sm"
              disabled={newContacts.length === 0}
            >
              <option value="">{newContacts.length ? "New conversation…" : "No new contacts"}</option>
              {newContacts.map((c) => (
                <option key={c.user_id} value={c.user_id}>
                  {c.full_name ?? c.email} · {ROLE_NAMES[c.role] ?? c.role}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.isLoading ? (
              <LoadingState />
            ) : conversations.isError ? (
              <ErrorState error={conversations.error} className="m-3" />
            ) : (conversations.data ?? []).length === 0 ? (
              <p className="text-muted-foreground p-6 text-center text-sm">No conversations yet.</p>
            ) : (
              conversations.data?.map((c) => (
                <button
                  key={c.partner.user_id}
                  type="button"
                  onClick={() => select(c.partner.user_id)}
                  className={cn(
                    "hover:bg-accent/60 flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors",
                    selectedId === c.partner.user_id && "bg-accent",
                  )}
                >
                  <UserAvatar name={c.partner.full_name} path={c.partner.avatar_path} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{c.partner.full_name ?? "Member"}</p>
                      <span className="text-muted-foreground shrink-0 text-[0.7rem]">{formatRelative(c.lastMessage.created_at)}</span>
                    </div>
                    <p className={cn("truncate text-xs", c.unread ? "text-foreground font-semibold" : "text-muted-foreground")}>
                      {c.lastMessage.sender_id === me.id ? "You: " : ""}
                      {c.lastMessage.body}
                    </p>
                  </div>
                  {c.unread > 0 && (
                    <span className="bg-primary text-primary-foreground rounded-full px-1.5 py-0.5 text-[0.65rem] font-bold">{c.unread}</span>
                  )}
                </button>
              ))
            )}
          </div>
        </aside>
        <section className={cn("min-h-0", !partner && "hidden md:block")}>
          {partner ? (
            <div className="flex h-full min-h-0 flex-col">
              <Button variant="ghost" size="sm" className="m-2 self-start md:hidden" onClick={() => select(null)}>
                <ArrowLeft /> All conversations
              </Button>
              <div className="min-h-0 flex-1">
                <Thread key={partner.user_id} partner={partner} meId={me.id} meRole={me.role} />
              </div>
            </div>
          ) : (
            <EmptyState icon={MessageCircle} title="Select a conversation" description="Or start a new one from the menu on the left." className="m-6 border-0" />
          )}
        </section>
      </div>
    </div>
  );
}
