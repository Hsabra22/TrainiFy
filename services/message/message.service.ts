import { supabase, type Db } from "@/lib/supabase/client";
import { check, PROFILE_SUMMARY, unwrap } from "@/lib/supabase/helpers";
import type { Conversation, Message, ThreadMessage } from "@/types/message.types";
import type { ProfileSummary } from "@/types/profile.types";

/** Conversations of the signed-in user, newest first, with unread counts. */
export async function listConversations(userId: string, db: Db = supabase): Promise<Conversation[]> {
  const messages = unwrap(
    await db
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(500),
  );
  const byPartner = new Map<string, { lastMessage: Message; unread: number }>();
  for (const message of messages) {
    const partnerId = message.sender_id === userId ? message.recipient_id : message.sender_id;
    const entry = byPartner.get(partnerId) ?? { lastMessage: message, unread: 0 };
    if (message.recipient_id === userId && !message.read_at) entry.unread += 1;
    byPartner.set(partnerId, entry);
  }
  if (byPartner.size === 0) return [];
  const partners = unwrap(await db.from("profiles").select(PROFILE_SUMMARY).in("user_id", [...byPartner.keys()]));
  const partnerById = new Map(partners.map((partner) => [partner.user_id, partner as ProfileSummary]));
  return [...byPartner.entries()]
    .map(([partnerId, entry]) => ({
      partner:
        partnerById.get(partnerId) ??
        ({ user_id: partnerId, full_name: "TrainiFy member", username: null, avatar_path: null, role: "customer", email: null } as ProfileSummary),
      ...entry,
    }))
    .sort((a, b) => b.lastMessage.created_at.localeCompare(a.lastMessage.created_at));
}

export async function listThread(userId: string, partnerId: string, db: Db = supabase): Promise<ThreadMessage[]> {
  const rows = unwrap(
    await db
      .from("messages")
      .select("*, review:ai_feedback(id, program_id, score:content->score)")
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${userId})`)
      .order("created_at", { ascending: true })
      .limit(500),
  );
  return rows as unknown as ThreadMessage[];
}

export async function sendMessage(senderId: string, recipientId: string, body: string, db: Db = supabase): Promise<void> {
  check(await db.from("messages").insert({ sender_id: senderId, recipient_id: recipientId, body: body.trim() }));
}

export async function markConversationRead(partnerId: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("mark_conversation_read", { p_other: partnerId }));
}

export async function countUnread(userId: string, db: Db = supabase): Promise<number> {
  const result = await db
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .is("read_at", null);
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

/** People this user may start a conversation with (coach / clients / admins). */
export async function listContacts(userId: string, role: string, db: Db = supabase): Promise<ProfileSummary[]> {
  const contacts = new Map<string, ProfileSummary>();
  if (role === "customer") {
    const coaching = unwrap(
      await db
        .from("coaching_relationships")
        .select(`trainer:profiles!coaching_relationships_trainer_id_fkey(${PROFILE_SUMMARY})`)
        .eq("customer_id", userId)
        .eq("status", "active"),
    );
    const orders = unwrap(
      await db
        .from("orders")
        .select(`trainer:profiles!orders_trainer_id_fkey(${PROFILE_SUMMARY})`)
        .eq("customer_id", userId)
        .in("status", ["pending_payment", "awaiting_trainer", "active"]),
    );
    for (const row of [...coaching, ...orders]) {
      const trainer = row.trainer as ProfileSummary | null;
      if (trainer) contacts.set(trainer.user_id, trainer);
    }
  } else if (role === "trainer") {
    const coaching = unwrap(
      await db
        .from("coaching_relationships")
        .select(`customer:profiles!coaching_relationships_customer_id_fkey(${PROFILE_SUMMARY})`)
        .eq("trainer_id", userId)
        .eq("status", "active"),
    );
    const orders = unwrap(
      await db
        .from("orders")
        .select(`customer:profiles!orders_customer_id_fkey(${PROFILE_SUMMARY})`)
        .eq("trainer_id", userId)
        .in("status", ["pending_payment", "awaiting_trainer", "active"]),
    );
    for (const row of [...coaching, ...orders]) {
      const customer = row.customer as ProfileSummary | null;
      if (customer) contacts.set(customer.user_id, customer);
    }
  } else {
    const everyone = unwrap(
      await db.from("profiles").select(PROFILE_SUMMARY).neq("user_id", userId).eq("is_active", true).order("full_name").limit(300),
    );
    for (const person of everyone) contacts.set(person.user_id, person as ProfileSummary);
  }
  contacts.delete(userId);
  return [...contacts.values()].sort((a, b) => (a.full_name ?? "").localeCompare(b.full_name ?? ""));
}
