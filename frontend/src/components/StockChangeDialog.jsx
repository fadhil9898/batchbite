import { useState } from "react";
import { api } from "../api";
import { useSession } from "../lib/contexts";
import { formatNumber } from "../lib/format";
import { checkNumber, hasErrors, required } from "../lib/validation";
import FormDialog from "./FormDialog";
import { Field, SegmentField, SelectField } from "./ui";

const COUNT = "HITUNG";
const MODES = [
  ["MASUK", "Tambah"],
  ["KELUAR", "Kurangi"],
  [COUNT, "Hitung fisik"],
];
const REASONS = ["Pembelian bahan", "Dipakai produksi", "Rusak atau kedaluwarsa"];
const COUNT_REASON = "Selisih hitung fisik";
const MAX_NOTE = 255;

export default function StockChangeDialog({ ingredient, ingredients, onClose, onSaved }) {
  const { notify } = useSession();
  const [mode, setMode] = useState("MASUK");
  const [ingredientId, setIngredientId] = useState(String(ingredient?.id ?? ingredients[0].id));
  const selected = ingredients.find((i) => String(i.id) === ingredientId);
  const isCount = mode === COUNT;

  async function submit(values) {
    const amountField = isCount ? "countedBalance" : "quantity";
    const errors = required(values, amountField);
    checkNumber(errors, values, amountField, { allowZero: isCount });
    if (!isCount && !values.reason) errors.reason = "Alasan wajib dipilih.";

    // API hanya punya satu kolom catatan, jadi alasan dan catatan digabung.
    const note = [isCount ? COUNT_REASON : values.reason, values.extra.trim()].filter(Boolean).join(" · ");
    if (note.length > MAX_NOTE) errors.extra = "Catatan terlalu panjang.";
    if (hasErrors(errors)) return errors;

    const path = `/api/ingredients/${ingredientId}`;
    if (isCount) {
      await api(`${path}/stock-adjustments`, {
        method: "POST",
        body: { countedBalance: Number(values.countedBalance), reason: note },
      });
    } else {
      await api(`${path}/stock-movements`, {
        method: "POST",
        body: { type: mode, quantity: Number(values.quantity), note },
      });
    }
    notify("Stok diperbarui dan masuk riwayat.");
    onSaved();
  }

  return (
    <FormDialog title="Ubah stok" onSubmit={submit} onClose={onClose}>
      <SelectField
        label="Bahan"
        name="ingredientId"
        options={ingredients.map((i) => [i.id, `${i.name} (saldo ${formatNumber(i.stockBalance)} ${i.unit})`])}
        value={ingredientId}
        onChange={(e) => setIngredientId(e.target.value)}
      />
      <SegmentField label="Perubahan" name="mode" options={MODES} value={mode} onChange={setMode} />
      {isCount ? (
        <Field key="count" label={`Saldo hasil hitung (${selected.unit})`} name="countedBalance" type="number" />
      ) : (
        <>
          <Field key="quantity" label={`Jumlah (${selected.unit})`} name="quantity" type="number" />
          <SegmentField label="Alasan" name="reason" options={REASONS.map((reason) => [reason, reason])} />
        </>
      )}
      <Field label="Catatan (opsional)" name="extra" maxLength={200} />
    </FormDialog>
  );
}
