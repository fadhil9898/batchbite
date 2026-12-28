import { api } from "../api";
import { orderNumber } from "../lib/format";
import FormDialog from "./FormDialog";

// Perpindahan status di API hanya satu arah, jadi semuanya dikonfirmasi dulu.
const CHANGES = {
  DIPRODUKSI: {
    action: "Mulai produksi",
    description: "Setelah ini isi pesanan tidak bisa diubah, dan status tidak bisa kembali ke Baru.",
    done: "mulai diproduksi",
  },
  SELESAI: {
    action: "Tandai selesai",
    description: "Status Selesai tidak bisa diubah lagi. Sisa tagihan tetap bisa dilunasi.",
    done: "selesai",
  },
  DIBATALKAN: {
    action: "Batalkan pesanan",
    description: "Pesanan tidak lagi dihitung dalam produksi dan piutang, dan tidak bisa diaktifkan kembali.",
    done: "dibatalkan",
  },
};

export default function OrderStatusDialog({ order, status, onClose, onSaved }) {
  const { action, description, done } = CHANGES[status];

  async function submit() {
    await api(`/api/orders/${order.id}/status`, { method: "PUT", body: { status } });
    onSaved(`Pesanan ${orderNumber(order.id)} ${done}.`);
  }

  return (
    <FormDialog
      title={`${action} ${orderNumber(order.id)}?`}
      submitLabel={action}
      cancelLabel="Kembali"
      danger={status === "DIBATALKAN"}
      onSubmit={submit}
      onClose={onClose}
    >
      <p>{description}</p>
    </FormDialog>
  );
}
