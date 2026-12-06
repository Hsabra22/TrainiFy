import {
  CalendarDays,
  ClipboardList,
  Dumbbell,
  LayoutDashboard,
  MessageCircle,
  Package,
  Receipt,
  Settings,
  TrendingUp,
  UserRound,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/constants";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "unread";
}

export const NAV: Record<Role, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/program", label: "My program", icon: CalendarDays },
    { href: "/progress", label: "Progress", icon: TrendingUp },
    { href: "/coaches", label: "Coaches", icon: Users },
    { href: "/orders", label: "Orders", icon: Receipt },
    { href: "/messages", label: "Messages", icon: MessageCircle, badge: "unread" },
    { href: "/settings", label: "Settings", icon: Settings },
  ],
  trainer: [
    { href: "/trainer/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/trainer/orders", label: "Requests", icon: ClipboardList },
    { href: "/trainer/clients", label: "Clients", icon: UsersRound },
    { href: "/trainer/programs", label: "Programs", icon: Dumbbell },
    { href: "/trainer/messages", label: "Messages", icon: MessageCircle, badge: "unread" },
    { href: "/trainer/profile", label: "Public profile", icon: UserRound },
    { href: "/trainer/settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders & payments", icon: Receipt },
    { href: "/admin/customers", label: "Customers", icon: UsersRound },
    { href: "/admin/trainers", label: "Trainers", icon: Users },
    { href: "/admin/programs", label: "Programs", icon: Dumbbell },
    { href: "/admin/catalog", label: "Catalog", icon: Package },
    { href: "/admin/messages", label: "Messages", icon: MessageCircle, badge: "unread" },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
};

export const ROLE_LABEL: Record<Role, string> = { customer: "Member", trainer: "Trainer", admin: "Administrator" };

/** Base path for role-specific shared pages (messages, settings, program builder). */
export const ROLE_BASE: Record<Role, string> = { customer: "", trainer: "/trainer", admin: "/admin" };
