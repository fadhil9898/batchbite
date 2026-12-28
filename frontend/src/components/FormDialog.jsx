import { useEffect, useId, useRef, useState } from "react";
import { FormErrorsContext } from "../lib/contexts";
import { hasErrors } from "../lib/validation";

// onSubmit menerima isi form. Kembalikan objek { namaField: pesan } kalau ada yang salah.
// Galat dari API ditampilkan di field yang sesuai, atau di bawah form kalau tidak ada fieldnya.
export default function FormDialog({
  title,
  submitLabel = "Simpan",
  cancelLabel = "Batal",
  danger,
  onSubmit,
  onClose,
  children,
}) {
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const titleId = useId();
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (hasErrors(errors)) formRef.current.querySelector("[aria-invalid=true]")?.focus();
  }, [errors]);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    setSaving(true);
    try {
      const found = await onSubmit(Object.fromEntries(new FormData(form)));
      setErrors(found || {});
    } catch (error) {
      const fields = error.fields || {};
      const shown = Object.keys(fields).some((name) => form.elements.namedItem(name));
      setErrors(shown ? fields : { form: error.message });
    } finally {
      setSaving(false);
    }
  }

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
          <button type="button" className="button" onClick={cancel} disabled={saving}>
            {cancelLabel}
          </button>
          <button className={`button ${danger ? "danger" : "primary"}`} disabled={saving}>
            {saving ? "Menyimpan..." : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
