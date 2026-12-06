"use client";

import { useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Package, Pencil, Plus, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/FormField";
import { PageHeader, SectionTitle } from "@/components/shared/PageHeader";
import { ErrorState, LoadingState } from "@/components/shared/States";
import { useGetPackages, useGetSpecialties } from "@/hooks/queries/catalog/useGetCatalog";
import { useSavePackage } from "@/hooks/mutations/catalog/useSavePackage";
import { useSetPackageActive } from "@/hooks/mutations/catalog/useSetPackageActive";
import { useCreateSpecialty } from "@/hooks/mutations/catalog/useCreateSpecialty";
import { useRenameSpecialty } from "@/hooks/mutations/catalog/useRenameSpecialty";
import { SERVICE_KINDS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { packageSchema, type PackageInput, type PackageValues, type ServicePackage } from "@/types/trainer.types";

function PackageDialog({ pkg, trigger }: { pkg?: ServicePackage; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const save = useSavePackage();
  const form = useForm<PackageInput, unknown, PackageValues>({
    resolver: zodResolver(packageSchema),
    values: {
      name: pkg?.name ?? "",
      description: pkg?.description ?? "",
      kind: (pkg?.kind as PackageValues["kind"]) ?? "trainer_coaching",
      price: pkg?.price ?? 0,
      currency: pkg?.currency ?? "USD",
      duration_weeks: pkg?.duration_weeks ?? 4,
      is_active: pkg?.is_active ?? true,
    },
  });
  const { errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{pkg ? "Edit package" : "New package"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={form.handleSubmit((input) => save.mutate({ id: pkg?.id, input }, { onSuccess: () => setOpen(false) }))}>
          <FormField id="pk-name" label="Name" error={errors.name?.message}>
            <Input id="pk-name" {...form.register("name")} />
          </FormField>
          <FormField id="pk-desc" label="Description" error={errors.description?.message}>
            <Textarea id="pk-desc" rows={3} {...form.register("description")} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="pk-kind" label="Type">
              <select id="pk-kind" className="border-input bg-card h-10 w-full rounded-xl border px-3 text-sm" {...form.register("kind")}>
                {Object.entries(SERVICE_KINDS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="pk-weeks" label="Weeks" error={errors.duration_weeks?.message}>
              <Input id="pk-weeks" type="number" min={1} {...form.register("duration_weeks")} />
            </FormField>
            <FormField id="pk-price" label="Price" error={errors.price?.message}>
              <Input id="pk-price" type="number" min={0} step="0.01" {...form.register("price")} />
            </FormField>
            <FormField id="pk-cur" label="Currency" error={errors.currency?.message}>
              <Input id="pk-cur" maxLength={3} {...form.register("currency")} />
            </FormField>
          </div>
          <Controller
            control={form.control}
            name="is_active"
            render={({ field }) => (
              <label className="flex items-center gap-3 text-sm font-medium">
                <Switch checked={field.value} onCheckedChange={field.onChange} /> Visible to customers
              </label>
            )}
          />
          <p className="text-muted-foreground text-xs">Price changes only apply to new orders — existing orders keep the price they were placed at.</p>
          <DialogFooter>
            <Button type="submit" loading={save.isPending}>
              Save package
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SpecialtyRow({ id, name }: { id: number; name: string }) {
  const rename = useRenameSpecialty();
  const [value, setValue] = useState(name);
  return (
    <li className="flex gap-2">
      <Input value={value} onChange={(e) => setValue(e.target.value)} aria-label="Specialty name" />
      <Button variant="outline" disabled={value.trim() === name || value.trim().length < 2} loading={rename.isPending} onClick={() => rename.mutate({ id, name: value })}>
        Save
      </Button>
    </li>
  );
}

export function CatalogAdmin() {
  const packages = useGetPackages(true);
  const specialties = useGetSpecialties();
  const setActive = useSetPackageActive();
  const createSpecialty = useCreateSpecialty();
  const [newSpecialty, setNewSpecialty] = useState("");

  return (
    <div className="space-y-8">
      <PageHeader title="Catalog" description="Service packages customers can order and trainer specialties." />
      <section>
        <SectionTitle
          title="Service packages"
          description="Packages are never deleted (orders reference them) — hide them instead."
          actions={
            <PackageDialog
              trigger={
                <Button>
                  <Plus /> New package
                </Button>
              }
            />
          }
        />
        {packages.isLoading ? (
          <LoadingState />
        ) : packages.isError ? (
          <ErrorState error={packages.error} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {packages.data?.map((pkg) => (
              <div key={pkg.id} className="surface flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="bg-accent text-primary inline-flex size-10 items-center justify-center rounded-xl">
                      <Package className="size-5" />
                    </span>
                    <div>
                      <p className="font-semibold">{pkg.name}</p>
                      <p className="text-muted-foreground text-xs">{SERVICE_KINDS[pkg.kind as keyof typeof SERVICE_KINDS]}</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold">{formatMoney(pkg.price, pkg.currency)}</p>
                </div>
                {pkg.description && <p className="text-muted-foreground text-sm">{pkg.description}</p>}
                <div className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch checked={pkg.is_active} disabled={setActive.isPending} onCheckedChange={(active) => setActive.mutate({ id: pkg.id, active })} />
                    {pkg.is_active ? <Badge variant="success">Visible</Badge> : <Badge variant="muted">Hidden</Badge>}
                  </label>
                  <PackageDialog
                    pkg={pkg}
                    trigger={
                      <Button variant="ghost" size="sm">
                        <Pencil /> Edit
                      </Button>
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="surface max-w-2xl p-5">
        <SectionTitle title="Specialties" description="Trainers pick these for their public profile." />
        <form
          className="mb-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (newSpecialty.trim().length >= 2) createSpecialty.mutate(newSpecialty, { onSuccess: () => setNewSpecialty("") });
          }}
        >
          <div className="relative flex-1">
            <Tag className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
            <Input className="pl-10" placeholder="New specialty" value={newSpecialty} onChange={(e) => setNewSpecialty(e.target.value)} aria-label="New specialty" />
          </div>
          <Button type="submit" loading={createSpecialty.isPending}>
            Add
          </Button>
        </form>
        {specialties.isLoading ? (
          <LoadingState />
        ) : (
          <ul className="space-y-2">
            {specialties.data?.map((s) => (
              <SpecialtyRow key={s.id} id={s.id} name={s.name} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
