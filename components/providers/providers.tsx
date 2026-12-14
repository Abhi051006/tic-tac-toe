"use client";

import { useEffect } from "react";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { AppDataProvider, useAppData } from "./app-data-provider";
import { RegisterServiceWorker } from "@/components/pwa/register-service-worker";
import { AuthProvider } from "./auth-provider";

function ThemeSync() {
  const { settings } = useAppData();
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(settings.theme);
  }, [setTheme, settings.theme]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <AuthProvider>
        <AppDataProvider>
          <ThemeSync />
          <RegisterServiceWorker />
          {children}
          <Toaster richColors position="top-right" />
        </AppDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
