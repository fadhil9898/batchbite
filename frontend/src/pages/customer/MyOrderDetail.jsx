import { useState } from "react";
import { api, sendProof } from "../../api";
import FormDialog from "../../components/FormDialog";
import ProofPhoto from "../../components/ProofPhoto";
import { Card, Empty, Field, Loadable, Tag } from "../../components/ui";
import { useSession } from "../../lib/contexts";
import { formatDate, formatRupiah, orderNumber } from "../../lib/format";
import {
  isCancelled,
  ORDER_STATUS,
  outstanding,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  paymentState,
  PROOF_STATUS,
} from "../../lib/orders";
import { ORDER_REFRESH, useApi } from "../../lib/useApi";
import { checkNumber, hasErrors, required } from "../../lib/validation";
import { CustomerForm, CustomerPage, PhotoField, Qris } from "./parts";

function PaymentForm({ order, onSent, onFailed }) {
  const [amount, setAmount] = useState(String(order.remainingAmount));
  const [photo, setPhoto] = useState(null);
  const half = Math.ceil(order.remainingAmount / 2);

  async function submit(values) {
    const errors = required(values, "amount");
    checkNumber(errors, values, "amount");
    if (!errors.amount && Number(values.amount) > order.remainingAmount) {
      errors.amount = `Melebihi sisa tagihan ${formatRupiah(order.remainingAmount)}.`;
    }
    if (!photo) errors.photo = "Unggah foto bukti bayar.";
    if (hasErrors(errors)) return errors;

    try {
      await sendProof(order.id, { amount: values.amount, note: values.note.trim() }, photo.blob);
    } catch (error) {
      // Mungkin pesanannya baru saja dibatalkan atau dilunasi, jadi tampilkan keadaan terbarunya.
      if (error.status === 400) onFailed();
      throw error;
    }
    onSent();
  }

  return (
    <CustomerForm submitLabel="Kirim bukti bayar" onSubmit={submit}>
      <Card title="Bayar pesanan">
        <Field
          label="Nominal yang dibayar (Rp)"
          name="amount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <div className="row">
          <button type="button" className="button small" onClick={() => setAmount(String(order.remainingAmount))}>
            Bayar lunas
          </button>
          {order.paidAmount === 0 && (
            <button type="button" className="button small" onClick={() => setAmount(String(half))}>
              Uang muka 50%
            </button>
          )}
        </div>
        {Number(amount) > 0 && <Qris amount={Number(amount)} />}
        <PhotoField photo={photo} onChange={setPhoto} />
        <Field label="Catatan (opsional)" name="note" maxLength={255} />
      </Card>
    </CustomerForm>
  );
}

function CancelDialog({ order, onClose, onSaved }) {
  async function submit() {
    await api(`/api/me/orders/${order.id}/cancel`, { method: "PUT" });
    onSaved(`Pesanan ${orderNumber(order.id)} dibatalkan.`);
  }

  return (
    <FormDialog
      title={`Batalkan pesanan ${orderNumber(order.id)}?`}
      submitLabel="Batalkan pesanan"
      cancelLabel="Kembali"
      danger
      onSubmit={submit}
      onClose={onClose}
    >
      <p>Pesanan yang sudah dibatalkan tidak bisa diaktifkan lagi.</p>
    </FormDialog>
  );
}

function ProofDialog({ proof, onClose }) {
  return (
    <FormDialog
      title={`Bukti bayar ${formatRupiah(proof.amount)}`}
      submitLabel="Tutup"
      cancelLabel={null}
      onSubmit={onClose}
      onClose={onClose}
    >
      <ProofPhoto path={`/api/me/proofs/${proof.id}/image`} />
      <small>Dikirim {formatDate(proof.createdAt)}. Ketuk foto untuk memperbesar.</small>
    </FormDialog>
  );
}

function CancelledNotice({ proofs }) {
  const reason = proofs[0]?.rejectReason;
  return (
    <div className="notice red" role="status">
      <b>Pesanan ini sudah dibatalkan.</b> Anda tidak perlu membayar.
      {reason && ` Bukti bayar terakhir ditolak: ${reason}.`} Kalau uang sudah terkirim atau ada pertanyaan, hubungi
      Cireng 94 Naga.
    </div>
  );
}

function Summary({ order }) {
  const payment = PAYMENT_LABELS[paymentState(order)];
  const status = ORDER_STATUS[order.status];
  return (
    <Card>
      <div className="row">
        <Tag tone={status.tone}>{status.label}</Tag>
        {!isCancelled(order) && <Tag tone={payment.tone}>{payment.label}</Tag>}
      </div>
      <div>
        {order.items.map((item) => (
          <div className="item" key={item.productId}>
            <span className="item-main">
              <b>{item.productName}</b>
              <small>
                {item.quantity} {item.unit} × {formatRupiah(item.unitPrice)}
              </small>
            </span>
            <b>{formatRupiah(item.subtotal)}</b>
          </div>
        ))}
      </div>
      {order.note && <p className="muted">Catatan: {order.note}</p>}
      <div className="row between">
        <span>Total</span>
        <b>{formatRupiah(order.totalAmount)}</b>
      </div>
      {!isCancelled(order) && (
        <>
          <div className="row between">
            <span>Sudah dibayar</span>
            <b>{formatRupiah(order.paidAmount)}</b>
          </div>
          <div className="row between">
            <h2>Sisa tagihan</h2>
            <h2>{formatRupiah(order.remainingAmount)}</h2>
          </div>
        </>
      )}
    </Card>
  );
}

// Bukti yang diterima tercatat juga sebagai pembayaran, jadi yang ditampilkan di sini hanya
// pembayaran yang masih berlaku dan semua bukti yang pernah dikirim.
function History({ order, proofs, onView }) {
  const payments = order.payments.filter((payment) => payment.active);
  return (
    <>
      <Card title="Bukti yang dikirim">
        <div>
          {proofs.map((proof) => (
            <div className="item" key={proof.id}>
              <span className="item-main">
                <b>{formatRupiah(proof.amount)}</b>
                <small>{[formatDate(proof.createdAt), proof.note, proof.rejectReason].filter(Boolean).join(" · ")}</small>
              </span>
              <Tag tone={PROOF_STATUS[proof.status].tone}>{PROOF_STATUS[proof.status].label}</Tag>
              <button type="button" className="button small" onClick={() => onView(proof)}>
                Lihat
              </button>
            </div>
          ))}
          {proofs.length === 0 && <Empty>Belum ada bukti bayar.</Empty>}
        </div>
      </Card>
      {payments.length > 0 && (
        <Card title="Pembayaran diterima">
          <div>
            {payments.map((payment) => (
              <div className="item" key={payment.id}>
                <span className="item-main">
                  <b>{formatRupiah(payment.amount)}</b>
                  <small>
                    {PAYMENT_METHODS[payment.method]} · {formatDate(payment.paidAt)}
                  </small>
                </span>
                <Tag tone="ok">{payment.type === "PELUNASAN" ? "Pelunasan" : "Uang muka"}</Tag>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}

function Detail({ order, proofs, onChanged, onRefresh }) {
  const [dialog, setDialog] = useState(null);
  const waiting = proofs.some((proof) => proof.status === "MENUNGGU");
  const canPay = outstanding(order) > 0 && !waiting;
  const canCancel = order.status === "BARU" && order.paidAmount === 0 && !waiting;
  const rejected = canPay && paymentState(order) === "BUKTI_DITOLAK" ? proofs[0] : null;

  function saved(message) {
    setDialog(null);
    onChanged(message);
  }

  return (
    <>
      {isCancelled(order) && <CancelledNotice proofs={proofs} />}
      {waiting && <div className="notice amber">Bukti bayar Anda sedang diperiksa.</div>}
      {rejected && (
        <div className="notice red">
          Bukti terakhir ditolak: {rejected.rejectReason}. Kirim bukti baru lewat form di bawah.
        </div>
      )}
      <Summary order={order} />
      {canPay && (
        <PaymentForm
          order={order}
          onSent={() => saved("Bukti bayar terkirim. Kami akan memeriksanya.")}
          onFailed={onRefresh}
        />
      )}
      <History order={order} proofs={proofs} onView={(proof) => setDialog({ proof })} />
      {canCancel && (
        <button type="button" className="button danger" onClick={() => setDialog({ cancel: true })}>
          Batalkan pesanan
        </button>
      )}
      {dialog?.proof && <ProofDialog proof={dialog.proof} onClose={() => setDialog(null)} />}
      {dialog?.cancel && <CancelDialog order={order} onClose={() => setDialog(null)} onSaved={saved} />}
    </>
  );
}

// API tidak punya GET satu pesanan untuk pelanggan, jadi dicari dari daftarnya.
export default function MyOrderDetail({ id }) {
  const { notify } = useSession();
  const request = useApi(["/api/me/orders"], ORDER_REFRESH);

  function changed(message) {
    notify(message);
    request.reload();
  }

  return (
    <CustomerPage title={`Pesanan ${orderNumber(id)}`} backHref="#pesananku">
      <Loadable request={request}>
        {([list]) => {
          const found = list.find(({ order }) => String(order.id) === id);
          return found ? (
            <Detail order={found.order} proofs={found.proofs} onChanged={changed} onRefresh={request.reload} />
          ) : (
            <Card>
              <Empty>Pesanan tidak ditemukan.</Empty>
            </Card>
          );
        }}
      </Loadable>
    </CustomerPage>
  );
}
