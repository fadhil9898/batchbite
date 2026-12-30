import { Card, Loadable } from "../../components/ui";
import { useSession } from "../../lib/contexts";
import { formatDate } from "../../lib/format";
import { isCustomer } from "../../lib/session";
import { useApi } from "../../lib/useApi";
import AccountOrderForm from "./AccountOrderForm";
import { CustomerPage } from "./parts";

// Pengganti form untuk yang belum masuk sebagai pelanggan.
function LoginFirst({ preview }) {
  return (
    <Card title="Masuk dulu untuk memesan">
      <p>
        Pesanan hanya bisa dibuat dengan akun pelanggan, supaya status dan pembayarannya bisa Anda pantau. Belum punya
        akun? Daftar dulu, lalu Anda langsung kembali ke form pesanan.
      </p>
      <div className="row">
        <a className="button primary" href="#masuk-pesan">
          Masuk
        </a>
        <a className="button" href="#daftar-pesan">
          Daftar
        </a>
      </div>
      {preview && (
        <p className="muted">
          Kamu masuk sebagai Admin atau Staf. Untuk mencatat pesanan pelanggan, pakai <a href="#pesanan">menu Pesanan</a>.
        </p>
      )}
    </Card>
  );
}

export default function CustomerOrder({ preview }) {
  const { user } = useSession();
  const request = useApi(["/api/public/order-form"]);
  const form = request.data?.[0];
  const closed = form && !form.open;

  return (
    <CustomerPage
      title={closed ? "Pemesanan ditutup" : "Pesan Cireng 94 Naga"}
      subtitle={form?.open ? `${form.period.name} · sampai ${formatDate(form.period.closeDate)}` : ""}
      preview={preview}
    >
      <Loadable request={request}>
        {([data]) => {
          if (!data.open) {
            return (
              <Card>
                <p>
                  {data.period
                    ? `Pemesanan ${data.period.name} dibuka mulai ${formatDate(data.period.openDate)}.`
                    : "Saat ini tidak ada periode pemesanan yang dibuka."}
                </p>
              </Card>
            );
          }
          return isCustomer(user) ? <AccountOrderForm form={data} /> : <LoginFirst preview={preview} />;
        }}
      </Loadable>
    </CustomerPage>
  );
}
