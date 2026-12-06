import Image from "next/image";
import Link from "next/link";
import { BrainCircuit, HeartHandshake, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const VALUES = [
  {
    icon: BrainCircuit,
    title: "AI where it helps",
    text: "AI drafts structured programs in seconds and analyses your progress — but it never silently changes your plan.",
  },
  {
    icon: HeartHandshake,
    title: "Humans where it matters",
    text: "Approved trainers review, build and adjust programs, answer your questions and keep you accountable.",
  },
  {
    icon: ShieldCheck,
    title: "Safety & privacy by default",
    text: "Health information is only visible to you, your coach and administrators. Health flags always trigger human review.",
  },
];

export function About() {
  return (
    <div>
      <section className="page-container grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
        <div className="space-y-5">
          <p className="text-primary text-sm font-semibold tracking-wider uppercase">About TrainiFy</p>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Coaching that combines AI precision with real trainers.</h1>
          <p className="text-muted-foreground text-lg">
            Most people don&apos;t fail because of a bad plan — they fail because the plan doesn&apos;t fit their week, their food or their
            progress. TrainiFy builds a monthly calendar around your life and keeps it evolving with a coach in the loop.
          </p>
          <div className="flex gap-3">
            <Button asChild size="lg">
              <Link href="/register">Get started</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/trainers">Our trainers</Link>
            </Button>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl">
          <Image src="/images/trainify5.jpg" alt="Training session" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </section>
      <section className="bg-card border-y py-16">
        <div className="page-container grid gap-6 md:grid-cols-3">
          {VALUES.map((value) => (
            <div key={value.title} className="space-y-3">
              <span className="bg-accent text-primary inline-flex size-12 items-center justify-center rounded-2xl">
                <value.icon className="size-6" />
              </span>
              <h2 className="text-lg font-semibold">{value.title}</h2>
              <p className="text-muted-foreground text-sm">{value.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
