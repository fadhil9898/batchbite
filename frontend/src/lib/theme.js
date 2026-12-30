import { useSyncExternalStore } from "react";
import { withTransition } from "./motion";

const KEY = "batchbite-tema";
const root = document.documentElement;
const listeners = new Set();

// "light", "dark", atau "" untuk mengikuti perangkat.
const current = () => root.dataset.theme || "";

function apply(theme) {
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
}

// Dipanggil sekali sebelum halaman digambar, supaya warnanya tidak berkedip.
export function loadTheme() {
  const saved = localStorage.getItem(KEY);
  if (saved === "light" || saved === "dark") apply(saved);
}

export async function setTheme(theme) {
  if (theme) localStorage.setItem(KEY, theme);
  else localStorage.removeItem(KEY);

  root.toggleAttribute("data-switching-theme", true);
  await withTransition(() => {
    apply(theme);
    listeners.forEach((listener) => listener());
  });
  root.toggleAttribute("data-switching-theme", false);
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useTheme = () => useSyncExternalStore(subscribe, current);
