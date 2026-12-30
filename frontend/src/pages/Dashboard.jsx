import logo from "../assets/logo.png";
import OrderRow from "../components/OrderRow";
import { Bar, Card, Empty, Loadable, Stat, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatDate, formatNumber, formatRupiah, sumBy } from "../lib/format";
import { isCancelled, outstanding, pendingProof } from "../lib/orders";
import { currentPeriod, isLate } from "../lib/periods";
import { useApi, withQuery } from "../lib/useApi";
import { saveFilters } from "../lib/useFilters";

const LATEST_COUNT = 5;

function Hero({ period }) {
  const isOpen = period?.status === "OPEN";
  return (
    <header className="hero">
      <div>
        <h1>Dari preorder ke dapur</h1>
        <p>
          {period
            ? `${period.name} · ${formatDate(period.openDate)} sampai ${formatDate(period.closeDate)}`
            : "Belum ada periode PO."}
        </p>
        {period && (
          <span className="row">
            <Tag tone={isOpen ? "ok" : "red"}>{isOpen ? "Dibuka" : "Ditutup"}</Tag>
          </span>
        )}
      </div>
      <img src={logo} alt="Logo Cireng 94 Naga" />
    </header>
  );
}

// Backend yang menghitung total dan sisa tiap pesanan, di sini hanya dijumlahkan.
function Summary({ period, active, lowStock }) {
  const inPeriod = active.filter((order) => order.periodId === period?.id);
  const unpaid = active.filter((order) => outstanding(order) > 0);
  const pending = active.filter(pendingProof);
  return (
    <div className="stats">
      <Stat
        label="Total piutang"
        value={formatRupiah(sumBy(unpaid, outstanding))}
        note={`${formatNumber(unpaid.length)} pesanan belum lunas`}
      />
      <Stat
        label={period ? `Penjualan ${period.name}` : "Penjualan"}
        value={formatRupiah(sumBy(inPeriod, (order) => order.totalAmount))}
        note={`${formatNumber(inPeriod.length)} pesanan`}
      />
      <Stat
        label="Bukti menunggu"
        value={formatNumber(pending.length)}
        note={pending.length ? "Perlu diperiksa" : "Semua sudah diperiksa"}
      />
      <Stat
        label="Stok rendah"
        value={`${formatNumber(lowStock.length)} bahan`}
        note={lowStock.map((item) => item.name).join(", ") || "Semua aman"}
      />
    </div>
  );
}

function Task({ mark, title, note, href, onClick }) {
  return (
    <a className="item" href={href} onClick={onClick}>
      <span className="avatar">{mark}</span>
      <span className="item-main">
        <b>{title}</b>
        <small>{note}</small>
      </span>
      ›
    </a>
  );
}

function Tasks({ active, lowStock }) {
  const pending = active.filter(pendingProof);
  const waiting = active.filter((order) => order.status === "BARU");
  const unpaidDone = active.filter((order) => order.status === "SELESAI" && outstanding(order) > 0);
  const showOrders = (filters) => () => saveFilters("pesanan", filters);

  return (
    <Card title="Perlu ditindaklanjuti">
      <div>
        {pending.length > 0 && (
          <Task
            mark={pending.length}
            title="Bukti bayar menunggu verifikasi"
            note={pending.map((order) => order.customerName).join(", ")}
            href="#pesanan"
            onClick={showOrders({ payment: "MENUNGGU_VERIFIKASI" })}
          />
        )}
        {waiting.length > 0 && (
          <Task
            mark={waiting.length}
            title="Pesanan belum diproduksi"
            note="Masih berstatus Baru"
            href="#pesanan"
            onClick={showOrders({ status: "BARU" })}
          />
        )}
        {unpaidDone.length > 0 && (
          <Task
            mark={unpaidDone.length}
            title="Pesanan selesai yang belum lunas"
            note={`Sisa ${formatRupiah(sumBy(unpaidDone, outstanding))}`}
            href="#pesanan"
            onClick={showOrders({ status: "SELESAI" })}
          />
        )}
        {lowStock.map((item) => (
          <Task
            key={item.id}
            mark="!"
            title={`${item.name} tinggal ${formatNumber(item.stockBalance)} ${item.unit}`}
            note={`Minimum ${formatNumber(item.minStock)} ${item.unit}`}
            href="#stok"
          />
        ))}
        {!pending.length && !waiting.length && !unpaidDone.length && !lowStock.length && (
          <Empty>Tidak ada pekerjaan yang tertunda.</Empty>
        )}
      </div>
    </Card>
  );
}

function ProductionProgress({ period }) {
  const { isAdmin } = useSession();
  const request = useApi([withQuery("/api/production", { periodId: period.id })]);
  return (
    <Card title="Progres produksi">
      <Loadable request={request}>
        {([recap]) => (
          <>
            {recap.items.map((item, index) => (
              <div className="stack tight" key={item.productId}>
                <div className="row between">
                  <b>{item.productName}</b>
                  <span>
                    {formatNumber(item.doneQuantity)} dari {formatNumber(item.totalQuantity)} {item.unit} selesai
                  </span>
                </div>
                <Bar value={item.doneQuantity} max={item.totalQuantity} tone={index % 2 ? "leaf" : ""} />
              </div>
            ))}
            {recap.items.length === 0 && <Empty>Belum ada pesanan di periode ini.</Empty>}
          </>
        )}
      </Loadable>
      <div className="row">
        <a className="button" href="#produksi">
          Buka rekap
        </a>
        {isAdmin && (
          <a className="button" href="#periode">
            Atur periode
          </a>
        )}
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const request = useApi(["/api/orders", "/api/po-periods", "/api/ingredients/low-stock"]);

  return (
    <Loadable request={request}>
      {([orders, periods, lowStock]) => {
        const period = currentPeriod(periods);
        const active = orders.filter((order) => !isCancelled(order));
        return (
          <>
            <Hero period={period} />
            {period?.status === "OPEN" && isLate(period) && (
              <div className="notice amber">Tanggal tutup periode ini sudah lewat, tetapi statusnya masih dibuka.</div>
            )}
            <Summary period={period} active={active} lowStock={lowStock} />
            <div className="columns">
              <Tasks active={active} lowStock={lowStock} />
              {period && <ProductionProgress period={period} />}
            </div>
            <Card title="Pesanan terbaru">
              <div>
                {orders.slice(0, LATEST_COUNT).map((order) => (
                  <OrderRow key={order.id} order={order} />
                ))}
                {orders.length === 0 && <Empty>Belum ada pesanan.</Empty>}
              </div>
            </Card>
          </>
        );
      }}
    </Loadable>
  );
}
