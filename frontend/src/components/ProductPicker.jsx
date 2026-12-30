import { useContext } from "react";
import { FormErrorsContext } from "../lib/contexts";
import { formatRupiah } from "../lib/format";
import { Card, Empty } from "./ui";

const MAX_QUANTITY = 1000;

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

// quantities: { idProduk: jumlah }. Pesan galatnya memakai nama "items".
export default function ProductPicker({ products, quantities, onChange }) {
  const error = useContext(FormErrorsContext).items;
  return (
    <Card title="Pilih cireng">
      {products.map((product) => (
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
            onChange={(quantity) => onChange({ ...quantities, [product.id]: quantity })}
          />
        </div>
      ))}
      {products.length === 0 && <Empty>Belum ada produk yang dijual.</Empty>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Card>
  );
}
