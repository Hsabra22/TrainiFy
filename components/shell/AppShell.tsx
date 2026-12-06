"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Brand } from "@/components/shared/Brand";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LoadingState } from "@/components/shared/States";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetUnreadCount } from "@/hooks/queries/message/useGetMessages";
import { useSignOut } from "@/hooks/mutations/auth/useSignOut";
import { ROLE_HOME, type Role } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./AccountMenu";
import { NAV, ROLE_LABEL } from "./nav.config";

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: unread = 0 } = useGetUnreadCount();
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {NAV[role].map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <item.icon className={cn("size-[1.15rem]", active ? "text-primary" : "text-muted-foreground group-hover:text-primary")} />
            <span className="flex-1">{item.label}</span>
            {item.badge === "unread" && unread > 0 && (
              <span className="bg-primary text-primary-foreground min-w-5 rounded-full px-1.5 py-0.5 text-center text-[0.7rem] font-bold">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarContent({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const signOut = useSignOut();
  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-1">
        <Brand href={ROLE_HOME[role]} />
        <p className="text-muted-foreground mt-2 text-xs font-semibold tracking-wider uppercase">{ROLE_LABEL[role]} area</p>
      </div>
      <div className="flex-1 overflow-y-auto">
        <NavLinks role={role} onNavigate={onNavigate} />
      </div>
      <Button
        variant="ghost"
        className="text-muted-foreground hover:text-destructive hover:bg-destructive-soft justify-start"
        onClick={() => signOut.mutate()}
        loading={signOut.isPending}
      >
        {!signOut.isPending && <LogOut />} Sign out
      </Button>
    </div>
  );
}

/** Authenticated layout for every role: sidebar, top bar, consistent sign-out. */
export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const { data: user, isLoading, isError, refetch } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (isLoading || isError) return;
    if (!user) window.location.href = `/login?from=${encodeURIComponent(window.location.pathname)}`;
    else if (user.role !== role) window.location.href = ROLE_HOME[user.role];
  }, [user, isLoading, isError, role]);

  if (isError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="font-semibold">We couldn&apos;t reach TrainiFy.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (isLoading || !user || user.role !== role) {
    return <LoadingState className="min-h-dvh" label="Loading your workspace…" />;
  }

  return (
    <div className="flex min-h-dvh">
      <aside className="bg-sidebar border-sidebar-border sticky top-0 hidden h-dvh w-64 shrink-0 border-r lg:block">
        <SidebarContent role={role} />
      </aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="bg-sidebar w-72 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent role={role} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/85 sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu />
          </Button>
          <div className="lg:hidden">
            <Brand href={ROLE_HOME[role]} className="[&>span:last-child]:hidden sm:[&>span:last-child]:inline" />
          </div>
          <div className="flex-1" />
          <ThemeToggle />
          <AccountMenu user={user} />
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
