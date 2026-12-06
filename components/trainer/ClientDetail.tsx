"use client";

import Link from "next/link";
import { Dumbbell, HeartPulse, MessageCircle, Plus, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Notice } from "@/components/shared/AiDisclaimer";
import { CreateProgramDialog } from "@/components/program/ProgramDialogs";
import { ProgressPanel } from "@/components/progress/ProgressView";
import { useGetCustomerOverview } from "@/hooks/queries/customer/useGetCustomers";
import { useGetPrograms } from "@/hooks/queries/program/useGetPrograms";
import { useGetMyClients } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetOrders } from "@/hooks/queries/order/useGetOrders";
import { useEndCoaching } from "@/hooks/mutations/trainer/useEndCoaching";
import { DIETARY_PREFERENCES, EXPERIENCE_LEVELS, GENDERS, GOALS, TRAINING_LOCATIONS, TRAINING_TIMES, type Role } from "@/lib/constants";
import { formatDate, formatMoney, formatNumber, orderRef } from "@/lib/format";

function label<T extends Record<string, string>>(map: T, key: string | null | undefined) {
  return key ? (map[key as keyof T] ?? key) : "—";
}

/** A customer as seen by their coach or an admin: profile, programs, progress, orders. */
export function ClientDetail({ customerId, role }: { customerId: string; role: Extract<Role, "trainer" | "admin"> }) {
  const base = role === "trainer" ? "/trainer" : "/admin";
  const overview = useGetCustomerOverview(customerId);
  const programs = useGetPrograms({ customerId });
  const { data: orders = [] } = useGetOrders({ customerId });
  const { data: clients = [] } = useGetMyClients();
  const endCoaching = useEndCoaching();
  const relationship = role === "trainer" ? clients.find((c) => c.customer_id === customerId && c.status === "active") : undefined;

  if (overview.isLoading) return <PageSkeleton />;
  if (overview.isError || !overview.data) return <ErrorState error={overview.error ?? "Client not found."} onRetry={() => overview.refetch()} />;

  const { profile, fitness } = overview.data;
  const name = profile.full_name ?? "Client";
  const canCreate = role === "admin" || Boolean(relationship);

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: role === "trainer" ? "/trainer/clients" : "/admin/customers", label: role === "trainer" ? "Clients" : "Customers" }}
        title={
          <span className="flex items-center gap-3">
            <UserAvatar name={name} path={profile.avatar_path} className="size-12" /> {name}
          </span>
        }
        description={`${profile.email ?? ""}${profile.phone ? ` · ${profile.phone}` : ""} · member since ${formatDate(profile.created_at)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={`${base}/messages?with=${customerId}`}>
                <MessageCircle /> Message
              </Link>
            </Button>
            {canCreate && (
              <CreateProgramDialog
                customerId={customerId}
                customerName={name}
                basePath={`${base}/programs`}
                trigger={
                  <Button>
                    <Plus /> New program
                  </Button>
                }
              />
            )}
            {relationship && (
              <ConfirmDialog
                title={`End coaching with ${name}?`}
                description="You'll lose edit access to their programs. Their history stays intact."
                confirmLabel="End coaching"
                destructive
                onConfirm={() => endCoaching.mutateAsync(relationship.id)}
                trigger={
                  <Button variant="ghost" className="text-destructive">
                    <UserX /> End coaching
                  </Button>
                }
              />
            )}
          </>
        }
      />
      {!profile.is_active && <Notice tone="destructive">This account is deactivated.</Notice>}
      {role === "trainer" && !relationship && (
        <Notice tone="info">This customer has an open request with you. Accept it from Requests to start coaching.</Notice>
      )}

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="programs">Programs</TabsTrigger>
          <TabsTrigger value="progress">Progress</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          {!fitness ? (
            <EmptyState title="No fitness profile yet" description="The customer hasn't completed onboarding." />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="surface p-5">
                <h2 className="mb-4 font-semibold">Goal & body</h2>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  {[
                    ["Goal", label(GOALS, fitness.goal)],
                    ["Experience", label(EXPERIENCE_LEVELS, fitness.experience_level)],
                    ["Age", fitness.age ?? "—"],
                    ["Gender", label(GENDERS, fitness.gender)],
                    ["Weight", formatNumber(fitness.weight_kg, " kg")],
                    ["Height", formatNumber(fitness.height_cm, " cm")],
                  ].map(([k, v]) => (
                    <div key={String(k)}>
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section className="surface p-5">
                <h2 className="mb-4 font-semibold">Schedule & nutrition</h2>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Training days</dt>
                    <dd className="mt-1 flex flex-wrap gap-1">
                      {fitness.available_days.map((d) => (
                        <Badge key={d} variant="soft">
                          {d.slice(0, 3)}
                        </Badge>
                      ))}
                    </dd>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="text-muted-foreground">Session</dt>
                      <dd className="font-semibold">
                        {fitness.session_minutes} min · {label(TRAINING_TIMES, fitness.preferred_training_time)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Location</dt>
                      <dd className="font-semibold">{label(TRAINING_LOCATIONS, fitness.training_location)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Diet</dt>
                      <dd className="font-semibold">
                        {label(DIETARY_PREFERENCES, fitness.dietary_preference)} · {fitness.meals_per_day} meals
                      </dd>
                    </div>
                  </div>
                  {fitness.equipment && (
                    <div>
                      <dt className="text-muted-foreground">Equipment</dt>
                      <dd>{fitness.equipment}</dd>
                    </div>
                  )}
                  {fitness.training_preferences && (
                    <div>
                      <dt className="text-muted-foreground">Preferences</dt>
                      <dd>{fitness.training_preferences}</dd>
                    </div>
                  )}
                  {fitness.dietary_restrictions && (
                    <div>
                      <dt className="text-muted-foreground">Allergies / avoid</dt>
                      <dd>{fitness.dietary_restrictions}</dd>
                    </div>
                  )}
                </dl>
              </section>
              {fitness.health_conditions && (
                <section className="bg-warning-soft text-warning flex gap-3 rounded-2xl p-5 lg:col-span-2">
                  <HeartPulse className="mt-0.5 size-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Health considerations (confidential)</p>
                    <p className="mt-1 text-sm whitespace-pre-line">{fitness.health_conditions}</p>
                  </div>
                </section>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="programs">
          {programs.isLoading ? (
            <PageSkeleton />
          ) : (programs.data ?? []).length === 0 ? (
            <EmptyState icon={Dumbbell} title="No programs yet" description={canCreate ? "Create the first program for this client." : undefined} />
          ) : (
            <div className="space-y-3">
              {programs.data?.map((p) => (
                <Link key={p.id} href={`${base}/programs/${p.id}`} className="surface hover:border-primary/40 flex flex-wrap items-center justify-between gap-3 p-4 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">v{p.version}</Badge>
                      <StatusBadge kind="program" status={p.status} />
                      <Badge variant="muted">{p.source === "ai" ? "AI" : "Trainer"}</Badge>
                    </div>
                    <p className="mt-1.5 font-semibold">{p.title}</p>
                    <p className="text-muted-foreground text-sm">
                      {formatDate(p.start_date)} – {formatDate(p.end_date)}
                    </p>
                  </div>
                  <span className="text-primary text-sm font-semibold">Open →</span>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="progress">
          <ProgressPanel customerId={customerId} mode="coach" />
        </TabsContent>

        <TabsContent value="orders">
          {orders.length === 0 ? (
            <EmptyState title="No orders" />
          ) : (
            <div className="space-y-3">
              {orders.map((o) => (
                <Link key={o.id} href={`${base}/orders/${o.id}`} className="surface hover:border-primary/40 flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">
                      {orderRef(o.order_number)} · {o.service_name}
                    </p>
                    <p className="text-muted-foreground text-sm">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge kind="payment" status={o.payment_status} />
                    <StatusBadge kind="order" status={o.status} />
                    <span className="font-semibold">{formatMoney(o.price, o.currency)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
