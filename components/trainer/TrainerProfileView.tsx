"use client";

import Link from "next/link";
import { ArrowLeft, Award, BadgeCheck, MessageCircle, ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Notice } from "@/components/shared/AiDisclaimer";
import { OrderDialog } from "@/components/orders/OrderDialog";
import { useGetTrainer, useGetMyCoach } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetPackages, useGetSpecialties } from "@/hooks/queries/catalog/useGetCatalog";
import { useUser } from "@/hooks/queries/auth/useUser";
import { formatMoney } from "@/lib/format";

export function TrainerProfileView({ trainerId, backHref }: { trainerId: string; backHref: string }) {
  const trainer = useGetTrainer(trainerId);
  const { data: packages = [] } = useGetPackages();
  const { data: specialties = [] } = useGetSpecialties();
  const { data: me } = useUser();
  const { data: coach } = useGetMyCoach();

  if (trainer.isLoading) return <PageSkeleton />;
  if (trainer.isError || !trainer.data) return <ErrorState error={trainer.error ?? "Trainer not found."} onRetry={() => trainer.refetch()} />;

  const t = trainer.data;
  const name = t.profile.full_name ?? "Trainer";
  const names = t.specialty_ids.map((id) => specialties.find((s) => s.id === id)?.name).filter(Boolean) as string[];
  const isMyCoach = coach?.trainer_id === t.profile_id;
  const available = packages.filter((p) => p.trainer_id === null || p.trainer_id === t.profile_id);

  const cta = !me ? (
    <Button asChild size="lg">
      <Link href={`/login?from=${encodeURIComponent(`/coaches/${t.profile_id}`)}`}>Sign in to work with {name.split(" ")[0]}</Link>
    </Button>
  ) : me.role !== "customer" ? null : isMyCoach ? (
    <div className="flex flex-wrap gap-2">
      <Badge variant="success" className="h-10 px-4 text-sm">
        <BadgeCheck /> Your coach
      </Badge>
      <Button asChild variant="outline">
        <Link href={`/messages?with=${t.profile_id}`}>
          <MessageCircle /> Message
        </Link>
      </Button>
    </div>
  ) : (
    <OrderDialog trainerId={t.profile_id} trainerName={name} packages={available} trigger={<Button size="lg">Work with {name.split(" ")[0]}</Button>} />
  );

  return (
    <div className="space-y-6">
      <Link href={backHref} className="text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm font-medium">
        <ArrowLeft className="size-4" /> All trainers
      </Link>
      <div className="surface overflow-hidden">
        <div className="hero-gradient h-28" />
        <div className="-mt-12 flex flex-col gap-5 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <UserAvatar name={name} path={t.profile.avatar_path} className="border-card size-24 border-4 shadow-md" />
            <div className="pb-1">
              <h1 className="text-2xl font-bold">{name}</h1>
              <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
                <Award className="size-4" /> {t.years_experience ?? 0} years coaching
              </p>
            </div>
          </div>
          {cta}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="surface space-y-5 p-6">
          {t.headline && <p className="text-lg font-semibold">{t.headline}</p>}
          <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{t.bio || "This trainer hasn't written a bio yet."}</p>
          {names.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold">Specialties</p>
              <div className="flex flex-wrap gap-2">
                {names.map((n) => (
                  <Badge key={n} variant="soft">
                    {n}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {t.certifications && (
            <div>
              <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
                <ScrollText className="size-4" /> Certifications
              </p>
              <p className="text-muted-foreground text-sm whitespace-pre-line">{t.certifications}</p>
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className="surface p-6">
            <p className="font-semibold">Services</p>
            <div className="mt-4 space-y-3">
              {available.map((pkg) => (
                <div key={pkg.id} className="bg-muted/60 flex items-center justify-between rounded-xl p-3.5">
                  <div>
                    <p className="text-sm font-semibold">{pkg.name}</p>
                    <p className="text-muted-foreground text-xs">{pkg.duration_weeks} weeks</p>
                  </div>
                  <p className="font-bold">{formatMoney(pkg.price, pkg.currency)}</p>
                </div>
              ))}
            </div>
          </div>
          <Notice tone="info" title="How payment works">
            Pay your trainer in cash, then submit a confirmation in TrainiFy. Your order is activated once the payment is verified.
          </Notice>
        </div>
      </div>
    </div>
  );
}
