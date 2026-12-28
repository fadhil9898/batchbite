import { useContext, useState } from "react";
import { sendWithPhoto } from "../../api";
import { Card, Empty, Field, Loadable, SegmentField } from "../../components/ui";
import { FormErrorsContext } from "../../lib/contexts";
import { formatDate, formatRupiah, orderNumber, sumBy } from "../../lib/format";
import { useApi } from "../../lib/useApi";
import { contactDigits, hasErrors, required } from "../../lib/validation";
import { CustomerForm, CustomerPage, PhotoField, Qris } from "./parts";

const MAX_QUANTITY = 1000;
const PAYMENT_TYPES = [
  ["lunas", "Lunas"],
  ["dp", "Uang muka 50%"],
];

function Stepper({ product, quantity, onChange }) {
  const set = (value) => onChange(Math.min(MAX_QUANTITY, Math.max(0, value)));
  return (
    <div className="stepper">
      <button type="button" aria-label={`Kurangi ${product.name}`} onClick={() => set(quantity - 1)}>
        −
      </button>
      <input
        inputMode="numeric"
        aria-label={`Jumlah ${product.name}`}
        value={quantity}
        onChange={(e) => set(Number(e.target.value.replace(/\D/g, "")))}
      />
      <button type="button" aria-label={`Tambah ${product.name}`} onClick={() => set(quantity + 1)}>
        +
      </button>
    </div>
  );
}

// Pesan galat untuk bagian yang bukan satu isian.
function PartError({ name }) {
  const error = useContext(FormErrorsContext)[name];
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null;
}

function OrderForm({ form, onSent }) {
  const [quantities, setQuantities] = useState({});
  const [paymentType, setPaymentType] = useState("lunas");
  const [photo, setPhoto] = useState(null);

  const items = form.products
    .map((product) => ({ product, quantity: quantities[product.id] || 0 }))
    .filter((item) => item.quantity > 0);
  // Hanya untuk ditampilkan. Tagihan yang berlaku dihitung backend dengan aturan yang sama.
  const total = sumBy(items, (item) => item.product.price * item.quantity);
  const amount = paymentType === "dp" ? Math.min(total, Math.ceil(total / 2)) : total;

  async function submit(values) {
    const errors = required(values, "name", "contact");
    if (!errors.contact) {
      const { length } = contactDigits(values.contact);
      if (length < 9 || length > 15) errors.contact = "Isi nomor kontak yang valid.";
    }
    if (!items.length) errors.items = "Pilih minimal satu produk.";
    if (!photo) errors.photo = "Unggah foto bukti bayar.";
    if (hasErrors(errors)) return errors;

    const data = {
      periodId: form.period.id,
      name: values.name.trim(),
      contact: values.contact.trim(),
      downPayment: paymentType === "dp",
      items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
    };
    onSent(await sendWithPhoto("/api/public/orders", data, photo.blob));
  }

  return (
    <CustomerForm submitLabel="Kirim pesanan" onSubmit={submit}>
      <Card>
        <Field label="Nama" name="name" autoComplete="name" maxLength={200} />
        <Field label="Nomor kontak" name="contact" type="tel" autoComplete="tel" maxLength={30} />
      </Card>
      <Card title="Pilih cireng">
        {form.products.map((product) => (
          <div className="product" key={product.id}>
            <span>
              <b>{product.name}</b>
              <br />
              <small>
                {formatRupiah(product.price)} per {product.unit}
              </small>
            </span>
            <Stepper
              product={product}
              quantity={quantities[product.id] || 0}
              onChange={(quantity) => setQuantities((all) => ({ ...all, [product.id]: quantity }))}
            />
          </div>
        ))}
        {form.products.length === 0 && <Empty>Belum ada produk yang dijual.</Empty>}
        <PartError name="items" />
      </Card>
      <Card>
        <div className="row between">
          <h2>Total pesanan</h2>
          <h2>{formatRupiah(total)}</h2>
        </div>
        <SegmentField
          label="Jenis pembayaran"
          name="paymentType"
          options={PAYMENT_TYPES}
          value={paymentType}
          onChange={setPaymentType}
        />
        {total > 0 ? <Qris amount={amount} /> : <Empty>Pilih produk dulu untuk melihat kode QRIS.</Empty>}
        <PhotoField photo={photo} onChange={setPhoto} />
      </Card>
    </CustomerForm>
  );
}

export default function CustomerOrder({ preview }) {
  const request = useApi(["/api/public/order-form"]);
  const [sent, setSent] = useState(null);
  const form = request.data?.[0];

  if (sent) {
    return (
      <CustomerPage title="Pesanan terkirim" subtitle={form?.period?.name} preview={preview}>
        <Card title={`Pesanan ${orderNumber(sent.orderId)}`}>
          <p>
            Total {formatRupiah(sent.totalAmount)}, bukti bayar {formatRupiah(sent.proofAmount)}. Kami akan memeriksa
            bukti bayar Anda. Kalau ada masalah, kami menghubungi nomor kontak yang Anda isi.
          </p>
          <div className="row">
            <button type="button" className="button" onClick={() => setSent(null)}>
              Pesan lagi
            </button>
          </div>
        </Card>
      </CustomerPage>
    );
  }

  const closed = form && !form.open;
  return (
    <CustomerPage
      title={closed ? "Pemesanan ditutup" : "Pesan Cireng 94 Naga"}
      subtitle={form?.open ? `${form.period.name} · sampai ${formatDate(form.period.closeDate)}` : ""}
      preview={preview}
    >
      <Loadable request={request}>
        {([data]) =>
          data.open ? (
            <OrderForm form={data} onSent={setSent} />
          ) : (
            <Card>
              <p>
                {data.period
                  ? `Pemesanan ${data.period.name} dibuka mulai ${formatDate(data.period.openDate)}.`
                  : "Saat ini tidak ada periode pemesanan yang dibuka."}
              </p>
            </Card>
          )
        }
      </Loadable>
    </CustomerPage>
  );
}
