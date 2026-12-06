import type { Metadata } from "next";
import { Suspense } from "react";
import { MessagesView } from "@/components/messages/MessagesView";
import { LoadingState } from "@/components/shared/States";

export const metadata: Metadata = { title: "Messages" };

export default function TrainerMessagesPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <MessagesView />
    </Suspense>
  );
}
