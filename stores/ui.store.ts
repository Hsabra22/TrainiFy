"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CalendarView = "month" | "week" | "day";

interface UiState {
  calendarView: CalendarView;
  setCalendarView: (view: CalendarView) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

/** UI-only preferences (server data lives in TanStack Query). */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      calendarView: "month",
      setCalendarView: (calendarView) => set({ calendarView }),
      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    { name: "trainify-ui" },
  ),
);
