// Pemeriksaan awal di browser. Aturan yang menentukan tetap di backend.
// Nama field sama dengan nama field API supaya pesan dari backend tampil di isian yang tepat.

export function required(values, ...names) {
  const errors = {};
  for (const name of names) {
    if (!String(values[name] ?? "").trim()) errors[name] = "Wajib diisi.";
  }
  return errors;
}

export function checkNumber(errors, values, name, { allowZero = false } = {}) {
  if (errors[name]) return;
  const value = Number(values[name]);
  if (!Number.isFinite(value)) errors[name] = "Isi dengan angka.";
  else if (value < 0) errors[name] = "Tidak boleh negatif.";
  else if (value === 0 && !allowZero) errors[name] = "Isi angka lebih dari 0.";
  else if (!/^\d+(\.\d{1,2})?$/.test(String(values[name]))) errors[name] = "Maksimal 2 angka di belakang koma.";
}

export const hasErrors = (errors) => Object.keys(errors).length > 0;

export const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// 0812-3456, +62 812 3456, dan 08123456 dianggap kontak yang sama.
export const contactDigits = (contact) => contact.replace(/\D/g, "").replace(/^62/, "0");
