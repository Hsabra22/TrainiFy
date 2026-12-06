"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { Notice } from "@/components/shared/AiDisclaimer";
import { LoadingState } from "@/components/shared/States";
import { useResendVerification } from "@/hooks/mutations/auth/useResendVerification";
import { useRequestPasswordReset } from "@/hooks/mutations/auth/useRequestPasswordReset";
import { useUpdatePassword } from "@/hooks/mutations/auth/useUpdatePassword";
import { supabase } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/errors";
import { changePasswordSchema, type ChangePasswordInput } from "@/types/auth.types";

/** Shown after sign-up when Supabase requires email confirmation. */
export function VerifyEmail() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const resend = useResendVerification();

  return (
    <div className="space-y-6 text-center">
      <span className="bg-accent text-primary mx-auto inline-flex size-16 items-center justify-center rounded-2xl">
        <MailCheck className="size-8" />
      </span>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Check your inbox</h1>
        <p className="text-muted-foreground">
          We sent a confirmation link{email ? <> to <strong className="text-foreground">{email}</strong></> : null}. Open it to activate your
          account, then sign in.
        </p>
      </div>
      <form
        className="space-y-3 text-left"
        onSubmit={(event) => {
          event.preventDefault();
          if (email) resend.mutate(email);
        }}
      >
        <FormField id="email" label="Didn't get it? Resend to">
          <Input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </FormField>
        <Button type="submit" variant="outline" className="w-full" loading={resend.isPending} disabled={!email}>
          Resend confirmation email
        </Button>
      </form>
      <Button asChild className="w-full">
        <Link href="/login">Go to sign in</Link>
      </Button>
    </div>
  );
}

const emailSchema = z.object({ email: z.email("Enter a valid email").trim().toLowerCase() });

export function ForgotPasswordForm() {
  const reset = useRequestPasswordReset();
  const form = useForm<{ email: string }>({ resolver: zodResolver(emailSchema), defaultValues: { email: "" } });

  if (reset.isSuccess) {
    return (
      <div className="space-y-6 text-center">
        <span className="bg-accent text-primary mx-auto inline-flex size-16 items-center justify-center rounded-2xl">
          <MailCheck className="size-8" />
        </span>
        <h1 className="text-3xl font-bold">Check your email</h1>
        <p className="text-muted-foreground">If an account exists for that address, a password reset link is on its way.</p>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Reset your password</h1>
        <p className="text-muted-foreground">Enter your email and we&apos;ll send you a secure reset link.</p>
      </div>
      {reset.error && <Notice tone="destructive">{getErrorMessage(reset.error)}</Notice>}
      <form onSubmit={form.handleSubmit(({ email }) => reset.mutate(email))} className="space-y-4" noValidate>
        <FormField id="email" label="Email" error={form.formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
        </FormField>
        <Button type="submit" size="lg" className="w-full" loading={reset.isPending}>
          Send reset link
        </Button>
      </form>
      <p className="text-center text-sm">
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

/** Landing page of the password recovery email (Supabase PKCE recovery session). */
export function ResetPasswordForm() {
  const [ready, setReady] = useState<boolean | null>(null);
  const update = useUpdatePassword();
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  useEffect(() => {
    let cancelled = false;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!cancelled && (event === "PASSWORD_RECOVERY" || session)) setReady(true);
    });
    const timer = setTimeout(async () => {
      const { data: current } = await supabase.auth.getSession();
      if (!cancelled) setReady(Boolean(current.session));
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  if (ready === null) return <LoadingState label="Verifying your reset link…" />;
  if (!ready) {
    return (
      <div className="space-y-5 text-center">
        <h1 className="text-2xl font-bold">This link has expired</h1>
        <p className="text-muted-foreground">Reset links can only be used once and expire after a short time.</p>
        <Button asChild className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Choose a new password</h1>
        <p className="text-muted-foreground">Use at least 10 characters with upper and lower case letters and a number.</p>
      </div>
      <form
        className="space-y-4"
        noValidate
        onSubmit={form.handleSubmit(({ password }) =>
          update.mutate(password, {
            onSuccess: async () => {
              await supabase.auth.signOut({ scope: "local" });
              await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
              window.location.assign("/login?reset=1");
            },
          }),
        )}
      >
        <FormField id="password" label="New password" error={errors.password?.message}>
          <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
        </FormField>
        <FormField id="confirmPassword" label="Confirm new password" error={errors.confirmPassword?.message}>
          <Input id="confirmPassword" type="password" autoComplete="new-password" {...form.register("confirmPassword")} />
        </FormField>
        <Button type="submit" size="lg" className="w-full" loading={update.isPending}>
          Update password
        </Button>
      </form>
    </div>
  );
}
