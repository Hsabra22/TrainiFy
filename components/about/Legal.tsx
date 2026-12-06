import { SITE } from "@/lib/site";

const PRIVACY = [
  {
    title: "What we collect",
    body: "Account details (name, username, email, phone), your fitness profile (goal, experience, body measurements, schedule, dietary preferences) and, only if you choose to share them, health conditions or injuries. We also store your programs, completions, check-ins, messages and orders.",
  },
  {
    title: "Who can see it",
    body: "You. The trainer you are actively working with (or who is handling your order). TrainiFy administrators for support, payment verification and safety. Health information is never shown publicly or to other customers or trainers.",
  },
  {
    title: "AI processing",
    body: "When you generate or analyse a program, the relevant parts of your fitness profile and program are sent to our AI provider to produce the result. We do not send your name, email or phone number. AI output is validated and stored as a separate record; it never silently overwrites your program.",
  },
  {
    title: "Security",
    body: "Access is enforced in the database with row-level security, sessions use short-lived httpOnly tokens, and every state change (payments, approvals, publishing) is checked on the server.",
  },
  {
    title: "Your choices",
    body: "You can edit your profile at any time and close your account from Settings. Closing your account anonymises your personal data; order and program records are kept in anonymised form for financial and safety records.",
  },
];

const TERMS = [
  {
    title: "Not medical advice",
    body: "TrainiFy provides general fitness and nutrition guidance. It is not a medical service. Consult a qualified professional before starting any program, especially if you have a health condition, injury, are pregnant, or take medication.",
  },
  {
    title: "AI-generated programs",
    body: "AI programs are generated automatically and may contain mistakes. When you report health considerations, an AI program must be reviewed by a trainer before it becomes active.",
  },
  {
    title: "Orders & cash payments",
    body: "Trainer services are paid in cash. You submit a payment confirmation; your order becomes paid only once your trainer or TrainiFy verifies it. Refunds are handled by TrainiFy administrators.",
  },
  {
    title: "Acceptable use",
    body: "Be respectful in messages, keep your account details accurate and do not attempt to access data that isn't yours. We may suspend accounts that break these rules.",
  },
];

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const sections = kind === "privacy" ? PRIVACY : TERMS;
  return (
    <article className="page-container max-w-3xl py-16">
      <p className="text-primary text-sm font-semibold tracking-wider uppercase">Legal</p>
      <h1 className="mt-2 text-4xl font-extrabold">{kind === "privacy" ? "Privacy Policy" : "Terms of Service"}</h1>
      <p className="text-muted-foreground mt-3">Last updated December 2026.</p>
      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold">{section.title}</h2>
            <p className="text-muted-foreground mt-2 leading-relaxed">{section.body}</p>
          </section>
        ))}
        <p className="text-muted-foreground border-t pt-6 text-sm">
          Questions? Contact <a className="text-primary font-semibold" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.
        </p>
      </div>
    </article>
  );
}
