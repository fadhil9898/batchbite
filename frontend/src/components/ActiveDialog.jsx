import { api } from "../api";
import { useSession } from "../lib/contexts";
import FormDialog from "./FormDialog";

// Konfirmasi menonaktifkan atau mengaktifkan produk, bahan, atau pelanggan.
// API tidak punya hapus, dan PUT meminta objek lengkap.
export default function ActiveDialog({ item, path, description, onClose, onSaved }) {
  const { notify } = useSession();
  const verb = item.active ? "Nonaktifkan" : "Aktifkan";

  async function submit() {
    await api(`${path}/${item.id}`, { method: "PUT", body: { ...item, active: !item.active } });
    notify(`${item.name} ${item.active ? "dinonaktifkan" : "diaktifkan"}.`);
    onSaved();
  }

  return (
    <FormDialog
      title={`${verb} ${item.name}?`}
      submitLabel={verb}
      danger={item.active}
      onSubmit={submit}
      onClose={onClose}
    >
      <p>{item.active ? description : "Data ini bisa dipakai lagi setelah diaktifkan."}</p>
    </FormDialog>
  );
}
