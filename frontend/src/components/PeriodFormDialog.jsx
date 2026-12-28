import { api } from "../api";
import { toIsoDate } from "../lib/format";
import { hasErrors, required } from "../lib/validation";
import FormDialog from "./FormDialog";
import { Field } from "./ui";

export default function PeriodFormDialog({ onClose, onSaved }) {
  async function submit(values) {
    const errors = required(values, "name", "openDate", "closeDate");
    if (!errors.openDate && !errors.closeDate && values.closeDate < values.openDate) {
      errors.closeDate = "Tidak boleh sebelum tanggal buka.";
    }
    if (hasErrors(errors)) return errors;
    onSaved(await api("/api/po-periods", { method: "POST", body: { ...values, name: values.name.trim() } }));
  }

  return (
    <FormDialog title="Buat periode PO" onSubmit={submit} onClose={onClose}>
      <Field label="Nama periode" name="name" maxLength={255} />
      <Field label="Tanggal buka" name="openDate" type="date" defaultValue={toIsoDate(new Date())} />
      <Field label="Tanggal tutup" name="closeDate" type="date" />
    </FormDialog>
  );
}
