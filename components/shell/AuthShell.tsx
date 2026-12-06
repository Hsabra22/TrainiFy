import Image from "next/image";
import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Brand } from "@/components/shared/Brand";

const POINTS = [
  "A 4-week training & nutrition calendar built around your schedule",
  "Real trainers review, adjust and renew your program every month",
  "Track workouts, meals and check-ins — see your progress clearly",
];

/** Split layout for sign-in / sign-up pages. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Brand />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/images/trainify8.jpg" alt="" fill priority sizes="50vw" className="object-cover" />
        <div className="from-deep/95 via-deep/70 absolute inset-0 bg-linear-to-t to-transparent" />
        <div className="absolute inset-x-0 bottom-0 space-y-5 p-12 text-white">
          <p className="text-mint text-sm font-semibold tracking-wider uppercase">AI precision · Human coaching</p>
          <h2 className="max-w-lg text-3xl leading-tight font-bold">Your monthly program, planned day by day and coached by real people.</h2>
          <ul className="space-y-2.5">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-white/85">
                <CheckCircle2 className="text-mint mt-0.5 size-4 shrink-0" /> {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
