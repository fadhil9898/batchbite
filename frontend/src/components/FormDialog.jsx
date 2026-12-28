import { useEffect, useId, useRef } from "react";
import { FormErrorsContext } from "../lib/contexts";
import { useForm } from "../lib/useForm";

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
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function cancel(event) {
    event.preventDefault();
    if (!saving) onClose();
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} onCancel={cancel}>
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
          <button className={`button ${danger ? "danger" : "primary"}`} disabled={saving}>
            {saving ? "Menyimpan..." : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
