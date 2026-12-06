"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/shared/FormField";
import { Notice } from "@/components/shared/AiDisclaimer";
import { useRegister } from "@/hooks/mutations/auth/useRegister";
import { getErrorMessage } from "@/lib/errors";
import { registerSchema, type RegisterInput } from "@/types/auth.types";

export function RegisterForm() {
  const router = useRouter();
  const register = useRegister();
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", username: "", email: "", phone: "", password: "", confirmPassword: "", acceptTerms: false },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    register.mutate(values, {
      onSuccess: (result) => {
        if (result.needsVerification) router.push(`/verify-email?email=${encodeURIComponent(values.email)}`);
        else window.location.assign("/onboarding");
      },
    }),
  );

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Create your account</h1>
        <p className="text-muted-foreground">Start with your fitness profile — your first program is minutes away.</p>
      </div>

      {register.error && <Notice tone="destructive">{getErrorMessage(register.error)}</Notice>}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="fullName" label="Full name" error={errors.fullName?.message}>
            <Input id="fullName" autoComplete="name" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
          </FormField>
          <FormField id="username" label="Username" error={errors.username?.message}>
            <Input id="username" autoComplete="username" aria-invalid={!!errors.username} {...form.register("username")} />
          </FormField>
        </div>
        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
        <FormField id="phone" label="Phone" error={errors.phone?.message} hint="Your trainer may use it to arrange cash payment.">
          <Input id="phone" type="tel" autoComplete="tel" placeholder="+961 70 123 456" aria-invalid={!!errors.phone} {...form.register("phone")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="password" label="Password" error={errors.password?.message} hint="10+ characters, upper & lower case, a number.">
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
          </FormField>
          <FormField id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmPassword}
              {...form.register("confirmPassword")}
            />
          </FormField>
        </div>
        <Controller
          control={form.control}
          name="acceptTerms"
          render={({ field }) => (
            <div className="space-y-1">
              <label className="flex items-start gap-3 text-sm">
                <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} className="mt-0.5" />
                <span className="text-muted-foreground">
                  I agree to the{" "}
                  <Link href="/terms" className="text-primary font-semibold hover:underline" target="_blank">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="text-primary font-semibold hover:underline" target="_blank">
                    Privacy Policy
                  </Link>
                  , and understand TrainiFy is not a medical service.
                </span>
              </label>
              {errors.acceptTerms && <p className="text-destructive text-xs font-medium">{errors.acceptTerms.message}</p>}
            </div>
          )}
        />
        <Button type="submit" size="lg" className="w-full" loading={register.isPending}>
          Create account
        </Button>
      </form>

      <p className="text-muted-foreground text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
