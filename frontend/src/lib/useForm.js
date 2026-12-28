import { useEffect, useRef, useState } from "react";
import { hasErrors } from "./validation";

// onSubmit menerima isi form. Kembalikan objek { namaField: pesan } kalau ada yang salah.
// Galat dari API ditampilkan di field yang sesuai, atau di errors.form kalau tidak ada fieldnya.
export function useForm(onSubmit) {
  const formRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (hasErrors(errors)) formRef.current?.querySelector("[aria-invalid=true]")?.focus();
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

  return { formRef, errors, saving, submit };
}
