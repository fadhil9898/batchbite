import { Card, Loadable } from "../../components/ui";
import { formatDate } from "../../lib/format";
import { useApi } from "../../lib/useApi";
import { CustomerPage } from "./parts";

export default function CustomerHome({ preview }) {
  const request = useApi(["/api/public/order-form"]);
  const form = request.data?.[0];
  const subtitle = form
    ? form.open
      ? `Pemesanan ${form.period.name} dibuka sampai ${formatDate(form.period.closeDate)}.`
      : "Pemesanan sedang ditutup."
    : "";

  return (
    <CustomerPage home title="Cireng 94 Naga" subtitle={subtitle} preview={preview}>
      <Loadable request={request}>
        {([{ open, period }]) => (
          <Card title={open ? "Mau pesan cireng?" : "Pemesanan ditutup"}>
            {open ? (
              <>
                <p className="muted">Pilih rasa dan jumlah, bayar, lalu unggah buktinya.</p>
                <a className="button primary" href="#form">
                  Pesan sekarang
                </a>
              </>
            ) : (
              <p className="muted">
                {period
                  ? `${period.name} dibuka mulai ${formatDate(period.openDate)}.`
                  : "Jadwal berikutnya belum ada. Coba lagi nanti."}
              </p>
            )}
          </Card>
        )}
      </Loadable>
      <Card title="Diminta mengirim bukti bayar?">
        <p className="muted">Siapkan kode dari Cireng 94 Naga dan nomor kontak Anda.</p>
        <a className="button" href="#bayar-ulang">
          Kirim bukti baru
        </a>
      </Card>
      {!preview && (
        <p className="muted centered">
          Admin atau Staf? <a href="#masuk">Masuk</a>
        </p>
      )}
    </CustomerPage>
  );
}
