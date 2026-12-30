import { useState } from "react";
import { api } from "../api";
import ActiveDialog from "../components/ActiveDialog";
import FormDialog from "../components/FormDialog";
import { Avatar, Card, Empty, Field, Loadable, PageHeader, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatNumber, formatRupiah, sumBy } from "../lib/format";
import { outstanding } from "../lib/orders";
import { useApi } from "../lib/useApi";
import { saveFilters, useFilters } from "../lib/useFilters";
import { contactDigits, hasErrors, required } from "../lib/validation";

const PATH = "/api/customers";

const newestFirst = (a, b) =>
  (b.createdAt || "").localeCompare(a.createdAt || "") || b.id - a.id;

function CustomerDialog({ customer, customers, onClose, onSaved }) {
  const { notify } = useSession();

  async function submit(values) {
    const errors = required(values, "name", "contact");
    if (!errors.contact) {
      const digits = contactDigits(values.contact);
      const taken = customers.find((c) => c.id !== customer?.id && contactDigits(c.contact) === digits);
      if (digits.length < 9) errors.contact = "Nomor kontak tidak valid.";
      else if (taken) errors.contact = `Kontak sudah dipakai ${taken.name}.`;
    }
    if (hasErrors(errors)) return errors;

    const body = { name: values.name.trim(), contact: values.contact.trim(), active: customer?.active ?? true };
    if (customer) await api(`${PATH}/${customer.id}`, { method: "PUT", body });
    else await api(PATH, { method: "POST", body });
    notify("Pelanggan tersimpan.");
    onSaved();
  }

  return (
    <FormDialog title={customer ? "Edit pelanggan" : "Tambah pelanggan"} onSubmit={submit} onClose={onClose}>
      <Field label="Nama" name="name" maxLength={255} defaultValue={customer?.name} />
      <Field label="Nomor kontak" name="contact" type="tel" maxLength={255} defaultValue={customer?.contact} />
    </FormDialog>
  );
}

function openHistory(customer) {
  saveFilters("riwayat", { customerId: String(customer.id) });
  window.location.hash = "riwayat";
}

export default function Customers() {
  const { isAdmin } = useSession();
  const [dialog, setDialog] = useState(null);
  const [filters, setFilters] = useFilters("pelanggan", { search: "" });
  const request = useApi([`${PATH}?includeInactive=true`, "/api/orders"]);
  const customers = request.data?.[0];

  const close = () => setDialog(null);
  function saved() {
    close();
    request.reload();
  }

  return (
    <>
      <PageHeader title="Pelanggan" subtitle="Dipakai saat mencatat pesanan.">
        {isAdmin && (
          <button
            type="button"
            className="button primary"
            disabled={!customers}
            onClick={() => setDialog({ type: "form" })}
          >
            Tambah pelanggan
          </button>
        )}
      </PageHeader>
      <Loadable request={request}>
        {([list, orders]) => {
          const search = filters.search.trim().toLowerCase();
          const shown = list
            .filter((c) => `${c.name} ${c.contact}`.toLowerCase().includes(search))
            .sort(newestFirst);
          return (
            <Card>
              <Field
                label="Cari"
                name="search"
                type="search"
                placeholder="Nama atau kontak"
                value={filters.search}
                onChange={(e) => setFilters({ search: e.target.value })}
              />
              <div>
                {shown.map((customer) => {
                  const own = orders.filter((order) => order.customerId === customer.id);
                  return (
                    <div className="item with-actions" key={customer.id}>
                      <Avatar name={customer.name} />
                      <span className="item-main">
                        <b>{customer.name}</b>
                        <small>{customer.contact}</small>
                      </span>
                      <span className="item-side">
                        {formatNumber(own.length)} pesanan
                        <small>Sisa {formatRupiah(sumBy(own, outstanding))}</small>
                        {!customer.active && <Tag tone="red">Nonaktif</Tag>}
                        {!customer.active && !isAdmin && <small>Diaktifkan lewat Admin</small>}
                      </span>
                      <span className="row">
                        <button type="button" className="button small" onClick={() => openHistory(customer)}>
                          Riwayat
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              className="button small"
                              onClick={() => setDialog({ type: "form", item: customer })}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={`button small ${customer.active ? "danger" : ""}`}
                              onClick={() => setDialog({ type: "active", item: customer })}
                            >
                              {customer.active ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
                {shown.length === 0 && (
                  <Empty>{list.length ? "Tidak ada pelanggan yang cocok." : "Belum ada pelanggan."}</Empty>
                )}
              </div>
            </Card>
          );
        }}
      </Loadable>
      {dialog?.type === "form" && (
        <CustomerDialog customer={dialog.item} customers={customers} onClose={close} onSaved={saved} />
      )}
      {dialog?.type === "active" && (
        <ActiveDialog
          item={dialog.item}
          path={PATH}
          description="Pelanggan tidak bisa dipilih lagi di pesanan baru. Riwayat pesanannya tetap ada."
          onClose={close}
          onSaved={saved}
        />
      )}
    </>
  );
}
