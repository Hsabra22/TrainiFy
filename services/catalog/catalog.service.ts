import { supabase, type Db } from "@/lib/supabase/client";
import { check, unwrap } from "@/lib/supabase/helpers";
import type { PackageValues, ServicePackage, Specialty } from "@/types/trainer.types";

export async function listSpecialties(db: Db = supabase): Promise<Specialty[]> {
  return unwrap(await db.from("specialties").select("*").order("name"));
}

export async function createSpecialty(name: string, db: Db = supabase): Promise<void> {
  check(await db.from("specialties").insert({ name: name.trim() }));
}

export async function renameSpecialty(id: number, name: string, db: Db = supabase): Promise<void> {
  check(await db.from("specialties").update({ name: name.trim() }).eq("id", id));
}

/** Active platform packages (visible to everyone) or every package for admins. */
export async function listPackages(options: { includeInactive?: boolean } = {}, db: Db = supabase): Promise<ServicePackage[]> {
  let query = db.from("service_packages").select("*").order("price");
  if (!options.includeInactive) query = query.eq("is_active", true);
  return unwrap(await query);
}

function packageFields(input: PackageValues) {
  return {
    name: input.name,
    description: input.description,
    kind: input.kind,
    price: input.price,
    currency: input.currency,
    duration_weeks: input.duration_weeks,
    is_active: input.is_active,
  };
}

export async function createPackage(input: PackageValues, db: Db = supabase): Promise<void> {
  check(await db.from("service_packages").insert({ ...packageFields(input), trainer_id: null }));
}

export async function updatePackage(id: string, input: PackageValues, db: Db = supabase): Promise<void> {
  check(await db.from("service_packages").update(packageFields(input)).eq("id", id));
}

/** Packages are never deleted (orders reference them); they are switched off instead. */
export async function setPackageActive(id: string, active: boolean, db: Db = supabase): Promise<void> {
  check(await db.from("service_packages").update({ is_active: active }).eq("id", id));
}
