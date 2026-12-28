import { Bar, Card, Empty, Loadable, PageHeader, SelectField, Stat } from "../components/ui";
import { formatNumber, orderNumber, sumBy } from "../lib/format";
import { isCancelled } from "../lib/orders";
import { currentPeriod } from "../lib/periods";
import { useApi, withQuery } from "../lib/useApi";
import { useFilters } from "../lib/useFilters";

const ALL_PERIODS = "semua";

// Porsi dan potong tidak bisa dijumlahkan, jadi total dihitung per satuan.
function totalsByUnit(items) {
  const totals = new Map();
  for (const item of items) totals.set(item.unit, (totals.get(item.unit) || 0) + item.totalQuantity);
  return totals;
}

function ProductNeed({ item, index, max, orders }) {
  const sources = orders.flatMap((order) =>
    order.items.filter((i) => i.productId === item.productId).map((i) => ({ id: order.id, quantity: i.quantity })),
  );
  return (
    <div className="stack tight">
      <div className="row between">
        <b>{item.productName}</b>
        <b>
          {formatNumber(item.totalQuantity)} {item.unit}
        </b>
      </div>
      <Bar value={item.totalQuantity} max={max} tone={index % 2 ? "leaf" : ""} />
      <small>
        Belum dikerjakan {formatNumber(item.waitingQuantity)} · Diproduksi {formatNumber(item.inProductionQuantity)} ·
        Selesai {formatNumber(item.doneQuantity)}
      </small>
      <small>
        Dari pesanan{" "}
        {sources.map((source, i) => (
          <span key={source.id}>
            {i > 0 && ", "}
            <a href={`#pesanan-${source.id}`} style={{ color: "inherit" }}>
              {orderNumber(source.id)}
            </a>{" "}
            ({formatNumber(source.quantity)})
          </span>
        ))}
      </small>
    </div>
  );
}

function Recap({ periodId }) {
  const params = { periodId: periodId === ALL_PERIODS ? "" : periodId };
  const request = useApi([withQuery("/api/production", params), withQuery("/api/orders", params)]);

  return (
    <Loadable request={request}>
      {([recap, orders]) => {
        const totals = totalsByUnit(recap.items);
        const activeOrders = orders.filter((order) => !isCancelled(order));
        const waiting = sumBy(recap.items, (item) => item.waitingQuantity);
        return (
          <>
            <div className="stats">
              <Stat
                label="Pesanan direkap"
                value={formatNumber(recap.orderCount)}
                note={waiting > 0 ? "Masih ada yang belum dikerjakan" : undefined}
              />
              {[...totals].map(([unit, total]) => (
                <Stat key={unit} label={`Total ${unit}`} value={formatNumber(total)} />
              ))}
            </div>
            <Card title="Kebutuhan per rasa">
              {recap.items.map((item, index) => (
                <ProductNeed
                  key={item.productId}
                  item={item}
                  index={index}
                  max={Math.max(...recap.items.filter((i) => i.unit === item.unit).map((i) => i.totalQuantity))}
                  orders={activeOrders}
                />
              ))}
              {recap.items.length === 0 && <Empty>Belum ada pesanan di periode ini.</Empty>}
            </Card>
          </>
        );
      }}
    </Loadable>
  );
}

export default function Production() {
  const [filters, setFilters] = useFilters("produksi", { periodId: "" });
  const request = useApi(["/api/po-periods"]);

  return (
    <>
      <PageHeader title="Rekap produksi" subtitle="Jumlah dari semua pesanan yang tidak dibatalkan." />
      <Loadable request={request}>
        {([periods]) => {
          const periodId = filters.periodId || String(currentPeriod(periods)?.id ?? ALL_PERIODS);
          return (
            <>
              <SelectField
                label="Periode PO"
                name="periodId"
                options={[...periods.map((p) => [String(p.id), p.name]), [ALL_PERIODS, "Semua periode"]]}
                value={periodId}
                onChange={(e) => setFilters({ periodId: e.target.value })}
              />
              <Recap periodId={periodId} />
            </>
          );
        }}
      </Loadable>
    </>
  );
}
