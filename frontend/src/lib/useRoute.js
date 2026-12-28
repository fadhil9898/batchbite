import { useEffect, useSyncExternalStore } from "react";

const subscribe = (callback) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};

// "#pesanan-12" menjadi { hash: "pesanan-12", page: "pesanan", id: "12" }.
export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);
  const name = hash.slice(1);
  const [page, id] = name.split("-");
  return { hash: name, page, id };
}
