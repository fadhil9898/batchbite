import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

// Untuk halaman pesanan, yang bisa diubah Admin, Staf, dan pelanggan dari layar masing-masing.
export const ORDER_REFRESH = { refreshMs: 15000 };

// Mengambil beberapa path GET sekaligus. `data` berisi hasilnya dengan urutan yang sama.
// Saat path berubah, data lama tetap ditampilkan sampai data baru datang.
// refreshMs: ambil ulang diam-diam tiap sekian milidetik dan saat halaman dibuka lagi, untuk data
// yang bisa diubah orang lain. Kalau gagal, data yang sudah tampil dibiarkan.
export function useApi(paths, { refreshMs = 0 } = {}) {
  const key = JSON.stringify(paths);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ data: null, error: null, request: null });
  const request = `${version}:${key}`;

  useEffect(() => {
    let active = true;
    Promise.all(JSON.parse(key).map((path) => api(path))).then(
      (data) => active && setResult({ data, error: null, request }),
      (error) => active && setResult({ data: null, error, request }),
    );
    return () => {
      active = false;
    };
  }, [key, request]);

  useEffect(() => {
    if (!refreshMs) return;
    let active = true;
    let busy = false;
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const data = await Promise.all(JSON.parse(key).map((path) => api(path)));
        if (active) setResult({ data, error: null, request });
      } catch {
        // Dicoba lagi di putaran berikutnya.
      } finally {
        busy = false;
      }
    }
    const timer = setInterval(refresh, refreshMs);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [key, request, refreshMs]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: result.data, error: result.error, loading: result.request !== request, reload };
}

export function withQuery(path, params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== ""));
  return query.size ? `${path}?${query}` : path;
}
