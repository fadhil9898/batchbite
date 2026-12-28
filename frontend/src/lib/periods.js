import { toIsoDate } from "./format";

// Periode yang sedang berjalan hari ini, atau periode terbuka terbaru, atau periode terbaru.
// Daftar dari API sudah urut terbaru dulu.
export function currentPeriod(periods) {
  const today = toIsoDate(new Date());
  const open = periods.filter((p) => p.status === "OPEN");
  return open.find((p) => p.openDate <= today && today <= p.closeDate) || open[0] || periods[0];
}
