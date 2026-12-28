import { useEffect, useState } from "react";
import { api } from "../api";
import { formatDate, formatRupiah, orderNumber } from "../lib/format";
import { checkNumber, hasErrors, required } from "../lib/validation";
import FormDialog from "./FormDialog";
import Photo from "./Photo";
import { Field, SegmentField } from "./ui";

const REASONS = ["Nominal tidak cocok", "Bukti tidak terbaca", "Pembayaran tidak ditemukan"];
const REPAY = "ulang";
const CANCEL = "batal";

const proofPath = (order, proof) => `/api/orders/${order.id}/payment-proofs/${proof.id}`;

// Foto butuh token, jadi diambil lewat api() dan bukan langsung dari <img src>.
function ProofPhoto({ path }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let objectUrl;
    let active = true;
    api(`${path}/photo`, { blob: true }).then(
      (blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      },
      (err) => active && setError(err.message),
    );
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  if (error) return <p className="error">Foto tidak bisa dimuat. {error}</p>;
  if (!url) return <p className="muted">Memuat foto...</p>;
  return <Photo src={url} alt="Foto bukti bayar dari pelanggan" />;
}

export function ViewProofDialog({ order, proof, onClose }) {
  return (
    <FormDialog
      title={`Bukti bayar ${formatRupiah(proof.amount)}`}
      submitLabel="Tutup"
      cancelLabel={null}
      onSubmit={onClose}
      onClose={onClose}
    >
      <ProofPhoto path={proofPath(order, proof)} />
      <small>Dikirim {formatDate(proof.createdAt)}. Ketuk foto untuk memperbesar.</small>
    </FormDialog>
  );
}

export function AcceptProofDialog({ order, proof, onReject, onClose, onSaved }) {
  async function submit(values) {
    const errors = required(values, "amount");
    checkNumber(errors, values, "amount");
    if (!errors.amount && Number(values.amount) > order.remainingAmount) {
      errors.amount = `Melebihi sisa tagihan ${formatRupiah(order.remainingAmount)}.`;
    }
    if (hasErrors(errors)) return errors;

    const amount = Number(values.amount);
    await api(`${proofPath(order, proof)}/accept`, { method: "PUT", body: { amount } });
    onSaved(`Pembayaran ${formatRupiah(amount)} diterima.`);
  }

  return (
    <FormDialog
      title="Periksa bukti bayar"
      submitLabel="Terima"
      extraButton={
        <button type="button" className="button danger" onClick={onReject}>
          Tolak bukti
        </button>
      }
      onSubmit={submit}
      onClose={onClose}
    >
      <ProofPhoto path={proofPath(order, proof)} />
      <small>
        Ketuk foto untuk memperbesar. Pelanggan diminta membayar {formatRupiah(proof.amount)}, bukti dikirim{" "}
        {formatDate(proof.createdAt)}.
      </small>
      <p>
        Sisa tagihan {orderNumber(order.id)}: <b>{formatRupiah(order.remainingAmount)}</b>
      </p>
      <Field
        label="Nominal diterima (Rp)"
        name="amount"
        type="number"
        defaultValue={Math.min(proof.amount, order.remainingAmount)}
      />
    </FormDialog>
  );
}

export function RejectProofDialog({ order, proof, onClose, onSaved }) {
  const canCancel = order.paidAmount === 0 && order.status !== "SELESAI";

  async function submit({ reason, next }) {
    if (!reason) return { reason: "Pilih alasan penolakan." };
    const cancelOrder = next === CANCEL;
    await api(`${proofPath(order, proof)}/reject`, { method: "PUT", body: { reason, cancelOrder } });
    onSaved(`Bukti ditolak. ${cancelOrder ? "Pesanan dibatalkan." : "Kode bayar ulang sudah dibuat."}`);
  }

  return (
    <FormDialog
      title="Tolak bukti bayar"
      submitLabel="Simpan penolakan"
      cancelLabel="Kembali"
      danger
      onSubmit={submit}
      onClose={onClose}
    >
      <SegmentField label="Alasan" name="reason" options={REASONS.map((reason) => [reason, reason])} />
      <SegmentField
        label="Tindak lanjut"
        name="next"
        defaultValue={REPAY}
        options={[[REPAY, "Minta bayar ulang"], ...(canCancel ? [[CANCEL, "Batalkan pesanan"]] : [])]}
      />
    </FormDialog>
  );
}
