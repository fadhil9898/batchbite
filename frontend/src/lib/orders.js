export const PAYMENT_STATUS = {
  BELUM_BAYAR: { label: "Belum bayar", tone: "red" },
  SEBAGIAN: { label: "Dibayar sebagian", tone: "amber" },
  LUNAS: { label: "Lunas", tone: "ok" },
};

export const ORDER_STATUS = {
  BARU: { label: "Baru", tone: "" },
  DIPRODUKSI: { label: "Diproduksi", tone: "amber" },
  SELESAI: { label: "Selesai", tone: "ok" },
  DIBATALKAN: { label: "Dibatalkan", tone: "red" },
};

export const PAYMENT_METHODS = { TUNAI: "Tunai", TRANSFER: "Transfer", QRIS: "QRIS" };

export const toOptions = (labels) => Object.entries(labels).map(([value, { label }]) => [value, label]);

export const isCancelled = (order) => order.status === "DIBATALKAN";

// Backend tetap mengirim sisa tagihan untuk pesanan batal, padahal itu bukan piutang.
export const outstanding = (order) => (isCancelled(order) ? 0 : order.remainingAmount);
