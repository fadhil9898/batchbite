const BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const getToken = () => localStorage.getItem("token");

// Dipanggil saat backend menolak token (401). Diisi oleh App.jsx.
let onSessionExpired = () => {};
export function setOnSessionExpired(callback) {
  onSessionExpired = callback;
}

const FALLBACK_MESSAGES = {
  401: "Sesi berakhir. Silakan masuk lagi.",
  403: "Peran kamu tidak diizinkan membuka atau mengubah data ini.",
  404: "Data tidak ditemukan. Muat ulang halaman lalu coba lagi.",
};

// Mengembalikan isi respons. Kalau gagal, melempar Error:
// err.message untuk ditampilkan, err.fields untuk pesan per isian.
// body bisa objek biasa (dikirim sebagai JSON) atau FormData. blob: true untuk mengambil file.
export async function api(path, { method = "GET", body, blob = false } = {}) {
  const isForm = body instanceof FormData;
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body && !isForm ? JSON.stringify(body) : body,
    });
  } catch {
    throw new Error(`Tidak bisa terhubung ke backend (${BASE}). Pastikan backend sudah menyala.`);
  }

  if (res.ok && blob) return res.blob();

  // Sebagian respons error dari backend tidak punya isi.
  const data = await res.json().catch(() => null);
  if (res.ok) return data;

  const message =
    data?.message || FALLBACK_MESSAGES[res.status] || `Terjadi kesalahan di server (${res.status}).`;

  // 401 saat login berarti password salah, bukan sesi berakhir.
  if (res.status === 401 && path !== "/api/auth/login") onSessionExpired(message);

  const error = new Error(message);
  error.status = res.status;
  error.fields = {};
  if (res.status === 400 && data) {
    error.fields = { ...data };
    delete error.fields.message;
  }
  throw error;
}

export function login(username, password) {
  return api("/api/auth/login", { method: "POST", body: { username, password } });
}

export function register(body) {
  return api("/api/auth/register", { method: "POST", body });
}

// Bukti bayar dari akun pelanggan. fields: { amount, note }.
export function sendProof(orderId, fields, photo) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  body.append("image", photo, "bukti.jpg");
  return api(`/api/me/orders/${orderId}/proofs`, { method: "POST", body });
}

// Foto dikirim bersama data JSON dalam satu permintaan.
export function sendWithPhoto(path, data, photo) {
  const body = new FormData();
  body.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
  body.append("photo", photo, "bukti.jpg");
  return api(path, { method: "POST", body });
}
