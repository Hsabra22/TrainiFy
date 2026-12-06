import type { Metadata } from "next";
import { Onboarding } from "@/components/customer/Onboarding";

export const metadata: Metadata = { title: "Your fitness profile" };

export default function OnboardingPage() {
  return <Onboarding />;
}
