import { Card, Loadable } from "../../components/ui";
import { useSession } from "../../lib/contexts";
import { formatDate } from "../../lib/format";
import { isCustomer } from "../../lib/session";
import { useApi } from "../../lib/useApi";
import { CustomerPage } from "./parts";

function AccountCard({ user }) {
  if (isCustomer(user)) {
    return (
      <Card title={`Halo, ${user.name || user.username}`}>
        <a className="button" href="#pesananku">
          Pesanan saya
        </a>
      </Card>
    );
  }
  return (
    <Card title="Akun pelanggan">
      <p className="muted">Pantau status pesanan dan kirim bukti bayar tanpa kode.</p>
      <div className="row">
        <a className="button" href="#masuk-pelanggan">
          Masuk
        </a>
        <a className="button" href="#daftar">
          Daftar
        </a>
      </div>
    </Card>
  );
}

export default function CustomerHome({ preview }) {
  const { user } = useSession();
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
                <p className="muted">
                  {isCustomer(user)
                    ? "Pilih rasa dan jumlah, lalu bayar dari rincian pesanan."
                    : "Masuk atau daftar akun dulu, lalu pilih rasa dan jumlahnya."}
                </p>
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
      <AccountCard user={user} />
      <Card title="Diminta mengirim bukti bayar?">
        <p className="muted">Siapkan kode dari Cireng 94 Naga dan nomor kontak Anda.</p>
        <a className="button" href="#bayar-ulang">
          Kirim bukti baru
        </a>
      </Card>
      {!user && (
        <p className="pill">
          Admin atau Staf? <a href="#masuk">Masuk</a>
        </p>
      )}
    </CustomerPage>
  );
}
