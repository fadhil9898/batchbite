import OrderRow from "../components/OrderRow";
import { Card, Empty, Field, Loadable, PageHeader, SelectField, Stat } from "../components/ui";
import { formatNumber, formatRupiah, sumBy } from "../lib/format";
import { isCancelled, ORDER_STATUS, outstanding, PAYMENT_LABELS, paymentState, toOptions } from "../lib/orders";
import { useApi, withQuery } from "../lib/useApi";
import { useFilters } from "../lib/useFilters";

const NO_FILTERS = { periodId: "", customerId: "", paymentStatus: "", status: "", from: "", to: "" };

function Results({ filters }) {
  const { customerId, paymentStatus, ...query } = filters;
  const request = useApi([withQuery("/api/orders", query)]);

  return (
    <Loadable request={request}>
      {([orders]) => {
        // API tidak punya filter id pelanggan dan keadaan bukti bayar.
        // API juga tetap memberi status bayar pada pesanan batal.
        const shown = orders.filter(
          (order) =>
            (!customerId || String(order.customerId) === customerId) &&
            (!paymentStatus || (!isCancelled(order) && paymentState(order) === paymentStatus)),
        );
        const active = shown.filter((order) => !isCancelled(order));
        return (
          <>
            <div className="stats">
              <Stat
                label="Pesanan"
                value={formatNumber(shown.length)}
                note={active.length < shown.length ? `${shown.length - active.length} dibatalkan` : undefined}
              />
              <Stat label="Nilai penjualan" value={formatRupiah(sumBy(active, (o) => o.totalAmount))} />
              <Stat label="Sudah dibayar" value={formatRupiah(sumBy(active, (o) => o.paidAmount))} />
              <Stat label="Sisa tagihan" value={formatRupiah(sumBy(active, outstanding))} />
            </div>
            <Card title="Hasil">
              <div>
                {shown.map((order) => (
                  <OrderRow key={order.id} order={order} />
                ))}
                {shown.length === 0 && <Empty>Tidak ada pesanan untuk filter ini.</Empty>}
              </div>
            </Card>
          </>
        );
      }}
    </Loadable>
  );
}

export default function SalesHistory() {
  const [filters, setFilters] = useFilters("riwayat", NO_FILTERS);
  const request = useApi(["/api/po-periods", "/api/customers?includeInactive=true"]);
  const invalidRange = filters.from && filters.to && filters.from > filters.to;

  const bind = (name) => ({
    name,
    value: filters[name],
    onChange: (event) => setFilters({ [name]: event.target.value }),
  });

  return (
    <>
      <PageHeader title="Riwayat penjualan">
        <button type="button" className="button" onClick={() => setFilters(NO_FILTERS)}>
          Hapus filter
        </button>
      </PageHeader>
      <Loadable request={request}>
        {([periods, customers]) => (
          <>
            <Card>
              <div className="filters">
                <SelectField
                  label="Periode"
                  options={[["", "Semua periode"], ...periods.map((p) => [p.id, p.name])]}
                  {...bind("periodId")}
                />
                <SelectField
                  label="Pelanggan"
                  options={[["", "Semua pelanggan"], ...customers.map((c) => [c.id, c.name])]}
                  {...bind("customerId")}
                />
                <SelectField
                  label="Status bayar"
                  options={[["", "Semua status bayar"], ...toOptions(PAYMENT_LABELS)]}
                  {...bind("paymentStatus")}
                />
                <SelectField
                  label="Status pesanan"
                  options={[["", "Semua status pesanan"], ...toOptions(ORDER_STATUS)]}
                  {...bind("status")}
                />
                <Field label="Dari tanggal" type="date" {...bind("from")} />
                <Field label="Sampai tanggal" type="date" {...bind("to")} />
              </div>
              {invalidRange && (
                <p className="error" role="alert">
                  Tanggal awal tidak boleh setelah tanggal akhir.
                </p>
              )}
            </Card>
            {!invalidRange && <Results filters={filters} />}
          </>
        )}
      </Loadable>
    </>
  );
}
