"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { ChipToggleGroup } from "@/components/shared/Segmented";
import { Notice } from "@/components/shared/AiDisclaimer";
import { useGetSpecialties } from "@/hooks/queries/catalog/useGetCatalog";
import { useCreateTrainer } from "@/hooks/mutations/admin/useCreateTrainer";
import { createTrainerSchema, type CreateTrainerInput, type CreateTrainerValues } from "@/types/trainer.types";

/** Admin creates a trainer login + approved trainer profile (server route). */
export function AddTrainerForm() {
  const router = useRouter();
  const create = useCreateTrainer();
  const { data: specialties = [] } = useGetSpecialties();
  const form = useForm<CreateTrainerInput, unknown, CreateTrainerValues>({
    resolver: zodResolver(createTrainerSchema),
    defaultValues: { fullName: "", username: "", email: "", phone: "", password: "", headline: "", bio: "", years_experience: 0, specialty_ids: [] },
  });
  const { errors } = form.formState;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back={{ href: "/admin/trainers", label: "Trainers" }} title="Add a trainer" description="Creates their login and an approved trainer profile." />
      <form className="surface space-y-5 p-6" onSubmit={form.handleSubmit((values) => create.mutate(values, { onSuccess: () => router.push("/admin/trainers") }))} noValidate>
        <Notice tone="info">Share the temporary password with the trainer securely and ask them to change it in Settings after signing in.</Notice>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="fullName" label="Full name" error={errors.fullName?.message} required>
            <Input id="fullName" {...form.register("fullName")} />
          </FormField>
          <FormField id="username" label="Username" error={errors.username?.message} required>
            <Input id="username" {...form.register("username")} />
          </FormField>
          <FormField id="email" label="Email" error={errors.email?.message} required>
            <Input id="email" type="email" autoComplete="off" {...form.register("email")} />
          </FormField>
          <FormField id="phone" label="Phone" error={errors.phone?.message} required>
            <Input id="phone" type="tel" {...form.register("phone")} />
          </FormField>
          <FormField id="password" label="Temporary password" error={errors.password?.message} required>
            <Input id="password" type="password" autoComplete="new-password" {...form.register("password")} />
          </FormField>
          <FormField id="years_experience" label="Years of experience" error={errors.years_experience?.message}>
            <Input id="years_experience" type="number" min={0} max={70} {...form.register("years_experience")} />
          </FormField>
        </div>
        <FormField id="headline" label="Headline" error={errors.headline?.message}>
          <Input id="headline" {...form.register("headline")} />
        </FormField>
        <FormField id="bio" label="Bio" error={errors.bio?.message}>
          <Textarea id="bio" rows={4} {...form.register("bio")} />
        </FormField>
        <FormField label="Specialties">
          <Controller
            control={form.control}
            name="specialty_ids"
            render={({ field }) => (
              <ChipToggleGroup ariaLabel="Specialties" value={field.value} onChange={field.onChange} options={specialties.map((s) => ({ value: s.id, label: s.name }))} />
            )}
          />
        </FormField>
        <Button type="submit" loading={create.isPending}>
          Create trainer
        </Button>
      </form>
    </div>
  );
}
