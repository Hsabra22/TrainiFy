"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  RefreshCcw,
  Salad,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRoundCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AiDisclaimer } from "@/components/shared/AiDisclaimer";
import { useGetPackages } from "@/hooks/queries/catalog/useGetCatalog";
import { SERVICE_KINDS } from "@/lib/constants";
import { formatMoney } from "@/lib/format";

const STEPS = [
  { icon: ClipboardCheck, title: "Tell us about you", text: "Goal, experience, schedule, equipment, food preferences and any health considerations." },
  { icon: BrainCircuit, title: "Get your month planned", text: "Generate an AI program instantly or order one built by a real trainer — 4 weeks, day by day." },
  { icon: CalendarDays, title: "Follow your calendar", text: "Every day shows its workouts, timings and meals. Tick things off as you go." },
  { icon: RefreshCcw, title: "Check in & renew", text: "Weekly check-ins, trainer feedback and a fresh, progressed program every month." },
];

const FEATURES = [
  { icon: CalendarDays, title: "Month, week & day views", text: "A clear calendar for training, rest and nutrition — always know what's next." },
  { icon: Salad, title: "Nutrition that fits", text: "Meals, portions and macros matched to your goal, diet and allergies." },
  { icon: UserRoundCheck, title: "Real human coaching", text: "Approved trainers review AI plans, build programs and adjust them as you progress." },
  { icon: TrendingUp, title: "Progress you can see", text: "Adherence, weight trends, energy and sleep check-ins in one place." },
  { icon: MessageCircle, title: "Talk to your coach", text: "Message your trainer directly about your program, form or schedule." },
  { icon: ShieldCheck, title: "Safety first", text: "Health flags route plans to a human reviewer. AI never silently changes your program." },
];

export function Home() {
  const { data: packages, isLoading } = useGetPackages();

  return (
    <>
      {/* Hero */}
      <section className="hero-gradient relative overflow-hidden text-white">
        <div className="page-container grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-mint backdrop-blur">
              <Sparkles className="size-3.5" /> AI precision · Human coaching
            </span>
            <h1 className="text-4xl leading-[1.08] font-extrabold sm:text-5xl lg:text-6xl">
              Your monthly fitness program, <span className="text-mint">planned and coached.</span>
            </h1>
            <p className="max-w-xl text-lg text-white/75">
              TrainiFy turns your goals, schedule and food preferences into a 4-week training and nutrition calendar — then real trainers
              keep it working for you, month after month.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild className="bg-mint text-deep hover:bg-white">
                <Link href="/register">
                  Start free with AI <ArrowRight />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white">
                <Link href="/trainers">Meet the trainers</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
              {["4-week day-by-day plans", "Cash payment, verified by us", "Cancel anytime"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="text-mint size-4" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-white/10 shadow-2xl">
              <Image src="/images/trainify8.jpg" alt="A modern TrainiFy partner gym" fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            </div>
            <div className="bg-card text-foreground absolute -bottom-6 -left-4 hidden w-64 rounded-2xl border p-4 shadow-xl sm:block">
              <p className="text-muted-foreground text-xs font-semibold uppercase">Today · Week 2</p>
              <p className="mt-1 font-semibold">Upper body strength</p>
              <div className="mt-3 space-y-2 text-sm">
                {["Bench press · 4×8", "Seated row · 4×10", "Lunch · 640 kcal"].map((row, index) => (
                  <div key={row} className="flex items-center gap-2">
                    <CheckCircle2 className={index < 2 ? "text-primary size-4" : "text-muted-foreground/40 size-4"} /> {row}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="page-container scroll-mt-20 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-primary text-sm font-semibold tracking-wider uppercase">How it works</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">From goal to a full month in minutes</h2>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div key={step.title} className="surface relative p-6">
              <span className="text-muted-foreground/30 absolute top-4 right-5 text-4xl font-black">{index + 1}</span>
              <span className="bg-accent text-primary inline-flex size-12 items-center justify-center rounded-2xl">
                <step.icon className="size-6" />
              </span>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="text-muted-foreground mt-1.5 text-sm">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-card border-y py-20">
        <div className="page-container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-primary text-sm font-semibold tracking-wider uppercase">Everything in one place</p>
            <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Built for consistency, not just a PDF plan</h2>
          </div>
          <div className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="flex gap-4">
                <span className="bg-primary text-primary-foreground inline-flex size-11 shrink-0 items-center justify-center rounded-xl">
                  <feature.icon className="size-5" />
                </span>
                <div>
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="text-muted-foreground mt-1 text-sm">{feature.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="page-container scroll-mt-20 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-primary text-sm font-semibold tracking-wider uppercase">Pricing</p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">Start free. Add a coach when you&apos;re ready.</h2>
          <p className="text-muted-foreground mt-3">Monthly services are paid in cash to your trainer and verified by TrainiFy.</p>
        </div>
        <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
          <div className="surface flex flex-col p-7">
            <p className="font-semibold">AI program</p>
            <p className="mt-3 text-4xl font-extrabold">Free</p>
            <p className="text-muted-foreground mt-2 text-sm">A personalised 4-week AI training and nutrition program.</p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm">
              {["Day-by-day calendar", "Meals & macros", "Progress tracking", "Up to 5 generations per day"].map((item) => (
                <li key={item} className="flex gap-2">
                  <CheckCircle2 className="text-primary size-4 shrink-0" /> {item}
                </li>
              ))}
            </ul>
            <Button variant="outline" className="mt-7" asChild>
              <Link href="/register">Get started</Link>
            </Button>
          </div>
          {isLoading &&
            Array.from({ length: 2 }, (_, index) => <Skeleton key={index} className="h-[26rem] rounded-2xl" />)}
          {packages?.slice(0, 2).map((pkg, index) => (
            <div
              key={pkg.id}
              className={
                index === 1
                  ? "bg-deep text-deep-foreground relative flex flex-col rounded-2xl p-7 shadow-xl"
                  : "surface flex flex-col p-7"
              }
            >
              {index === 1 && (
                <span className="bg-mint text-deep absolute -top-3 right-6 rounded-full px-3 py-1 text-xs font-bold">Most complete</span>
              )}
              <p className="font-semibold">{pkg.name}</p>
              <p className="mt-3 text-4xl font-extrabold">
                {formatMoney(pkg.price, pkg.currency)}
                <span className="text-base font-medium opacity-60"> / {pkg.duration_weeks} weeks</span>
              </p>
              <p className={index === 1 ? "mt-2 text-sm text-white/70" : "text-muted-foreground mt-2 text-sm"}>
                {pkg.description ?? SERVICE_KINDS[pkg.kind as keyof typeof SERVICE_KINDS]}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {(pkg.kind === "trainer_coaching"
                  ? ["Program built by your trainer", "Weekly check-in feedback", "Direct messaging", "Monthly renewal & progression"]
                  : ["Program built by a real trainer", "Reviewed for your health profile", "Calendar & tracking", "Messaging while active"]
                ).map((item) => (
                  <li key={item} className="flex gap-2">
                    <CheckCircle2 className={index === 1 ? "text-mint size-4 shrink-0" : "text-primary size-4 shrink-0"} /> {item}
                  </li>
                ))}
              </ul>
              <Button className={index === 1 ? "bg-mint text-deep hover:bg-white mt-7" : "mt-7"} asChild>
                <Link href="/trainers">Choose a trainer</Link>
              </Button>
            </div>
          ))}
        </div>
        <AiDisclaimer className="mx-auto mt-10 max-w-3xl" />
      </section>

      {/* CTA */}
      <section className="page-container pb-20">
        <div className="hero-gradient flex flex-col items-start gap-6 rounded-3xl p-10 text-white md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Ready for a month that actually fits your life?</h2>
            <p className="mt-2 text-white/75">Create your profile and see your first program today.</p>
          </div>
          <Button size="lg" asChild className="bg-mint text-deep hover:bg-white">
            <Link href="/register">
              Create my program <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
