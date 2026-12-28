import { useState } from "react";

// Filter diingat selama aplikasi terbuka, supaya tidak hilang saat membuka detail lalu kembali.
const saved = new Map();

export function saveFilters(page, values) {
  saved.set(page, values);
}

export function clearFilters() {
  saved.clear();
}

export function useFilters(page, defaults) {
  const [filters, setFilters] = useState(() => ({ ...defaults, ...saved.get(page) }));

  function update(changes) {
    const next = { ...filters, ...changes };
    saved.set(page, next);
    setFilters(next);
  }

  return [filters, update];
}
