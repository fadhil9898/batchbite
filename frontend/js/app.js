/* Penyimpanan data contoh di browser (localStorage). Tidak dipakai untuk data asli. */
const Store = {
  KEY: 'batchbite-data-contoh',
  load() { try { const s = localStorage.getItem(this.KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  save(db) { try { localStorage.setItem(this.KEY, JSON.stringify(db)); } catch (e) { /* penyimpanan tidak tersedia */ } }
};

/*
 * app.js — halaman masuk gabungan. Satu login untuk pelanggan, admin, dan staf;
 * setelah masuk, tampilan dibuka sesuai peran akun.
 */
class App extends DCLogic {
  constructor(...args) {
    super(...args);
    const props = this.props || args[0] || {};
    const st = { localDb: Store.load() || BB.seed(), mode: 'login', role: 'admin', cid: 'c-sari', id: '', pass: '', show: false, err: '', n: 0 };
    const s = String(props.start || 'login');
    if (s === 'pelanggan') Object.assign(st, { mode: 'cust' });
    else if (s === 'admin') Object.assign(st, { mode: 'shop', role: 'admin' });
    else if (s === 'staf') Object.assign(st, { mode: 'shop', role: 'staf' });
    this.state = st;
  }
  componentDidMount() { const P = this.props || {}; if (this.shared() && !P.db) P.setDb(prev => prev || BB.seed()); }
  componentDidUpdate() { this.componentDidMount(); }
  shared() { const P = this.props || {}; return typeof P.setDb === 'function'; }
  db() { const P = this.props || {}; return (this.shared() ? P.db : this.state.localDb) || BB.seed(); }
  setDb(u) {
    const P = this.props || {};
    if (this.shared()) P.setDb(u);
    else this.setState(s => { const next = typeof u === 'function' ? u(s.localDb || BB.seed()) : u; Store.save(next); return { localDb: next }; });
  }
  enter(mode, extra) { this.setState(s => Object.assign({ mode, id: '', pass: '', err: '', show: false, n: s.n + 1 }, extra || {})); }
  login(idIn, passIn) {
    const id = String(idIn == null ? this.state.id : idIn).trim().toLowerCase();
    const pass = passIn == null ? this.state.pass : passIn;
    if (!id || !pass) { this.setState({ err: 'Isi email atau nomor WA dan kata sandi.' }); return; }
    const db = this.db();
    const u = db.users.find(x => x.email === id);
    if (u) {
      if (pass !== BB.DEMO_PASS) { this.setState({ err: 'Email/nomor WA atau kata sandi salah.' }); return; }
      if (u.status !== 'aktif') { this.setState({ err: 'Akun ' + u.name + ' dinonaktifkan admin. Hubungi admin toko.' }); return; }
      this.enter('shop', { role: u.role === 'admin' ? 'admin' : 'staf' });
      return;
    }
    const ph = BB.normPhone(id);
    const c = db.customers.find(x => x.hasAccount && ((x.email || '') === id || (ph.length >= 10 && x.phone === ph)));
    if (c && (pass === BB.DEMO_PASS || (!c.isSample && pass.length >= 6))) { this.enter('cust', { cid: c.id }); return; }
    this.setState({ err: 'Email/nomor WA atau kata sandi salah.' });
  }
  renderVals() {
    const self = this, st = this.state, P = this.props || {};
    const A = P.platform !== 'ios', wire = P.mode === 'wireframe';
    const ui = {
      bg: A ? '#FBF7EC' : '#F4F0E5',
      font: wire ? "'Balsamiq Sans', 'Comic Sans MS', cursive" : "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      display: wire ? "'Balsamiq Sans', 'Comic Sans MS', cursive" : "'Lilita One', 'Plus Jakarta Sans', sans-serif",
      filter: wire ? 'grayscale(1) contrast(0.96)' : 'none',
      input: A ? 'height:52px;padding:0 14px;border:1px solid #B8AD92;border-radius:10px;background:#FFFDF7' : 'height:44px;padding:0 14px;border:1px solid #E2D9C3;border-radius:10px;background:#FFFFFF',
      label: A ? 'color:#3F4A12;font-weight:700' : 'color:#6E6250;font-weight:600',
      btn: A ? 'height:48px;border-radius:999px' : 'height:50px;border-radius:12px',
      safeTop: A ? '24px' : '47px', safeB: A ? '16px' : '28px'
    };
    if (P.platform === 'web') { ui.input = 'height:46px;padding:0 14px;border:1px solid #CFC5AA;border-radius:10px;background:#FFFFFF'; ui.label = 'color:#3F4A12;font-weight:700'; }
    const back = () => self.enter('login');
    return {
      ui, v: { img: !wire, wire }, platform: A ? 'android' : 'ios', mode: wire ? 'wireframe' : 'mockup',
      isLogin: st.mode === 'login', isCust: st.mode === 'cust', isShop: st.mode === 'shop', isReg: st.mode === 'reg',
      shopKey: st.mode === 'shop' && st.role === 'admin', shopStaf: st.mode === 'shop' && st.role === 'staf',
      cid: st.cid, db: this.db(), setDb: u => self.setDb(u), back,
      id: st.id, pass: st.pass, type: st.show ? 'text' : 'password', hidden: !st.show, shown: st.show, showLabel: st.show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi',
      toggle: () => self.setState(s => ({ show: !s.show })), onId: e => { const v = e.target.value; self.setState({ id: v, err: '' }); }, onPass: e => { const v = e.target.value; self.setState({ pass: v, err: '' }); },
      err: st.err, hasErr: !!st.err, submit: () => self.login(),
      dCust: () => self.login('sari@contoh.id', BB.DEMO_PASS), dAdmin: () => self.login('admin@contoh.id', BB.DEMO_PASS), dStaf: () => self.login('staf@contoh.id', BB.DEMO_PASS), dOff: () => self.login('rani@contoh.id', BB.DEMO_PASS),
      reg: () => self.enter('reg')
    };
  }
}

// Daftarkan komponen lalu pasang aplikasi ke <div id="app">.
Engine.register('App', App, VIEWS.login);
Engine.register('PelangganWeb', PelangganApp, VIEWS.pelanggan);
Engine.register('Web', AdminApp, VIEWS.admin);
Engine.mount(document.getElementById('app'), 'App', { platform: 'web', start: 'login', mode: 'mockup' });
