import { useEffect, useSyncExternalStore } from "react";

const subscribe = (callback) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};

// "#pesanan-12" menjadi { page: "pesanan", id: "12" }.
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);
  const [page, id] = hash.slice(1).split("-");
  return { page, id };
}
