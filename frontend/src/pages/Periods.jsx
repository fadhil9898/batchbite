import { useState } from "react";
import { api } from "../api";
import FormDialog from "../components/FormDialog";
import PeriodFormDialog from "../components/PeriodFormDialog";
import { Card, Empty, Loadable, PageHeader, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatDate, formatNumber, formatRupiah, sumBy } from "../lib/format";
import { isCancelled } from "../lib/orders";
import { isLate } from "../lib/periods";
import { useApi } from "../lib/useApi";

function PeriodStatusDialog({ period, onClose, onSaved }) {
  const isOpen = period.status === "OPEN";
  const action = isOpen ? "Tutup" : "Buka kembali";

  async function submit() {
    const { name, openDate, closeDate } = period;
    const body = { name, openDate, closeDate, status: isOpen ? "CLOSED" : "OPEN" };
    await api(`/api/po-periods/${period.id}`, { method: "PUT", body });
    onSaved(`Periode ${name} ${isOpen ? "ditutup" : "dibuka kembali"}.`);
  }

  return (
    <FormDialog
      title={`${action} ${period.name}?`}
      submitLabel={isOpen ? "Tutup periode" : action}
      danger={isOpen}
      onSubmit={submit}
      onClose={onClose}
    >
      <p>
        {isOpen
          ? "Pesanan baru tidak bisa masuk ke periode ini. Pesanan yang sudah ada tetap bisa diproses dan dibayar."
          : "Pesanan baru bisa masuk lagi ke periode ini."}
      </p>
    </FormDialog>
  );
}

function PeriodCard({ period, orders, onOpen }) {
  const isOpen = period.status === "OPEN";
  return (
    <section className="card">
      <div className="row between">
        <h2>{period.name}</h2>
        <Tag tone={isOpen ? "ok" : "red"}>{isOpen ? "Terbuka" : "Ditutup"}</Tag>
      </div>
      <p>
        {formatDate(period.openDate)} sampai {formatDate(period.closeDate)}
      </p>
      <p className="muted">
        {formatNumber(orders.length)} pesanan · {formatRupiah(sumBy(orders, (o) => o.totalAmount))}
      </p>
      {isOpen && isLate(period) && (
        <div className="notice amber">
          Tanggal tutup sudah lewat, tetapi periode ini masih menerima pesanan sampai ditutup.
        </div>
      )}
      <div className="row">
        <button type="button" className="button" onClick={() => onOpen("form", period)}>
          Ubah
        </button>
        <button
          type="button"
          className={`button ${isOpen ? "danger" : ""}`}
          onClick={() => onOpen("status", period)}
        >
          {isOpen ? "Tutup sekarang" : "Buka kembali"}
        </button>
      </div>
    </section>
  );
}

function PeriodList() {
  const { notify } = useSession();
  const [dialog, setDialog] = useState(null);
  const request = useApi(["/api/po-periods", "/api/orders"]);

  const open = (type, period) => setDialog({ type, period });
  const close = () => setDialog(null);
  function saved(message) {
    close();
    notify(message);
    request.reload();
  }

  return (
    <>
      <PageHeader title="Periode PO" subtitle="Periode tidak tertutup otomatis. Tutup saat pemesanan selesai.">
        <button type="button" className="button primary" onClick={() => open("form")}>
          Buat periode
        </button>
      </PageHeader>
      <Loadable request={request}>
        {([periods, orders]) => (
          <>
            {periods.map((period) => (
              <PeriodCard
                key={period.id}
                period={period}
                orders={orders.filter((o) => o.periodId === period.id && !isCancelled(o))}
                onOpen={open}
              />
            ))}
            {periods.length === 0 && (
              <Card>
                <Empty>Belum ada periode PO.</Empty>
              </Card>
            )}
          </>
        )}
      </Loadable>
      {dialog?.type === "form" && <PeriodFormDialog period={dialog.period} onClose={close} onSaved={saved} />}
      {dialog?.type === "status" && <PeriodStatusDialog period={dialog.period} onClose={close} onSaved={saved} />}
    </>
  );
}

export default function Periods() {
  const { isAdmin } = useSession();
  if (isAdmin) return <PeriodList />;
  return (
    <PageHeader title="Akses dibatasi" subtitle="Halaman ini hanya untuk Admin.">
      <a className="button primary" href="#pesanan">
        Kembali ke pesanan
      </a>
    </PageHeader>
  );
}
