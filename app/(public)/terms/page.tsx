import type { Metadata } from "next";
import { LegalPage } from "@/components/about/Legal";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
