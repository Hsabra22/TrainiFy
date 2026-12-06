"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/lib/errors";
import { supabase } from "@/lib/supabase/client";
import { AUTH_LOGOUT_EVENT } from "@/services/auth/auth.service";
import { ThemeProvider } from "./ThemeProvider";

/**
 * Listens for sign-out (from this tab, another tab, or an expired Supabase
 * session) and hard-redirects to /login so no protected UI or cached data survives.
 */
function AuthWatcher() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const leave = () => {
      queryClient.clear();
      if (window.location.pathname !== "/login") window.location.href = "/login";
    };
    window.addEventListener(AUTH_LOGOUT_EVENT, leave);

    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        // Another tab signed out (or the refresh token was revoked): clear the app cookies too.
        void fetch("/api/auth/logout", { method: "POST", credentials: "include" }).finally(() => {
          const protectedArea = /^\/(dashboard|onboarding|program|coaches|orders|progress|messages|settings|trainer|admin)(\/|$)/;
          if (protectedArea.test(window.location.pathname)) leave();
          else queryClient.setQueryData(["me"], null);
        });
      }
    });

    return () => {
      window.removeEventListener(AUTH_LOGOUT_EVENT, leave);
      data.subscription.unsubscribe();
    };
  }, [queryClient]);

  return null;
}

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              if (error instanceof ApiError && error.status < 500) return false;
              return failureCount < 2;
            },
          },
        },
      }),
  );

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={200}>
          <AuthWatcher />
          {children}
          <Toaster position="top-right" richColors closeButton toastOptions={{ duration: 3500 }} />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
