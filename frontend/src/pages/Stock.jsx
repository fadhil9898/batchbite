import { useState } from "react";
import { api } from "../api";
import ActiveDialog from "../components/ActiveDialog";
import FormDialog from "../components/FormDialog";
import StockChangeDialog from "../components/StockChangeDialog";
import { Avatar, Card, Empty, Field, Loadable, PageHeader, SelectField, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatDate, formatNumber } from "../lib/format";
import { useApi } from "../lib/useApi";
import { useFilters } from "../lib/useFilters";
import { checkNumber, hasErrors, required, sameText } from "../lib/validation";

const PATH = "/api/ingredients";
const UNITS = ["kg", "gram", "liter", "ml", "buah", "pak"];
const HISTORY_PAGE = 30;
const MOVEMENT_TYPES = {
  MASUK: "Stok masuk",
  KELUAR: "Stok keluar",
  PENYESUAIAN: "Penyesuaian",
};

function IngredientDialog({ ingredient, ingredients, onClose, onSaved }) {
  const { notify } = useSession();
  const units = ingredient && !UNITS.includes(ingredient.unit) ? [ingredient.unit, ...UNITS] : UNITS;

  async function submit(values) {
    const errors = required(values, "name", "minStock", ...(ingredient ? [] : ["initialStock"]));
    checkNumber(errors, values, "minStock", { allowZero: true });
    if (!ingredient) checkNumber(errors, values, "initialStock", { allowZero: true });
    if (!errors.name && ingredients.some((i) => i.id !== ingredient?.id && sameText(i.name, values.name))) {
      errors.name = "Nama bahan sudah ada.";
    }
    if (hasErrors(errors)) return errors;

    const body = {
      name: values.name.trim(),
      unit: values.unit,
      minStock: Number(values.minStock),
      active: ingredient?.active ?? true,
    };
    if (ingredient) {
      await api(`${PATH}/${ingredient.id}`, { method: "PUT", body });
      notify("Bahan tersimpan.");
    } else {
      const created = await api(PATH, { method: "POST", body });
      notify(await recordInitialStock(created, Number(values.initialStock)));
    }
    onSaved();
  }

  return (
    <FormDialog title={ingredient ? "Edit bahan" : "Tambah bahan"} onSubmit={submit} onClose={onClose}>
      <Field label="Nama bahan" name="name" maxLength={255} defaultValue={ingredient?.name} />
      <SelectField
        label="Satuan"
        name="unit"
        options={units.map((unit) => [unit, unit])}
        defaultValue={ingredient?.unit ?? "kg"}
      />
      <Field label="Stok minimum" name="minStock" type="number" defaultValue={ingredient?.minStock ?? 1} />
      {!ingredient && <Field label="Stok awal" name="initialStock" type="number" defaultValue="0" />}
    </FormDialog>
  );
}

// Bahan baru selalu bersaldo 0 di API, jadi stok awal dicatat sebagai mutasi masuk.
// Bahannya sudah tersimpan di titik ini, jadi kegagalan mutasi tidak boleh mengulang pembuatan bahan.
async function recordInitialStock(ingredient, quantity) {
  if (quantity === 0) return "Bahan tersimpan.";
  try {
    await api(`${PATH}/${ingredient.id}/stock-movements`, {
      method: "POST",
      body: { type: "MASUK", quantity, note: "Stok awal" },
    });
    return "Bahan dan stok awal tersimpan.";
  } catch (error) {
    return `Bahan tersimpan, tetapi stok awalnya belum tercatat: ${error.message} Catat lewat Ubah stok.`;
  }
}

function signedQuantity(movement) {
  const change = movement.type === "KELUAR" ? -movement.quantity : movement.quantity;
  return `${change < 0 ? "−" : "+"}${formatNumber(Math.abs(change))} ${movement.unit}`;
}

function History({ ingredients }) {
  const [filters, setFilters] = useFilters("stok", { ingredientId: "", type: "" });
  const [limit, setLimit] = useState(HISTORY_PAGE);
  // API hanya punya riwayat per bahan, jadi riwayat semua bahan digabung di sini.
  const ids = filters.ingredientId ? [filters.ingredientId] : ingredients.map((i) => i.id);
  const query = filters.type ? `?type=${filters.type}` : "";
  const request = useApi(ids.map((id) => `${PATH}/${id}/stock-movements${query}`));

  function change(changes) {
    setLimit(HISTORY_PAGE);
    setFilters(changes);
  }

  return (
    <Card title="Riwayat stok">
      <div className="filters">
        <SelectField
          label="Bahan"
          name="ingredientId"
          options={[["", "Semua bahan"], ...ingredients.map((i) => [i.id, i.name])]}
          value={filters.ingredientId}
          onChange={(e) => change({ ingredientId: e.target.value })}
        />
        <SelectField
          label="Jenis perubahan"
          name="type"
          options={[["", "Semua jenis"], ...Object.entries(MOVEMENT_TYPES)]}
          value={filters.type}
          onChange={(e) => change({ type: e.target.value })}
        />
      </div>
      <Loadable request={request}>
        {(histories) => {
          const movements = histories
            .flat()
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
          return (
            <>
              <div>
                {movements.slice(0, limit).map((movement) => (
                  <div className="item" key={movement.id}>
                    <span className="item-main">
                      <b>
                        {movement.ingredientName}: {movement.note || MOVEMENT_TYPES[movement.type]}
                      </b>
                      <small>
                        {formatDate(movement.createdAt)} · {MOVEMENT_TYPES[movement.type]}
                      </small>
                    </span>
                    <span className="item-side">
                      {signedQuantity(movement)}
                      <small>Saldo {formatNumber(movement.balanceAfter)}</small>
                    </span>
                  </div>
                ))}
                {movements.length === 0 && <Empty>Belum ada perubahan stok.</Empty>}
              </div>
              {movements.length > limit && (
                <div className="row">
                  <button type="button" className="button" onClick={() => setLimit(limit + HISTORY_PAGE)}>
                    Tampilkan lebih banyak
                  </button>
                </div>
              )}
            </>
          );
        }}
      </Loadable>
    </Card>
  );
}

function IngredientRow({ ingredient, isLow, onOpen }) {
  const { isAdmin } = useSession();
  let status = { tone: "ok", label: "Aman" };
  if (!ingredient.active) status = { tone: "red", label: "Nonaktif" };
  else if (isLow) status = { tone: "amber", label: "Rendah" };

  return (
    <div className="item with-actions">
      <Avatar name={ingredient.name} />
      <span className="item-main">
        <b>{ingredient.name}</b>
        <small>
          Minimum {formatNumber(ingredient.minStock)} {ingredient.unit}
        </small>
      </span>
      <span className="item-side">
        {formatNumber(ingredient.stockBalance)} {ingredient.unit}
        <Tag tone={status.tone}>{status.label}</Tag>
      </span>
      <span className="row">
        {ingredient.active && (
          <button type="button" className="button small" onClick={() => onOpen("change", ingredient)}>
            Ubah stok
          </button>
        )}
        {isAdmin && (
          <>
            <button type="button" className="button small" onClick={() => onOpen("form", ingredient)}>
              Edit
            </button>
            <button
              type="button"
              className={`button small ${ingredient.active ? "danger" : ""}`}
              onClick={() => onOpen("active", ingredient)}
            >
              {ingredient.active ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </>
        )}
      </span>
    </div>
  );
}

export default function Stock() {
  const { isAdmin } = useSession();
  const [dialog, setDialog] = useState(null);
  const [version, setVersion] = useState(0);
  const request = useApi([`${PATH}?includeInactive=true`, `${PATH}/low-stock`]);
  const ingredients = request.data?.[0];
  const activeIngredients = (ingredients || []).filter((i) => i.active);

  const open = (type, item) => setDialog({ type, item });
  const close = () => setDialog(null);
  function saved() {
    close();
    setVersion((v) => v + 1);
    request.reload();
  }

  return (
    <>
      <PageHeader title="Stok bahan baku" subtitle="Setiap perubahan tercatat bersama alasannya.">
        <button
          type="button"
          className="button primary"
          disabled={activeIngredients.length === 0}
          onClick={() => open("change")}
        >
          Ubah stok
        </button>
        {isAdmin && (
          <button type="button" className="button" disabled={!ingredients} onClick={() => open("form")}>
            Tambah bahan
          </button>
        )}
      </PageHeader>
      <Loadable request={request}>
        {([list, lowStock]) => {
          const lowIds = new Set(lowStock.map((i) => i.id));
          return (
            <>
              {lowStock.map((i) => (
                <div className="notice amber" key={i.id}>
                  <b>{i.name}</b> tinggal {formatNumber(i.stockBalance)} {i.unit}. Batas minimum{" "}
                  {formatNumber(i.minStock)} {i.unit}.
                </div>
              ))}
              <Card title="Saldo bahan">
                <div>
                  {list.map((i) => (
                    <IngredientRow key={i.id} ingredient={i} isLow={lowIds.has(i.id)} onOpen={open} />
                  ))}
                  {list.length === 0 && <Empty>Belum ada bahan baku.</Empty>}
                </div>
              </Card>
              <History key={version} ingredients={list} />
            </>
          );
        }}
      </Loadable>
      {dialog?.type === "change" && (
        <StockChangeDialog
          ingredient={dialog.item}
          ingredients={activeIngredients}
          onClose={close}
          onSaved={saved}
        />
      )}
      {dialog?.type === "form" && (
        <IngredientDialog ingredient={dialog.item} ingredients={ingredients} onClose={close} onSaved={saved} />
      )}
      {dialog?.type === "active" && (
        <ActiveDialog
          item={dialog.item}
          path={PATH}
          description="Stok bahan ini tidak bisa diubah lagi selama nonaktif. Riwayat stoknya tetap tersimpan."
          onClose={close}
          onSaved={saved}
        />
      )}
    </>
  );
}
