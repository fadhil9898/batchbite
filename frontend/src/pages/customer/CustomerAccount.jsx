import { login, register } from "../../api";
import { Card, Field } from "../../components/ui";
import { useSession } from "../../lib/contexts";
import { isCustomer } from "../../lib/session";
import { useRoute } from "../../lib/useRoute";
import { contactDigits, hasErrors, required } from "../../lib/validation";
import { CustomerForm, CustomerPage } from "./parts";

const MIN_PASSWORD = 8;

// "#masuk-pesan" dan "#daftar-pesan" dibuka dari form pesanan, jadi setelah berhasil kembali ke sana.
const useFromOrder = () => useRoute().hash.endsWith("-pesan");

function StaffNotice() {
  return (
    <div className="notice amber">
      Kamu sedang masuk sebagai Admin atau Staf. Masuk dengan akun pelanggan akan mengganti sesi itu di browser ini.
    </div>
  );
}

function checkPassword(errors, values) {
  if (!errors.password && values.password.length < MIN_PASSWORD) {
    errors.password = `Password minimal ${MIN_PASSWORD} karakter.`;
  }
}

export function CustomerLogin({ preview }) {
  const { signIn, loginNotice } = useSession();
  const fromOrder = useFromOrder();

  async function submit(values) {
    const errors = required(values, "username", "password");
    checkPassword(errors, values);
    if (hasErrors(errors)) return errors;

    const data = await login(values.username.trim(), values.password);
    if (!isCustomer(data)) return { form: "Ini akun Admin atau Staf. Masuk lewat halaman Admin dan Staf." };
    signIn(data, fromOrder ? "form" : undefined);
  }

  return (
    <CustomerPage
      title="Masuk"
      subtitle={fromOrder ? "Masuk dulu untuk memesan" : "Untuk melihat dan membayar pesanan Anda"}
      preview={preview}
      backHref={fromOrder ? "#form" : undefined}
    >
      {preview && <StaffNotice />}
      {loginNotice && <div className="notice red">{loginNotice}</div>}
      <CustomerForm submitLabel="Masuk" savingLabel="Memproses..." onSubmit={submit}>
        <Card>
          <Field label="Email" name="username" type="email" autoComplete="username" maxLength={50} />
          <Field label="Password" name="password" type="password" autoComplete="current-password" maxLength={72} />
        </Card>
      </CustomerForm>
      <p className="pill">
        Belum punya akun? <a href={fromOrder ? "#daftar-pesan" : "#daftar"}>Daftar</a>
      </p>
    </CustomerPage>
  );
}

export function CustomerRegister({ preview }) {
  const { signIn } = useSession();
  const fromOrder = useFromOrder();

  async function submit(values) {
    const errors = required(values, "name", "email", "contact", "password", "confirm");
    // Aturan email yang lengkap ada di backend, di sini hanya menangkap salah ketik yang jelas.
    if (!errors.email && !/^\S+@\S+\.\S+$/.test(values.email.trim())) errors.email = "Format email tidak valid.";
    if (!errors.contact && contactDigits(values.contact).length < 9) errors.contact = "Isi minimal 9 angka.";
    checkPassword(errors, values);
    if (!errors.confirm && !errors.password && values.confirm !== values.password) {
      errors.confirm = "Password tidak sama.";
    }
    if (hasErrors(errors)) return errors;

    signIn(
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        contact: values.contact.trim(),
        password: values.password,
      }),
      fromOrder ? "form" : undefined,
    );
  }

  return (
    <CustomerPage
      title="Daftar akun"
      subtitle={fromOrder ? "Daftar dulu untuk memesan" : "Pantau pesanan dan pembayaran di satu tempat"}
      preview={preview}
      backHref={fromOrder ? "#form" : undefined}
    >
      {preview && <StaffNotice />}
      <CustomerForm submitLabel="Daftar" savingLabel="Memproses..." onSubmit={submit}>
        <Card>
          <Field label="Nama" name="name" autoComplete="name" maxLength={100} />
          <Field label="Email" name="email" type="email" autoComplete="username" maxLength={50} />
          <Field label="Nomor kontak" name="contact" type="tel" autoComplete="tel" maxLength={30} />
          <Field
            label="Password (minimal 8 karakter)"
            name="password"
            type="password"
            autoComplete="new-password"
            maxLength={72}
          />
          <Field label="Ulangi password" name="confirm" type="password" autoComplete="new-password" maxLength={72} />
        </Card>
      </CustomerForm>
      <p className="pill">
        Sudah punya akun? <a href={fromOrder ? "#masuk-pesan" : "#masuk-pelanggan"}>Masuk</a>
      </p>
    </CustomerPage>
  );
}
