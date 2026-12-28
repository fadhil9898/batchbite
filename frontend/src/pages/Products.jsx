import { useState } from "react";
import { api } from "../api";
import ActiveDialog from "../components/ActiveDialog";
import FormDialog from "../components/FormDialog";
import { Avatar, Card, Empty, Field, Loadable, PageHeader, SegmentField, SelectField, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatRupiah } from "../lib/format";
import { useApi } from "../lib/useApi";
import { checkNumber, hasErrors, required, sameText } from "../lib/validation";

const PATH = "/api/products";
const UNITS = ["porsi", "potong", "pak", "box", "lusin"];

function ProductDialog({ product, products, onClose, onSaved }) {
  const { notify } = useSession();
  const units = product && !UNITS.includes(product.unit) ? [product.unit, ...UNITS] : UNITS;

  async function submit(values) {
    const errors = required(values, "name", "price");
    checkNumber(errors, values, "price");
    if (!errors.name && products.some((p) => p.id !== product?.id && sameText(p.name, values.name))) {
      errors.name = "Nama produk sudah ada.";
    }
    if (hasErrors(errors)) return errors;

    const price = Number(values.price);
    const body = { name: values.name.trim(), price, unit: values.unit, active: values.active === "true" };
    if (product) await api(`${PATH}/${product.id}`, { method: "PUT", body });
    else await api(PATH, { method: "POST", body });

    const priceChanged = product && product.price !== price;
    notify(priceChanged ? "Harga baru tersimpan. Pesanan lama tidak berubah." : "Produk tersimpan.");
    onSaved();
  }

  return (
    <FormDialog title={product ? "Edit produk" : "Tambah produk"} onSubmit={submit} onClose={onClose}>
      <Field label="Nama atau rasa" name="name" maxLength={255} defaultValue={product?.name} />
      <Field label="Harga per satuan (Rp)" name="price" type="number" defaultValue={product?.price} />
      <SelectField
        label="Satuan jual"
        name="unit"
        options={units.map((unit) => [unit, unit])}
        defaultValue={product?.unit ?? "porsi"}
      />
      <SegmentField
        label="Status"
        name="active"
        options={[
          ["true", "Dijual"],
          ["false", "Nonaktif"],
        ]}
        defaultValue={String(product?.active ?? true)}
      />
    </FormDialog>
  );
}

export default function Products() {
  const { isAdmin } = useSession();
  const [dialog, setDialog] = useState(null);
  const request = useApi([`${PATH}?includeInactive=true`]);
  const products = request.data?.[0];

  const close = () => setDialog(null);
  function saved() {
    close();
    request.reload();
  }

  return (
    <>
      <PageHeader title="Produk" subtitle="Harga baru hanya berlaku untuk pesanan berikutnya.">
        {isAdmin && (
          <button
            type="button"
            className="button primary"
            disabled={!products}
            onClick={() => setDialog({ type: "form" })}
          >
            Tambah produk
          </button>
        )}
      </PageHeader>
      <Loadable request={request}>
        {([list]) => (
          <Card title="Katalog">
            <div>
              {list.map((product) => (
                <div className="item with-actions" key={product.id}>
                  <Avatar name={product.name} />
                  <span className="item-main">
                    <b>{product.name}</b>
                    <small>Dijual per {product.unit}</small>
                  </span>
                  <span className="item-side">
                    {formatRupiah(product.price)}
                    <Tag tone={product.active ? "ok" : "red"}>{product.active ? "Dijual" : "Nonaktif"}</Tag>
                  </span>
                  {isAdmin && (
                    <span className="row">
                      <button
                        type="button"
                        className="button small"
                        onClick={() => setDialog({ type: "form", item: product })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={`button small ${product.active ? "danger" : ""}`}
                        onClick={() => setDialog({ type: "active", item: product })}
                      >
                        {product.active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </span>
                  )}
                </div>
              ))}
              {list.length === 0 && <Empty>Belum ada produk.</Empty>}
            </div>
          </Card>
        )}
      </Loadable>
      {dialog?.type === "form" && (
        <ProductDialog product={dialog.item} products={products} onClose={close} onSaved={saved} />
      )}
      {dialog?.type === "active" && (
        <ActiveDialog
          item={dialog.item}
          path={PATH}
          description="Produk tidak bisa dipilih lagi di pesanan baru. Pesanan lama tidak berubah."
          onClose={close}
          onSaved={saved}
        />
      )}
    </>
  );
}
