const numberFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export const formatNumber = (n) => numberFormat.format(n);

export const formatRupiah = (n) => (n < 0 ? "−" : "") + "Rp" + numberFormat.format(Math.abs(n));

// Tanggal dari API tidak membawa zona waktu, jadi dibaca apa adanya sebagai waktu lokal.
export function formatDate(value) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return value.length > 10 ? `${date}, ${value.slice(11, 16).replace(":", ".")}` : date;
}

export function toIsoDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function initials(name) {
  return name.trim().split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}

export const orderNumber = (id) => "#" + String(id).padStart(4, "0");

export const roleLabel = (role) => (role === "ADMIN" ? "Admin" : "Staf");

export const sumBy = (list, pick) => list.reduce((total, item) => total + pick(item), 0);
