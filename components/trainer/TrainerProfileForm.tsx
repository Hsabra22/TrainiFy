"use client";

import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/FormField";
import { PageHeader } from "@/components/shared/PageHeader";
import { ChipToggleGroup } from "@/components/shared/Segmented";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetMyTrainerProfile } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetSpecialties } from "@/hooks/queries/catalog/useGetCatalog";
import { useUpdateTrainerProfile } from "@/hooks/mutations/trainer/useUpdateTrainerProfile";
import { trainerProfileSchema, type TrainerProfileInput, type TrainerProfileValues } from "@/types/trainer.types";

/** Trainer edits their public profile (bio, headline, specialties...). */
export function TrainerProfileForm() {
  const { data: me } = useUser();
  const trainer = useGetMyTrainerProfile();
  const { data: specialties = [] } = useGetSpecialties();
  const update = useUpdateTrainerProfile();
  const form = useForm<TrainerProfileInput, unknown, TrainerProfileValues>({
    resolver: zodResolver(trainerProfileSchema),
    values: trainer.data
      ? {
          headline: trainer.data.headline ?? "",
          bio: trainer.data.bio ?? "",
          certifications: trainer.data.certifications ?? "",
          years_experience: trainer.data.years_experience ?? 0,
          specialty_ids: trainer.data.specialty_ids,
        }
      : undefined,
  });
  const { errors } = form.formState;

  if (trainer.isLoading || !me) return <PageSkeleton />;
  if (trainer.isError || !trainer.data) return <ErrorState error={trainer.error ?? "Trainer profile not found."} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Public profile"
        description="What customers see when choosing a coach."
        actions={
          <>
            <StatusBadge kind="approval" status={trainer.data.approval_status} />
            <Button variant="outline" asChild>
              <Link href={`/trainers/${me.id}`} target="_blank">
                <ExternalLink /> View public page
              </Link>
            </Button>
          </>
        }
      />
      <form
        className="surface space-y-5 p-6"
        onSubmit={form.handleSubmit((input) => update.mutate({ trainerId: me.id, input }))}
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <FormField id="headline" label="Headline" error={errors.headline?.message} hint="One line, e.g. 'Strength coach for busy professionals'">
            <Input id="headline" {...form.register("headline")} />
          </FormField>
          <FormField id="years_experience" label="Years of experience" error={errors.years_experience?.message}>
            <Input id="years_experience" type="number" min={0} max={70} {...form.register("years_experience")} />
          </FormField>
        </div>
        <FormField id="bio" label="About you" error={errors.bio?.message}>
          <Textarea id="bio" rows={6} {...form.register("bio")} />
        </FormField>
        <FormField id="certifications" label="Certifications" error={errors.certifications?.message}>
          <Textarea id="certifications" rows={3} {...form.register("certifications")} />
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
        <Button type="submit" loading={update.isPending}>
          Save profile
        </Button>
      </form>
    </div>
  );
}
