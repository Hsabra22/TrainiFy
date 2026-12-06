"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { ChipToggleGroup } from "@/components/shared/Segmented";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useGetApprovedTrainers } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetSpecialties } from "@/hooks/queries/catalog/useGetCatalog";
import type { Specialty, TrainerWithProfile } from "@/types/trainer.types";

export function TrainerCard({ trainer, href, specialties }: { trainer: TrainerWithProfile; href: string; specialties: Specialty[] }) {
  const names = trainer.specialty_ids.map((id) => specialties.find((s) => s.id === id)?.name).filter(Boolean) as string[];
  return (
    <Link href={href} className="surface group flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-center gap-4">
        <UserAvatar name={trainer.profile.full_name} path={trainer.profile.avatar_path} className="size-14" />
        <div className="min-w-0">
          <p className="group-hover:text-primary truncate font-semibold transition-colors">{trainer.profile.full_name ?? "Trainer"}</p>
          <p className="text-muted-foreground flex items-center gap-1 text-sm">
            <Award className="size-3.5" /> {trainer.years_experience ?? 0} years experience
          </p>
        </div>
      </div>
      <p className="text-muted-foreground mt-4 line-clamp-2 min-h-10 text-sm">{trainer.headline || trainer.bio || "Certified TrainiFy coach."}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {names.slice(0, 3).map((name) => (
          <Badge key={name} variant="soft">
            {name}
          </Badge>
        ))}
        {names.length > 3 && <Badge variant="muted">+{names.length - 3}</Badge>}
      </div>
    </Link>
  );
}

export function TrainerDirectory({ basePath }: { basePath: string }) {
  const trainers = useGetApprovedTrainers();
  const { data: specialties = [] } = useGetSpecialties();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<number[]>([]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (trainers.data ?? []).filter((trainer) => {
      const matchesText =
        !term ||
        [trainer.profile.full_name, trainer.headline, trainer.bio].some((value) => value?.toLowerCase().includes(term));
      const matchesSpecialty = !selected.length || selected.some((id) => trainer.specialty_ids.includes(id));
      return matchesText && matchesSpecialty;
    });
  }, [trainers.data, search, selected]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or focus…"
            className="pl-10"
            aria-label="Search trainers"
          />
        </div>
        {specialties.length > 0 && (
          <ChipToggleGroup
            ariaLabel="Filter by specialty"
            value={selected}
            onChange={setSelected}
            options={specialties.map((s) => ({ value: s.id, label: s.name }))}
          />
        )}
      </div>

      {trainers.isError ? (
        <ErrorState error={trainers.error} onRetry={() => trainers.refetch()} />
      ) : trainers.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="No trainers match" description="Try a different search or clear the filters." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((trainer) => (
            <TrainerCard key={trainer.profile_id} trainer={trainer} href={`${basePath}/${trainer.profile_id}`} specialties={specialties} />
          ))}
        </div>
      )}
    </div>
  );
}
