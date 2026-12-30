import { reducedMotion } from "./motion";

// Satu penggerak untuk semua gambar latar, supaya naga, awan, dan daun berpindah di saat yang sama.
// Dengan begitu panel kaca di atasnya cukup dihitung ulang sekali tiap gambar.
const FRAME_MS = 1000 / 30;
const listeners = new Set();
let request = 0;
let last = 0;

function tick(now) {
  request = requestAnimationFrame(tick);
  if (now - last < FRAME_MS - 2) return;
  last = now;
  listeners.forEach((draw) => draw(now / 1000));
}

function refresh() {
  cancelAnimationFrame(request);
  request = 0;
  if (listeners.size > 0 && !reducedMotion()) request = requestAnimationFrame(tick);
}

window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", refresh);

// draw menerima waktu dalam detik. Mengembalikan fungsi untuk berhenti.
export function onFrame(draw) {
  listeners.add(draw);
  if (!request) refresh();
  return () => {
    listeners.delete(draw);
    if (listeners.size === 0) refresh();
  };
}
