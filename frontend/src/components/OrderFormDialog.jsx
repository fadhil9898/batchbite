import { useState } from "react";
import { api } from "../api";
import { useSession } from "../lib/contexts";
import { formatDate, formatRupiah, toIsoDate } from "../lib/format";
import { currentPeriod } from "../lib/periods";
import { contactDigits, hasErrors, required } from "../lib/validation";
import FormDialog from "./FormDialog";
import { Field, SelectField } from "./ui";

const NEW_CUSTOMER = "baru";
const MAX_QUANTITY = 100000;

function periodLabel(period) {
  const late = period.closeDate < toIsoDate(new Date()) ? ", sudah lewat tanggal" : "";
  return `${period.name} (sampai ${formatDate(period.closeDate)}${late})`;
}

// periods: hanya yang terbuka. customers: termasuk yang nonaktif, untuk mengecek kontak ganda.
export default function OrderFormDialog({ periods, products, customers, onClose, onSaved }) {
  const { isAdmin } = useSession();
  const [knownCustomers, setKnownCustomers] = useState(customers);
  const [customerId, setCustomerId] = useState("");
  const isNew = customerId === NEW_CUSTOMER;

  function readItems(values, errors) {
    const items = [];
    for (const product of products) {
      const name = `quantity-${product.id}`;
      const quantity = Number(values[name]);
      if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY) {
        errors[name] = "Isi bilangan bulat dari 0 sampai 100.000.";
      } else if (quantity > 0) {
        items.push({ productId: product.id, quantity });
      }
    }
    if (!items.length && !hasErrors(errors)) errors.form = "Isi jumlah minimal satu produk.";
    return items;
  }

  async function createCustomer(values) {
    const customer = await api("/api/customers", {
      method: "POST",
      body: { name: values.name.trim(), contact: values.contact.trim() },
    });
    // Kalau pesanannya gagal disimpan, pelanggan ini tidak dibuat dua kali saat dicoba lagi.
    setKnownCustomers((list) => [...list, customer]);
    setCustomerId(String(customer.id));
    return customer.id;
  }

  async function submit(values) {
    const errors = required(values, "customerId", "periodId", ...(isNew ? ["name", "contact"] : []));
    if (isNew && !errors.contact) {
      const digits = contactDigits(values.contact);
      const existing = knownCustomers.find((c) => contactDigits(c.contact) === digits);
      if (digits.length < 9) errors.contact = "Nomor kontak tidak valid.";
      else if (existing) {
        errors.contact = `Kontak ini milik ${existing.name}${existing.active ? ". Pilih dari daftar." : " yang sedang nonaktif."}`;
      }
    }
    const items = readItems(values, errors);
    if (hasErrors(errors)) return errors;

    const body = {
      customerId: isNew ? await createCustomer(values) : Number(values.customerId),
      periodId: Number(values.periodId),
      note: values.note.trim() || null,
      items,
    };
    onSaved(await api("/api/orders", { method: "POST", body }));
  }

  const customerOptions = [
    ["", "Pilih pelanggan"],
    ...(isAdmin ? [[NEW_CUSTOMER, "+ Pelanggan baru"]] : []),
    ...knownCustomers.filter((c) => c.active).map((c) => [String(c.id), `${c.name} · ${c.contact}`]),
  ];

  return (
    <FormDialog title="Input pesanan" submitLabel="Simpan pesanan" onSubmit={submit} onClose={onClose}>
      <SelectField
        label="Pelanggan"
        name="customerId"
        options={customerOptions}
        value={customerId}
        onChange={(e) => setCustomerId(e.target.value)}
      />
      {!isAdmin && <small>Pelanggan baru hanya bisa ditambahkan oleh Admin.</small>}
      {isNew && (
        <>
          <Field label="Nama pelanggan baru" name="name" maxLength={255} />
          <Field label="Kontak pelanggan baru" name="contact" type="tel" maxLength={255} />
        </>
      )}
      <SelectField
        label="Periode PO"
        name="periodId"
        options={periods.map((p) => [p.id, periodLabel(p)])}
        defaultValue={currentPeriod(periods).id}
      />
      {products.map((product) => (
        <Field
          key={product.id}
          label={`${product.name} (${formatRupiah(product.price)} per ${product.unit})`}
          name={`quantity-${product.id}`}
          type="number"
          step="1"
          inputMode="numeric"
          defaultValue="0"
        />
      ))}
      <Field label="Catatan (opsional)" name="note" maxLength={255} />
    </FormDialog>
  );
}
