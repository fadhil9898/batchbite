import { api } from "../api";
import { formatRupiah, orderNumber } from "../lib/format";
import { PAYMENT_METHODS } from "../lib/orders";
import { checkNumber, hasErrors, required } from "../lib/validation";
import FormDialog from "./FormDialog";
import { Field, SegmentField } from "./ui";

export function PaymentDialog({ order, onClose, onSaved }) {
  async function submit(values) {
    const errors = required(values, "amount");
    checkNumber(errors, values, "amount");
    if (!errors.amount && Number(values.amount) > order.remainingAmount) {
      errors.amount = `Melebihi sisa tagihan ${formatRupiah(order.remainingAmount)}.`;
    }
    if (!values.method) errors.method = "Metode wajib dipilih.";
    if (hasErrors(errors)) return errors;

    const amount = Number(values.amount);
    await api(`/api/orders/${order.id}/payments`, {
      method: "POST",
      body: { amount, method: values.method, note: values.note.trim() || null },
    });
    onSaved(`Pembayaran ${formatRupiah(amount)} tercatat.`);
  }

  return (
    <FormDialog title="Catat pembayaran" onSubmit={submit} onClose={onClose}>
      <p>
        {orderNumber(order.id)} · sisa tagihan <b>{formatRupiah(order.remainingAmount)}</b>
      </p>
      <Field label="Nominal (Rp)" name="amount" type="number" defaultValue={order.remainingAmount} />
      <SegmentField label="Metode" name="method" options={Object.entries(PAYMENT_METHODS)} />
      <Field label="Catatan (opsional)" name="note" maxLength={255} />
    </FormDialog>
  );
}

export function CancelPaymentDialog({ order, payment, onClose, onSaved }) {
  async function submit(values) {
    const errors = required(values, "reason");
    if (hasErrors(errors)) return errors;
    await api(`/api/orders/${order.id}/payments/${payment.id}/cancel`, {
      method: "PUT",
      body: { reason: values.reason.trim() },
    });
    onSaved(`Pembayaran ${formatRupiah(payment.amount)} dibatalkan.`);
  }

  return (
    <FormDialog
      title={`Batalkan pembayaran ${formatRupiah(payment.amount)}?`}
      submitLabel="Batalkan pembayaran"
      cancelLabel="Kembali"
      danger
      onSubmit={submit}
      onClose={onClose}
    >
      <p>Sisa tagihan bertambah lagi. Pembayaran ini tetap terlihat di riwayat dan tidak bisa dipulihkan.</p>
      <Field label="Alasan" name="reason" maxLength={255} />
    </FormDialog>
  );
}
