import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setOnSessionExpired } from "./api";
import { Layout, MoreMenu } from "./components/Layout";
import { SessionContext } from "./lib/contexts";
import { clearFilters } from "./lib/useFilters";
import { useRoute } from "./lib/useRoute";
import Login from "./Login";
import { CustomerHome, CustomerOrder, CustomerRepayment } from "./pages/customer";
import Customers from "./pages/Customers";
import OrderDetail from "./pages/OrderDetail";
import Orders from "./pages/Orders";
import Periods from "./pages/Periods";
import Production from "./pages/Production";
import Products from "./pages/Products";
import SalesHistory from "./pages/SalesHistory";
import Stock from "./pages/Stock";

const PAGES = {
  pesanan: Orders,
  produksi: Production,
  stok: Stock,
  produk: Products,
  pelanggan: Customers,
  riwayat: SalesHistory,
  periode: Periods,
  lainnya: MoreMenu,
};

// Halaman pelanggan, bisa dibuka tanpa login.
const PUBLIC_PAGES = {
  pesan: CustomerHome,
  form: CustomerOrder,
  "bayar-ulang": CustomerRepayment,
};

function readStoredUser() {
  const raw = localStorage.getItem("user");
  const token = localStorage.getItem("token");
  if (!raw || !token) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(readStoredUser);
  const [loginNotice, setLoginNotice] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const route = useRoute();

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 6000);
  }, []);

  const logout = useCallback((notice = "") => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearFilters();
    setToast("");
    setLoginNotice(notice);
    setUser(null);
    // Alamat kosong membuka form pesanan, jadi arahkan ke layar Masuk.
    if (!window.location.hash) window.location.hash = "masuk";
  }, []);

  useEffect(() => {
    setOnSessionExpired(logout);
  }, [logout]);

  const session = useMemo(() => ({ user, isAdmin: user?.role === "ADMIN", notify }), [user, notify]);

  // Tampilan awal: form pesanan, atau Pesanan kalau Admin atau Staf sudah login.
  const publicPage = route.hash || (user ? "" : "form");
  if (Object.hasOwn(PUBLIC_PAGES, publicPage)) {
    const PublicPage = PUBLIC_PAGES[publicPage];
    return <PublicPage key={publicPage} preview={Boolean(user)} />;
  }

  if (!user) return <Login notice={loginNotice} onLogin={setUser} />;

  const page = Object.hasOwn(PAGES, route.page) ? route.page : "pesanan";
  const Page = PAGES[page];
  const handleLogout = () => logout();

  return (
    <SessionContext value={session}>
      <Layout page={page} onLogout={handleLogout}>
        {page === "pesanan" && route.id ? (
          <OrderDetail key={route.id} id={route.id} />
        ) : (
          <Page key={page} onLogout={handleLogout} />
        )}
      </Layout>
      <div role="status">{toast && <div className="toast">{toast}</div>}</div>
    </SessionContext>
  );
}
