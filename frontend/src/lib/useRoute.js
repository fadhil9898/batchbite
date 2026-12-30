import { useEffect, useSyncExternalStore } from "react";
import { withTransition } from "./motion";

const subscribe = (callback) => {
  const change = () => withTransition(callback);
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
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
