"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/format";
import { publicImageUrl } from "@/lib/supabase/helpers";
import { cn } from "@/lib/utils";

export function UserAvatar({
  name,
  path,
  className,
}: {
  name: string | null | undefined;
  path?: string | null;
  className?: string;
}) {
  const src = publicImageUrl(path);
  return (
    <Avatar className={cn("size-10", className)}>
      {src && <AvatarImage src={src} alt={name ?? "Avatar"} className="object-cover" />}
      <AvatarFallback className="bg-accent text-accent-foreground text-sm font-semibold">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

export function PersonCell({
  name,
  path,
  subtitle,
}: {
  name: string | null | undefined;
  path?: string | null;
  subtitle?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar name={name} path={path} className="size-9" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{name || "Unnamed member"}</p>
        {subtitle && <p className="text-muted-foreground truncate text-xs">{subtitle}</p>}
      </div>
    </div>
  );
}
