"use client";

import React, { Suspense, createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "internyra-theme";

interface ThemeContextValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (pref: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  preference: "light",
  resolved: "light",
  setPreference: () => {},
});

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "light";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") return raw;
  } catch {}
  return "light";
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyRootTheme(resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (resolved === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  }
}

function ThemeRouteObserver({ onLandingChange }: { onLandingChange: (isLanding: boolean) => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onLandingChange(pathname === "/");
  }, [pathname, onLandingChange]);
  return null;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isLanding, setIsLanding] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.location.pathname === "/" : false
  );
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemTheme(mq.matches ? "dark" : "light");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const resolved: ResolvedTheme = isLanding
    ? "light"
    : preference === "system"
      ? systemTheme
      : preference;

  useEffect(() => {
    applyRootTheme(resolved);
  }, [resolved]);

  const setPreference = useCallback((pref: ThemePreference) => {
    setPreferenceState(pref);
    try {
      window.localStorage.setItem(STORAGE_KEY, pref);
    } catch {}
  }, []);

  return (
    <ThemeContext.Provider value={{ preference, resolved, setPreference }}>
      <Suspense fallback={null}>
        <ThemeRouteObserver onLandingChange={setIsLanding} />
      </Suspense>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
