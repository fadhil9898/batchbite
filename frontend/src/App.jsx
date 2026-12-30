import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { setOnSessionExpired } from "./api";
import { Layout, MoreMenu } from "./components/Layout";
import Sky from "./components/Sky";
import { SessionContext, useSession } from "./lib/contexts";
import { clearSession, isCustomer, readSession, saveSession } from "./lib/session";
import { clearFilters } from "./lib/useFilters";
import { useRoute } from "./lib/useRoute";
import Login from "./Login";
import {
  CustomerHome,
  CustomerLogin,
  CustomerOrder,
  CustomerRegister,
  CustomerRepayment,
  MyOrderDetail,
  MyOrders,
} from "./pages/customer";
import Customers from "./pages/Customers";
import Dashboard from "./pages/Dashboard";
import OrderDetail from "./pages/OrderDetail";
import Orders from "./pages/Orders";
import Periods from "./pages/Periods";
import Production from "./pages/Production";
import Products from "./pages/Products";
import SalesHistory from "./pages/SalesHistory";
import Stock from "./pages/Stock";

const TOAST_MS = 6000;

const PAGES = {
  dashboard: Dashboard,
  pesanan: Orders,
  produksi: Production,
  stok: Stock,
  produk: Products,
  pelanggan: Customers,
  riwayat: SalesHistory,
  periode: Periods,
  lainnya: MoreMenu,
};

// Halaman pelanggan, bisa dibuka tanpa login. Isi "form" sendiri meminta login pelanggan.
const PUBLIC_PAGES = {
  pesan: CustomerHome,
  form: CustomerOrder,
  "bayar-ulang": CustomerRepayment,
};

// Halaman akun untuk yang belum masuk sebagai pelanggan. "#pesananku" meminta masuk dulu.
const ACCOUNT_PAGES = {
  "masuk-pelanggan": CustomerLogin,
  daftar: CustomerRegister,
  pesananku: CustomerLogin,
  // Datang dari form pesanan: setelah masuk atau daftar, kembali ke form.
  "masuk-pesan": CustomerLogin,
  "daftar-pesan": CustomerRegister,
};

function CurrentPage({ route, user, onLogin }) {
  const { logout, loginNotice } = useSession();
  const customer = isCustomer(user);
  const preview = Boolean(user) && !customer;

  // Tampilan awal: form pesanan, atau Dashboard kalau Admin atau Staf sudah login.
  const publicPage = route.hash || (user ? "" : "form");
  if (Object.hasOwn(PUBLIC_PAGES, publicPage)) {
    const PublicPage = PUBLIC_PAGES[publicPage];
    return <PublicPage key={publicPage} preview={preview} />;
  }

  // Akun pelanggan tidak punya halaman lain selain pesanannya sendiri.
  if (customer) {
    return route.page === "pesananku" && route.id ? <MyOrderDetail key={route.id} id={route.id} /> : <MyOrders />;
  }

  const accountPage = route.page === "pesananku" ? route.page : route.hash;
  if (Object.hasOwn(ACCOUNT_PAGES, accountPage)) {
    const AccountPage = ACCOUNT_PAGES[accountPage];
    return <AccountPage key={accountPage} preview={preview} />;
  }

  if (!user) return <Login notice={loginNotice} onLogin={onLogin} />;

  const page = Object.hasOwn(PAGES, route.page) ? route.page : "dashboard";
  const Page = PAGES[page];
  const handleLogout = () => logout();

  return (
    <Layout page={page} onLogout={handleLogout}>
      {page === "pesanan" && route.id ? (
        <OrderDetail key={route.id} id={route.id} />
      ) : (
        <Page key={page} onLogout={handleLogout} />
      )}
    </Layout>
  );
}

export default function App() {
  const [user, setUser] = useState(readSession);
  const [loginNotice, setLoginNotice] = useState("");
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const route = useRoute();

  const notify = useCallback((message) => {
    setToast({ message, key: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const customer = isCustomer(user);

  const signIn = useCallback((data, nextPage = "pesananku") => {
    clearFilters();
    setLoginNotice("");
    setUser(saveSession(data));
    window.location.hash = nextPage;
  }, []);

  const logout = useCallback(
    (notice = "") => {
      clearSession();
      clearFilters();
      setToast(null);
      setLoginNotice(notice);
      setUser(null);
      // Alamat kosong membuka form pesanan, jadi arahkan ke layar Masuk yang sesuai.
      if (customer) window.location.hash = notice ? "masuk-pelanggan" : "pesan";
      else if (!window.location.hash) window.location.hash = "masuk";
    },
    [customer],
  );

  useEffect(() => {
    setOnSessionExpired(logout);
  }, [logout]);

  const session = useMemo(
    () => ({ user, isAdmin: user?.role === "ADMIN", notify, signIn, logout, loginNotice }),
    [user, notify, signIn, logout, loginNotice],
  );

  return (
    <SessionContext value={session}>
      <Sky />
      <CurrentPage route={route} user={user} onLogin={setUser} />
      <div role="status">{toast && (
          <div className="toast" key={toast.key}>
            {toast.message}
          </div>
        )}</div>
    </SessionContext>
  );
}
