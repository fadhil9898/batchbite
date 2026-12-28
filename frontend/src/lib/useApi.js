import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

// Mengambil beberapa path GET sekaligus. `data` berisi hasilnya dengan urutan yang sama.
// Saat path berubah, data lama tetap ditampilkan sampai data baru datang.
export function useApi(paths) {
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

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: result.data, error: result.error, loading: result.request !== request, reload };
}

export function withQuery(path, params) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== ""));
  return query.size ? `${path}?${query}` : path;
}
