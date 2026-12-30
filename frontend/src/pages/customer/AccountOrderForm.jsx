import { useState } from "react";
import { api } from "../../api";
import ProductPicker from "../../components/ProductPicker";
import { Card, Field } from "../../components/ui";
import { useSession } from "../../lib/contexts";
import { formatRupiah, orderNumber, sumBy } from "../../lib/format";
import { CustomerForm } from "./parts";

// Pesanan dari akun pelanggan: pesan dulu, lalu bayar dari rincian pesanan.
export default function AccountOrderForm({ form }) {
  const { notify } = useSession();
  const [quantities, setQuantities] = useState({});

  const items = form.products
    .map((product) => ({ product, quantity: quantities[product.id] || 0 }))
    .filter((item) => item.quantity > 0);
  // Hanya untuk ditampilkan. Tagihan yang berlaku dihitung backend.
  const total = sumBy(items, (item) => item.product.price * item.quantity);

  async function submit(values) {
    if (!items.length) return { items: "Pilih minimal satu produk." };

    const { order } = await api("/api/me/orders", {
      method: "POST",
      body: {
        periodId: form.period.id,
        note: values.note.trim() || null,
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      },
    });
    notify(`Pesanan ${orderNumber(order.id)} tersimpan. Lanjutkan dengan pembayaran.`);
    window.location.assign(`#pesananku-${order.id}`);
  }

  return (
    <CustomerForm submitLabel="Buat pesanan" onSubmit={submit}>
      <ProductPicker products={form.products} quantities={quantities} onChange={setQuantities} />
      <Card>
        <Field label="Catatan (opsional)" name="note" maxLength={255} placeholder="Contoh: ambil sore" />
        <div className="row between">
          <h2>Perkiraan total</h2>
          <h2>{formatRupiah(total)}</h2>
        </div>
        <small>Pembayaran dilakukan setelah pesanan dibuat.</small>
      </Card>
    </CustomerForm>
  );
}
