import type { Metadata } from "next";
import { CustomerDashboard } from "@/components/customer/CustomerDashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <CustomerDashboard />;
}
