import { useApi } from "../lib/useApi";
import OrderFormDialog from "./OrderFormDialog";
import { Loadable } from "./ui";

// Mengambil pilihan untuk form ubah pesanan, lalu membuka formnya.
export default function EditOrder({ order, onClose, onSaved }) {
  const request = useApi(["/api/po-periods", "/api/products", "/api/customers?includeInactive=true"]);
  return (
    <Loadable request={request}>
      {([periods, products, customers]) => (
        <OrderFormDialog
          order={order}
          periods={periods.filter((p) => p.status === "OPEN")}
          products={products}
          customers={customers}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </Loadable>
  );
}
