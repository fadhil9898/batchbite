import { flushSync } from "react-dom";

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Menjalankan update tampilan dengan peralihan halus kalau browser mendukung.
// Mengembalikan Promise yang selesai setelah peralihannya berakhir.
export function withTransition(update) {
  if (!document.startViewTransition || document.hidden || reducedMotion()) {
    update();
    return Promise.resolve();
  }
  const transition = document.startViewTransition(() => flushSync(update));
  // Peralihan yang disela peralihan berikutnya bukan kesalahan.
  transition.ready.catch(() => {});
  return transition.finished.catch(() => {});
}
