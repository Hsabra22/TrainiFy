import { StoreLayout } from "@/components/layout/StoreLayout";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <StoreLayout>{children}</StoreLayout>;
}
