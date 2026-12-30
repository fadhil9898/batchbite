import { useState } from "react";
import { api, sendWithPhoto } from "../../api";
import { Card, Field, SuccessMark } from "../../components/ui";
import { formatRupiah, orderNumber } from "../../lib/format";
import { hasErrors, required } from "../../lib/validation";
import { CustomerForm, CustomerPage, PhotoField, Qris } from "./parts";

function CodeForm({ access, onFound }) {
  async function submit(values) {
    const errors = required(values, "code", "contact");
    if (hasErrors(errors)) return errors;
    const found = { code: values.code.trim(), contact: values.contact.trim() };
    onFound(found, await api("/api/public/repayments/lookup", { method: "POST", body: found }));
  }

  return (
    <CustomerForm submitLabel="Cari pesanan" onSubmit={submit}>
      <Card>
        <Field
          label="Kode dari Cireng 94 Naga"
          name="code"
          autoCapitalize="characters"
          autoComplete="off"
          placeholder="Contoh: BU-0103-K7QX9M"
          maxLength={40}
          defaultValue={access?.code}
        />
        <Field
          label="Nomor kontak saat memesan"
          name="contact"
          type="tel"
          autoComplete="tel"
          maxLength={30}
          defaultValue={access?.contact}
        />
      </Card>
    </CustomerForm>
  );
}

function ProofForm({ access, order, onSent }) {
  const [photo, setPhoto] = useState(null);

  async function submit() {
    if (!photo) return { photo: "Unggah foto bukti bayar." };
    await sendWithPhoto("/api/public/repayments/proof", access, photo.blob);
    onSent();
  }

  return (
    <CustomerForm submitLabel="Kirim bukti baru" onSubmit={submit}>
      {order.rejectReason && <div className="notice red">Bukti sebelumnya ditolak: {order.rejectReason}.</div>}
      <Card>
        <div className="row between">
          <span>{order.items.map((item) => `${item.productName} x${item.quantity}`).join(", ")}</span>
          <b>{formatRupiah(order.totalAmount)}</b>
        </div>
        <div className="row between">
          <h2>Sisa yang harus dibayar</h2>
          <h2>{formatRupiah(order.remainingAmount)}</h2>
        </div>
      </Card>
      <Card>
        <Qris amount={order.remainingAmount} />
        {order.rejectReason && (
          <small>
            Kalau uang sudah terkirim dengan nominal yang benar, cukup unggah foto bukti yang lebih jelas.
          </small>
        )}
        <PhotoField photo={photo} onChange={setPhoto} />
      </Card>
    </CustomerForm>
  );
}

export default function CustomerRepayment({ preview }) {
  const [access, setAccess] = useState(null);
  const [order, setOrder] = useState(null);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <CustomerPage title="Bukti baru terkirim" subtitle={`Pesanan ${orderNumber(order.orderId)}`} preview={preview}>
        <Card>
          <SuccessMark />
          <p>Kami akan memeriksa bukti baru Anda.</p>
        </Card>
      </CustomerPage>
    );
  }

  return (
    <CustomerPage
      title="Kirim bukti bayar"
      subtitle={
        order ? `Pesanan ${orderNumber(order.orderId)} · ${order.customerName}` : "Untuk pesanan yang belum lunas"
      }
      preview={preview}
      onBack={order ? () => setOrder(null) : undefined}
    >
      {order ? (
        <ProofForm access={access} order={order} onSent={() => setSent(true)} />
      ) : (
        <CodeForm
          access={access}
          onFound={(found, result) => {
            setAccess(found);
            setOrder(result);
          }}
        />
      )}
    </CustomerPage>
  );
}
