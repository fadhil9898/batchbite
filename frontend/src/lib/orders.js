export const PAYMENT_STATUS = {
  BELUM_BAYAR: { label: "Belum bayar", tone: "red" },
  SEBAGIAN: { label: "Dibayar sebagian", tone: "amber" },
  LUNAS: { label: "Lunas", tone: "ok" },
};

// Label bayar yang ditampilkan ke Admin dan Staf: status dari API ditambah keadaan bukti dari pelanggan.
export const PAYMENT_LABELS = {
  MENUNGGU_VERIFIKASI: { label: "Menunggu verifikasi", tone: "amber" },
  BUKTI_DITOLAK: { label: "Bukti ditolak", tone: "red" },
  ...PAYMENT_STATUS,
};

export const pendingProof = (order) => order.proofs.find((proof) => proof.status === "MENUNGGU");

// Bukti terakhir ditolak dan belum ada pembayaran lain sesudahnya.
export function rejectedProof(order) {
  const last = order.proofs.at(-1);
  if (last?.status !== "DITOLAK") return undefined;
  return order.payments.some((p) => p.active && p.paidAt > last.reviewedAt) ? undefined : last;
}

// Staf baru boleh memulai produksi setelah Admin menerima bukti bayar dan uangnya masih tercatat.
export const isApproved = (order) =>
  order.paidAmount > 0 && order.proofs.some((proof) => proof.status === "DITERIMA");

export function paymentState(order) {
  if (order.paymentStatus === "LUNAS") return "LUNAS";
  if (pendingProof(order)) return "MENUNGGU_VERIFIKASI";
  if (rejectedProof(order)) return "BUKTI_DITOLAK";
  return order.paymentStatus;
}

export const ORDER_STATUS = {
  BARU: { label: "Baru", tone: "" },
  DIPRODUKSI: { label: "Diproduksi", tone: "amber" },
  SELESAI: { label: "Selesai", tone: "ok" },
  DIBATALKAN: { label: "Dibatalkan", tone: "red" },
};

export const PROOF_STATUS = {
  MENUNGGU: { label: "Menunggu", tone: "amber" },
  DITERIMA: { label: "Diterima", tone: "ok" },
  DITOLAK: { label: "Ditolak", tone: "red" },
};

export const PAYMENT_METHODS = { TUNAI: "Tunai", TRANSFER: "Transfer", QRIS: "QRIS" };

export const toOptions = (labels) => Object.entries(labels).map(([value, { label }]) => [value, label]);

export const isCancelled = (order) => order.status === "DIBATALKAN";

// Backend tetap mengirim sisa tagihan untuk pesanan batal, padahal itu bukan piutang.
export const outstanding = (order) => (isCancelled(order) ? 0 : order.remainingAmount);
