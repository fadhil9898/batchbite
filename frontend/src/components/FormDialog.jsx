import { useEffect, useId, useRef } from "react";
import { FormErrorsContext } from "../lib/contexts";
import { reducedMotion } from "../lib/motion";
import { useForm } from "../lib/useForm";

// Sama dengan batas dialog HP di index.css.
const PHONE = "(max-width: 860px)";

// onSubmit menerima isi form. Kembalikan objek { namaField: pesan } kalau ada yang salah.
// extraButton: tombol tambahan di sebelah tombol simpan.
export default function FormDialog({
  title,
  submitLabel = "Simpan",
  cancelLabel = "Batal",
  danger,
  extraButton,
  onSubmit,
  onClose,
  children,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const { formRef, errors, saving, submit } = useForm(onSubmit);

  useEffect(() => {
    const dialog = dialogRef.current;
    // Di HP kolom pertama tidak langsung dipilih. Kalau dipilih, keyboard muncul selagi dialog
    // masih bergerak, lalu HP menggeser halaman mengikuti posisi kolom yang belum tetap.
    const form = dialog.querySelector("form");
    form.inert = window.matchMedia(PHONE).matches;
    dialog.showModal();
    form.inert = false;
    return () => dialog.close();
  }, []);

  const closing = useRef(false);

  async function cancel(event) {
    event.preventDefault();
    if (saving || closing.current) return;
    closing.current = true;
    if (!reducedMotion()) {
      const away = { opacity: 0, transform: "translateY(24px) scale(0.97)" };
      await dialogRef.current.animate(away, { duration: 160, easing: "ease-in", fill: "forwards" }).finished;
    }
    onClose();
  }

  return (
    <dialog ref={dialogRef} tabIndex={-1} aria-labelledby={titleId} onCancel={cancel}>
      <form ref={formRef} onSubmit={submit} noValidate>
        <h2 id={titleId}>{title}</h2>
        <FormErrorsContext value={errors}>{children}</FormErrorsContext>
        {errors.form && (
          <p className="error" role="alert">
            {errors.form}
          </p>
        )}
        <div className="row end">
          {cancelLabel && (
            <button type="button" className="button" onClick={cancel} disabled={saving}>
              {cancelLabel}
            </button>
          )}
          {extraButton}
          <button className={`button ${danger ? "danger" : "primary"}`} disabled={saving} aria-busy={saving}>
            {saving ? "Menyimpan..." : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
