"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { Notice } from "@/components/shared/AiDisclaimer";
import { useSignIn } from "@/hooks/mutations/auth/useSignIn";
import { ROLE_HOME, type Role } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import { loginSchema, type LoginInput } from "@/types/auth.types";

const ROLE_PREFIX: Record<Role, RegExp> = {
  admin: /^\/admin(\/|$)/,
  trainer: /^\/trainer(\/|$)/,
  customer: /^\/(dashboard|onboarding|program|coaches|orders|progress|messages|settings)(\/|$)/,
};

/** Only follow `from` when it is a same-site path the role may open. */
function safeRedirect(from: string | null, role: Role) {
  if (from && from.startsWith("/") && !from.startsWith("//") && ROLE_PREFIX[role].test(from)) return from;
  return ROLE_HOME[role];
}

export function LoginForm() {
  const params = useSearchParams();
  const signIn = useSignIn();
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    signIn.mutate(values, {
      onSuccess: (user) => window.location.assign(safeRedirect(params.get("from"), user.role)),
    }),
  );

  const errorMessage = signIn.error ? getErrorMessage(signIn.error) : null;
  const unverified = errorMessage?.toLowerCase().includes("verify your email");

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="text-muted-foreground">Sign in to see today&apos;s training and meals.</p>
      </div>

      {params.get("verified") && (
        <Notice tone="success" title="Email confirmed">
          Your email address is verified. You can sign in now.
        </Notice>
      )}
      {params.get("reset") && (
        <Notice tone="success" title="Password updated">
          Sign in with your new password.
        </Notice>
      )}
      {errorMessage && (
        <Notice tone="destructive">
          {errorMessage}{" "}
          {unverified && (
            <Link className="font-semibold underline" href={`/verify-email?email=${encodeURIComponent(form.getValues("email"))}`}>
              Resend the link
            </Link>
          )}
        </Notice>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
        <FormField
          id="password"
          label={
            <span className="flex w-full items-center justify-between">
              Password
              <Link href="/forgot-password" className="text-primary text-xs font-semibold hover:underline">
                Forgot password?
              </Link>
            </span>
          }
          error={errors.password?.message}
        >
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              className="pr-11"
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-11 items-center justify-center"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </FormField>
        <Button type="submit" size="lg" className="w-full" loading={signIn.isPending || signIn.isSuccess}>
          {!signIn.isPending && !signIn.isSuccess && <LogIn />} Sign in
        </Button>
      </form>

      <p className="text-muted-foreground text-center text-sm">
        New to TrainiFy?{" "}
        <Link href="/register" className="text-primary font-semibold hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
