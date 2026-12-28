import { useState } from "react";
import OrderFormDialog from "../components/OrderFormDialog";
import OrderRow from "../components/OrderRow";
import PeriodFormDialog from "../components/PeriodFormDialog";
import { Card, Empty, Field, Loadable, PageHeader, SelectField } from "../components/ui";
import { useSession } from "../lib/contexts";
import { orderNumber } from "../lib/format";
import { isCancelled, ORDER_STATUS, PAYMENT_STATUS, toOptions } from "../lib/orders";
import { useApi } from "../lib/useApi";
import { useFilters } from "../lib/useFilters";

function matches(order, filters) {
  // Status bayar tidak berlaku lagi untuk pesanan batal.
  if (filters.payment && (isCancelled(order) || order.paymentStatus !== filters.payment)) return false;
  if (filters.status && order.status !== filters.status) return false;
  return (order.customerName + orderNumber(order.id)).toLowerCase().includes(filters.search.trim().toLowerCase());
}

export default function Orders() {
  const { isAdmin, notify } = useSession();
  const [dialog, setDialog] = useState(null);
  const [filters, setFilters] = useFilters("pesanan", { search: "", payment: "", status: "" });
  const request = useApi([
    "/api/orders",
    "/api/po-periods",
    "/api/products",
    "/api/customers?includeInactive=true",
  ]);
  const [, periods, products, customers] = request.data || [];
  const openPeriods = (periods || []).filter((p) => p.status === "OPEN");
  const canOrder = openPeriods.length > 0 && products.length > 0;

  function saved(message) {
    setDialog(null);
    notify(message);
    request.reload();
  }

  return (
    <>
      <PageHeader title="Pesanan" subtitle="Harga dikunci saat pesanan disimpan.">
        <button type="button" className="button primary" disabled={!canOrder} onClick={() => setDialog("order")}>
          Input pesanan
        </button>
      </PageHeader>
      <Loadable request={request}>
        {([orders]) => {
          const shown = orders.filter((order) => matches(order, filters));
          return (
            <>
              {openPeriods.length === 0 && (
                <div className="notice amber row between">
                  <span>
                    Belum ada periode PO yang terbuka, jadi pesanan belum bisa dicatat.
                    {!isAdmin && " Minta Admin membuat periode PO."}
                  </span>
                  {isAdmin && (
                    <button type="button" className="button small" onClick={() => setDialog("period")}>
                      Buat periode PO
                    </button>
                  )}
                </div>
              )}
              {products.length === 0 && (
                <div className="notice amber">Belum ada produk aktif. Tambahkan lewat menu Produk.</div>
              )}
              <Card>
                <div className="filters">
                  <Field
                    label="Cari"
                    name="search"
                    type="search"
                    placeholder="Nama atau nomor pesanan"
                    value={filters.search}
                    onChange={(e) => setFilters({ search: e.target.value })}
                  />
                  <SelectField
                    label="Status bayar"
                    name="payment"
                    options={[["", "Semua status bayar"], ...toOptions(PAYMENT_STATUS)]}
                    value={filters.payment}
                    onChange={(e) => setFilters({ payment: e.target.value })}
                  />
                  <SelectField
                    label="Status pesanan"
                    name="status"
                    options={[["", "Semua status pesanan"], ...toOptions(ORDER_STATUS)]}
                    value={filters.status}
                    onChange={(e) => setFilters({ status: e.target.value })}
                  />
                </div>
                <div>
                  {shown.map((order) => (
                    <OrderRow key={order.id} order={order} />
                  ))}
                  {shown.length === 0 && (
                    <Empty>{orders.length ? "Tidak ada pesanan yang cocok." : "Belum ada pesanan."}</Empty>
                  )}
                </div>
              </Card>
            </>
          );
        }}
      </Loadable>
      {dialog === "order" && (
        <OrderFormDialog
          periods={openPeriods}
          products={products}
          customers={customers}
          onClose={() => setDialog(null)}
          onSaved={(order) => saved(`Pesanan ${orderNumber(order.id)} tersimpan sebagai tagihan.`)}
        />
      )}
      {dialog === "period" && (
        <PeriodFormDialog
          onClose={() => setDialog(null)}
          onSaved={(period) => saved(`Periode ${period.name} dibuka.`)}
        />
      )}
    </>
  );
}
