import logo from "../assets/logo.png";
import { useSession } from "../lib/contexts";
import { roleLabel } from "../lib/format";
import Icon from "./Icon";
import ThemeSwitch from "./ThemeSwitch";

const MENU = [
  ["dashboard", "Dashboard", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"],
  ["pesanan", "Pesanan", "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"],
  ["produksi", "Produksi", "M4 11h16l-2 9H6zM8 11V7a4 4 0 018 0v4"],
  ["stok", "Stok", "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"],
  ["produk", "Produk", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],
  [
    "pelanggan",
    "Pelanggan",
    "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 010 7M19 15c2 1 3 3 3 6",
  ],
  ["riwayat", "Riwayat penjualan", "M4 12a8 8 0 108-8 8 8 0 00-7 4M4 4v4h4M12 8v5l3 2"],
  ["pesan", "Halaman pelanggan", "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"],
];
const ADMIN_MENU = [["periode", "Periode PO", "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4"]];
const TAB_COUNT = 4;
const ICON_MORE = "M4 7h16M4 12h16M4 17h16";
const ICON_LOGOUT = "M10 4H4v16h6M15 8l4 4-4 4M19 12H9";

export function Brand() {
  return (
    <div className="brand">
      <img src={logo} alt="" />
      <span>
        BatchBite<small>Cireng 94 Naga</small>
      </span>
    </div>
  );
}

function MenuLink({ item: [id, label, icon], page }) {
  return (
    <a href={`#${id}`} aria-current={page === id ? "page" : undefined}>
      <Icon path={icon} />
      {label}
    </a>
  );
}

export function Layout({ page, onLogout, children }) {
  const { user, isAdmin } = useSession();
  const tabs = MENU.slice(0, TAB_COUNT);
  const inTabs = tabs.some(([id]) => id === page);

  return (
    <div className="app">
      <nav className="sidebar" aria-label="Menu utama">
        <Brand />
        <p>Operasional</p>
        {MENU.map((item) => (
          <MenuLink key={item[0]} item={item} page={page} />
        ))}
        {isAdmin && <p>Administrasi</p>}
        {isAdmin && ADMIN_MENU.map((item) => <MenuLink key={item[0]} item={item} page={page} />)}
        <p>
          {user.username} ({roleLabel(user.role)})
        </p>
        <button type="button" onClick={onLogout}>
          <Icon path={ICON_LOGOUT} />
          Keluar
        </button>
        <ThemeSwitch showLabels />
      </nav>
      <div>
        <div className="topbar">
          <Brand />
          <span className="tag">{roleLabel(user.role)}</span>
        </div>
        <main>{children}</main>
      </div>
      <nav className="tabs" aria-label="Menu bawah">
        {tabs.map((item) => (
          <MenuLink key={item[0]} item={item} page={page} />
        ))}
        <a href="#lainnya" aria-current={inTabs ? undefined : "page"}>
          <Icon path={ICON_MORE} />
          Lainnya
        </a>
      </nav>
    </div>
  );
}

// Isi menu "Lainnya" di layar kecil.
export function MoreMenu({ onLogout }) {
  const { isAdmin } = useSession();
  const items = [...MENU.slice(TAB_COUNT), ...(isAdmin ? ADMIN_MENU : [])];

  return (
    <>
      <h1>Lainnya</h1>
      <section className="card">
        <div>
          {items.map(([id, label, icon]) => (
            <a key={id} className="item" href={`#${id}`}>
              <Icon path={icon} />
              <span className="item-main">
                <b>{label}</b>
              </span>
              ›
            </a>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Mode tampilan</h2>
        <ThemeSwitch showLabels />
      </section>
      <div className="row">
        <button type="button" className="button danger" onClick={onLogout}>
          Keluar
        </button>
      </div>
    </>
  );
}
