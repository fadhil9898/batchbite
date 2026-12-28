import { api } from "../api";
import { toIsoDate } from "../lib/format";
import { hasErrors, required } from "../lib/validation";
import FormDialog from "./FormDialog";
import { Field } from "./ui";

export default function PeriodFormDialog({ period, onClose, onSaved }) {
  async function submit(values) {
    const errors = required(values, "name", "openDate", "closeDate");
    if (!errors.openDate && !errors.closeDate && values.closeDate < values.openDate) {
      errors.closeDate = "Tidak boleh sebelum tanggal buka.";
    }
    if (hasErrors(errors)) return errors;

    const body = { ...values, name: values.name.trim(), status: period?.status ?? "OPEN" };
    const saved = period
      ? await api(`/api/po-periods/${period.id}`, { method: "PUT", body })
      : await api("/api/po-periods", { method: "POST", body });
    onSaved(period ? `Periode ${saved.name} tersimpan.` : `Periode ${saved.name} dibuka.`);
  }

  return (
    <FormDialog title={period ? `Ubah ${period.name}` : "Buat periode PO"} onSubmit={submit} onClose={onClose}>
      <Field label="Nama periode" name="name" maxLength={255} defaultValue={period?.name} />
      <Field
        label="Tanggal buka"
        name="openDate"
        type="date"
        defaultValue={period?.openDate ?? toIsoDate(new Date())}
      />
      <Field label="Tanggal tutup" name="closeDate" type="date" defaultValue={period?.closeDate} />
    </FormDialog>
  );
}
