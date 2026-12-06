import { AppShell } from "@/components/shell/AppShell";
import { CustomerGate } from "@/components/customer/CustomerGate";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="customer">
      <CustomerGate>{children}</CustomerGate>
    </AppShell>
  );
}
