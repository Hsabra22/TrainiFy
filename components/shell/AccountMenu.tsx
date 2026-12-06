"use client";

import Link from "next/link";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useGetProfile } from "@/hooks/queries/profile/useGetProfile";
import { useSignOut } from "@/hooks/mutations/auth/useSignOut";
import type { MeUser } from "@/types/auth.types";
import { ROLE_BASE, ROLE_LABEL } from "./nav.config";

export function AccountMenu({ user }: { user: MeUser }) {
  const { data: profile } = useGetProfile();
  const signOut = useSignOut();
  const name = profile?.full_name || user.fullName || user.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="hover:bg-accent focus-visible:ring-ring/40 flex items-center gap-2.5 rounded-xl p-1 pr-2 transition-colors outline-none focus-visible:ring-[3px]">
        <UserAvatar name={name} path={profile?.avatar_path} className="size-9" />
        <span className="hidden text-left sm:block">
          <span className="block max-w-40 truncate text-sm leading-tight font-semibold">{name}</span>
          <span className="text-muted-foreground block text-xs">{ROLE_LABEL[user.role]}</span>
        </span>
        <ChevronDown className="text-muted-foreground hidden size-4 sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate">{name}</span>
          <span className="text-muted-foreground block truncate text-xs font-normal">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`${ROLE_BASE[user.role]}/settings`}>
            <Settings /> Account settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={signOut.isPending} onSelect={() => signOut.mutate()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
