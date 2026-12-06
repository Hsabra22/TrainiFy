"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

/**
 * Confirmation for consequential actions. Optional reason field (required for
 * refunds etc.) and optional typed confirmation word for irreversible actions.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = false,
  reason,
  confirmWord,
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  reason?: { label: string; required?: boolean; placeholder?: string };
  confirmWord?: string;
  onConfirm: (reason: string) => Promise<unknown> | unknown;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);

  const blocked = (reason?.required && text.trim().length < 3) || (confirmWord && typed.trim() !== confirmWord);

  async function handleConfirm() {
    setBusy(true);
    try {
      await onConfirm(text.trim());
      setOpen(false);
      setText("");
      setTyped("");
    } catch {
      // the mutation already shows an error toast; keep the dialog open
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription asChild><div>{description}</div></AlertDialogDescription>}
        </AlertDialogHeader>
        {reason && (
          <div className="space-y-2">
            <Label htmlFor="confirm-reason">
              {reason.label}
              {reason.required ? "" : " (optional)"}
            </Label>
            <Textarea
              id="confirm-reason"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={reason.placeholder}
              rows={3}
              maxLength={500}
            />
          </div>
        )}
        {confirmWord && (
          <div className="space-y-2">
            <Label htmlFor="confirm-word">
              Type <span className="font-mono font-bold">{confirmWord}</span> to confirm
            </Label>
            <Input id="confirm-word" value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant={destructive ? "destructive" : "default"} onClick={handleConfirm} loading={busy} disabled={Boolean(blocked)}>
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
