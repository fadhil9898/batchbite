import { useContext, useState } from "react";
import logo from "../../assets/logo.png";
import qris from "../../assets/qris.png";
import Photo from "../../components/Photo";
import { FormErrorsContext } from "../../lib/contexts";
import { formatRupiah } from "../../lib/format";
import { preparePhoto } from "../../lib/photo";
import { useForm } from "../../lib/useForm";

// preview: halaman dibuka oleh Admin atau Staf yang sedang login.
export function CustomerPage({ title, subtitle, preview, onBack, home = false, children }) {
  return (
    <>
      {preview && (
        <div className="preview-bar">
          Tampilan pelanggan
          <a className="button small" href="#pesanan">
            Kembali ke dashboard
          </a>
        </div>
      )}
      <main className="customer">
        <header className="customer-header">
          {home && <img src={logo} alt="" />}
          {onBack && (
            <button type="button" className="back" onClick={onBack}>
              ‹ Kembali
            </button>
          )}
          {!home && !onBack && (
            <a className="back" href="#pesan">
              ‹ Kembali
            </a>
          )}
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </header>
        {children}
      </main>
    </>
  );
}

export function CustomerForm({ submitLabel, onSubmit, children }) {
  const { formRef, errors, saving, submit } = useForm(onSubmit);
  return (
    <form ref={formRef} className="stack" onSubmit={submit} noValidate>
      <FormErrorsContext value={errors}>{children}</FormErrorsContext>
      {errors.form && (
        <p className="error" role="alert">
          {errors.form}
        </p>
      )}
      <button className="button primary" disabled={saving}>
        {saving ? "Mengirim..." : submitLabel}
      </button>
    </form>
  );
}

export function Qris({ amount }) {
  return (
    <div className="qris">
      <strong>94 Dragon, Makanan</strong>
      <img src={qris} width="280" height="280" alt="Kode QRIS pembayaran 94 Dragon, Makanan" />
      <small>Pindai, lalu masukkan nominal</small>
      <b>{formatRupiah(amount)}</b>
    </div>
  );
}

// photo: hasil preparePhoto, atau null.
export function PhotoField({ photo, onChange }) {
  const error = useContext(FormErrorsContext).photo;
  const [problem, setProblem] = useState("");
  const message = problem || (photo ? "" : error);

  async function choose(event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    try {
      onChange(await preparePhoto(file));
      setProblem("");
    } catch (err) {
      setProblem(err.message);
    }
  }

  return (
    <div className="field">
      Foto bukti bayar
      {photo && <Photo src={photo.preview} alt="Pratinjau bukti bayar" />}
      <div className="row">
        <label className={`button upload ${photo ? "" : "cheese"}`}>
          {photo ? "Ganti foto" : "Pilih foto bukti"}
          <input type="file" accept="image/*" aria-invalid={Boolean(message)} onChange={choose} />
        </label>
        {photo && (
          <button type="button" className="button danger" onClick={() => onChange(null)}>
            Hapus foto
          </button>
        )}
      </div>
      <small>{photo ? photo.name : "JPG, PNG, atau WebP. Screenshot juga bisa."}</small>
      {message && <span className="error">{message}</span>}
    </div>
  );
}
