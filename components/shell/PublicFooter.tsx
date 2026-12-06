import Link from "next/link";
import { Brand } from "@/components/shared/Brand";
import { SITE } from "@/lib/site";

export function PublicFooter() {
  return (
    <footer className="bg-deep text-deep-foreground mt-auto">
      <div className="page-container grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <Brand inverted />
          <p className="max-w-sm text-sm text-white/70">{SITE.tagline}</p>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-white">Product</p>
          <ul className="space-y-2 text-sm text-white/70">
            <li><Link className="hover:text-white" href="/#how-it-works">How it works</Link></li>
            <li><Link className="hover:text-white" href="/trainers">Trainers</Link></li>
            <li><Link className="hover:text-white" href="/#pricing">Pricing</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold text-white">Company</p>
          <ul className="space-y-2 text-sm text-white/70">
            <li><Link className="hover:text-white" href="/about">About</Link></li>
            <li><Link className="hover:text-white" href="/privacy">Privacy</Link></li>
            <li><Link className="hover:text-white" href="/terms">Terms</Link></li>
            <li><a className="hover:text-white" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="page-container py-5 text-xs text-white/50">
          © {new Date().getFullYear()} {SITE.name}. Fitness guidance only — not medical advice.
        </p>
      </div>
    </footer>
  );
}
