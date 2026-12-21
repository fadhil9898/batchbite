/*
 * pelanggan.js — website pelanggan: daftar akun, pesan PO, bayar (BNI, QRIS, DANA),
 * kirim bukti bayar, status dan riwayat pesanan, profil.
 * Tampilannya ada di js/views/pelanggan-view.js.
 */
class PelangganApp extends DCLogic {
  constructor(...args) {
    super(...args);
    const props = this.props || args[0] || {};
    const base = {
      localDb: BB.seed(), authed: false, cid: props.cid || 'c-sari', stack: [{ s: 'login' }], pw: {},
      login: { id: '', pass: '', show: false, err: '' },
      reg: { name: '', phone: '', email: '', pass: '', address: '', show: false, err: '' },
      cart: PelangganApp.blankCart(false), cartErr: '', ordTab: 'aktif', lastOrder: '',
      pay: null, payErr: '', noteEdit: null, edit: null, editErr: '', dialog: null, toast: null, navOpen: false, vw: 0
    };
    this.state = Object.assign(base, PelangganApp.startState(String(props.start || 'login'), base.localDb));
    this.timer = null;
  }

  static platOf(p) { return (p && p.platform) || (typeof BB_DEFAULT_PLATFORM !== 'undefined' ? BB_DEFAULT_PLATFORM : 'android'); }

  static blankCart(demo) {
    const lines = {};
    ['p-keju', 'p-ayam', 'p-sosis', 'p-bakso', 'p-ori'].forEach(id => { lines[id] = { unit: 'porsi', qty: 0 }; });
    if (demo) { lines['p-keju'].qty = 2; lines['p-ayam'] = { unit: 'pcs', qty: 5 }; }
    return { lines, deliv: 'ambil', address: 'Jl. Melati 3', notes: demo ? 'Sausnya dipisah ya' : '' };
  }
  static payForm(orderId, db, filled) {
    const o = BB.byId(db.orders, orderId);
    const rem = o ? o.totalAmount - o.paidAmount - BB.pendingClaims(db, o.id) : 0;
    return { orderId, id: BB.uid('cl-'), method: 'transfer', amount: filled ? String(rem) : '', reference: filled ? 'TRX 10455' : '', proofName: filled ? 'bukti-transfer.jpg' : '' };
  }

  static startState(start, db0) {
    const [s, a, b] = start.split(':');
    const out = { authed: true };
    const at = '2026-12-18T10:30', by = 'cust:c-sari';
    switch (s) {
      case 'login': return { authed: false, stack: [{ s: 'login' }] };
      case 'register': return { authed: false, stack: [{ s: 'login' }, { s: 'register' }] };
      case 'register-only': return { authed: false, stack: [{ s: 'register' }] };
      case 'home': out.stack = [{ s: 'home' }]; if (a === 'closed') out.localDb = BB.apply(db0, { t: 'period.close', p: { periodId: 'per-12' }, at: '2026-12-18T10:00', by: 'u-dewi' }); break;
      case 'menu': out.stack = [{ s: 'menu' }]; out.cart = PelangganApp.blankCart(a === 'demo'); break;
      case 'confirm': out.stack = [{ s: 'menu' }, { s: 'confirm' }]; out.cart = PelangganApp.blankCart(true); break;
      case 'success': {
        const id = 'o-app-1';
        out.localDb = BB.apply(db0, { t: 'order.add', p: { id, periodId: 'per-12', customerId: 'c-sari', items: [{ productId: 'p-keju', unit: 'porsi', qty: 2 }, { productId: 'p-ayam', unit: 'pcs', qty: 5 }], notes: 'Sausnya dipisah ya' }, at, by });
        out.stack = [{ s: 'menu' }, { s: 'success', a: id }]; out.lastOrder = id; break;
      }
      case 'orders': out.stack = [{ s: 'orders' }]; if (a === 'riwayat') out.ordTab = 'riwayat'; break;
      case 'order': out.stack = [{ s: 'orders' }, { s: 'order', a: a || 'o-12-1' }]; break;
      case 'pay': out.stack = [{ s: 'orders' }, { s: 'order', a: a || 'o-12-1' }, { s: 'pay', a: a || 'o-12-1' }]; out.pay = PelangganApp.payForm(a || 'o-12-1', db0, b === 'filled'); break;
      case 'pending': {
        const oid = a || 'o-12-1';
        out.localDb = BB.apply(db0, { t: 'claim.add', p: { id: 'cl-app-1', orderId: oid, amount: 15000, method: 'qris', reference: '', proofName: 'bukti-qris.jpg' }, at, by });
        out.stack = [{ s: 'orders' }, { s: 'order', a: oid }]; break;
      }
      case 'profile': out.stack = [{ s: 'profile' }]; if (a === 'edit') out.edit = { name: 'Bu Sari', phone: '0812-0000-0001', address: 'Jl. Melati 3' }; break;
      default: out.stack = [{ s: 'home' }];
    }
    return out;
  }

  componentDidMount() {
    this.ensureShared();
    if (PelangganApp.platOf(this.props) === 'web' && typeof window !== 'undefined') {
      this.onResize = () => { if (window.innerWidth !== this.state.vw) this.setState({ vw: window.innerWidth }); };
      window.addEventListener('resize', this.onResize);
      this.onResize();
    }
  }
  componentDidUpdate() { this.ensureShared(); }
  componentWillUnmount() { if (this.timer) clearTimeout(this.timer); if (this.onResize) window.removeEventListener('resize', this.onResize); }
  ensureShared() { const P = this.props || {}; if (typeof P.setDb === 'function' && !P.db) P.setDb(prev => prev || BB.seed()); }
  db() { const P = this.props || {}; return typeof P.setDb === 'function' ? (P.db || this.state.localDb) : this.state.localDb; }
  commit(op) {
    const P = this.props || {};
    if (typeof P.setDb === 'function') P.setDb(prev => BB.apply(prev || this.state.localDb, op));
    else this.setState(s => ({ localDb: BB.apply(s.localDb, op) }));
  }
  run(t, p) {
    const op = { t, p, at: BB.nowIso(), by: 'cust:' + this.state.cid };
    const err = BB.check(this.db(), op);
    if (!err) this.commit(op);
    return err;
  }
  toast(text, kind) {
    if (this.timer) clearTimeout(this.timer);
    this.setState({ toast: { text, kind: kind || 'ok' } });
    this.timer = setTimeout(() => { this.timer = null; this.setState({ toast: null }); }, 2800);
  }
  go(s, a) { this.setState(st => ({ stack: st.stack.concat([{ s, a }]), dialog: null, navOpen: false, noteEdit: null })); }
  back() { this.setState(st => ({ stack: st.stack.length > 1 ? st.stack.slice(0, -1) : st.stack, dialog: null, noteEdit: null })); }
  tab(s) { this.setState({ stack: [{ s }], dialog: null, navOpen: false, edit: null }); }

  doLogin(idIn, passIn) {
    const db = this.db();
    const id = String(idIn == null ? this.state.login.id : idIn).trim().toLowerCase();
    const pass = passIn == null ? this.state.login.pass : passIn;
    if (!id || !pass) { this.setState(s => ({ login: Object.assign({}, s.login, { err: 'Isi email atau nomor WA dan kata sandi.' }) })); return; }
    const ph = BB.normPhone(id);
    const c = db.customers.find(x => x.hasAccount && ((x.email || '') === id || (ph.length >= 10 && x.phone === ph)));
    const okPass = c && (pass === (this.state.pw[c.id] || BB.DEMO_PASS));
    if (!okPass) { this.setState(s => ({ login: Object.assign({}, s.login, { err: 'Email/nomor WA atau kata sandi salah.' }) })); return; }
    this.setState({ authed: true, cid: c.id, stack: [{ s: 'home' }], login: { id: '', pass: '', show: false, err: '' } });
    this.toast('Selamat datang, ' + c.name);
  }
  doRegister() {
    const r = this.state.reg;
    const id = BB.uid('c-');
    const err = this.run('cust.register', { id, name: r.name, phone: r.phone, email: r.email, password: r.pass, address: r.address });
    if (err) { this.setState(s => ({ reg: Object.assign({}, s.reg, { err }) })); return; }
    const d = BB.normPhone(r.phone);
    const ex = this.db().customers.find(x => x.phone === d && !x.hasAccount);
    const cid = ex ? ex.id : id;
    this.setState(s => ({ authed: true, cid, stack: [{ s: 'home' }], pw: Object.assign({}, s.pw, { [cid]: r.pass }), reg: { name: '', phone: '', email: '', pass: '', address: '', show: false, err: '' } }));
    this.toast(ex ? 'Akun dibuat dan dihubungkan ke riwayat pesanan kamu' : 'Akun dibuat. Selamat datang!');
  }
  setLine(pid, patch) { this.setState(s => { const lines = Object.assign({}, s.cart.lines); lines[pid] = Object.assign({}, lines[pid], patch); return { cart: Object.assign({}, s.cart, { lines }), cartErr: '' }; }); }
  cartItems(db) {
    const c = this.state.cart;
    return BB.sortProducts(db.products.filter(p => p.isActive)).map(p => {
      const l = c.lines[p.id] || { unit: 'porsi', qty: 0 };
      const price = l.unit === 'porsi' ? p.pricePerPortion : p.pricePerPcs;
      return { p, unit: l.unit, qty: l.qty, price, sub: price * l.qty, pcs: l.qty * (l.unit === 'porsi' ? p.pcsPerPortion : 1) };
    });
  }
  toConfirm() {
    const db = this.db(), c = this.state.cart;
    const items = this.cartItems(db).filter(x => x.qty > 0);
    if (!BB.openPeriod(db)) { this.setState({ cartErr: 'PO sedang ditutup. Tunggu periode berikutnya dibuka.' }); return; }
    if (!items.length) { this.setState({ cartErr: 'Pilih minimal satu rasa.' }); return; }
    if (c.deliv === 'antar' && String(c.address || '').trim().length < 5) { this.setState({ cartErr: 'Isi alamat pengantaran.' }); return; }
    this.go('confirm');
  }
  sendOrder() {
    const db = this.db(), c = this.state.cart, per = BB.openPeriod(db);
    const items = this.cartItems(db).filter(x => x.qty > 0).map(x => ({ productId: x.p.id, unit: x.unit, qty: x.qty }));
    const id = BB.uid('o-');
    const notes = [String(c.notes || '').trim(), c.deliv === 'antar' ? 'Antar ke: ' + String(c.address).trim() : ''].filter(Boolean).join(' · ');
    const err = this.run('order.add', { id, periodId: per ? per.id : '', customerId: this.state.cid, items, deliveryMethod: c.deliv, notes });
    if (err) { this.toast(err, 'err'); return; }
    this.setState(s => ({ stack: [{ s: 'menu' }, { s: 'success', a: id }], lastOrder: id, cart: Object.assign(PelangganApp.blankCart(false), { address: s.cart.address }) }));
  }
  cancelOrder(o) {
    const close = () => this.setState({ dialog: null });
    this.setState({ dialog: { title: 'Batalkan ' + o.orderNo + '?', text: 'Pesanan yang dibatalkan tidak bisa dipulihkan. Kamu bisa membuat pesanan baru selama PO masih dibuka.', actions: [
      { label: 'Tidak', fn: close },
      { label: 'Ya, batalkan', kind: 'danger', fn: () => { close(); const err = this.run('order.status', { orderId: o.id, status: 'batal', reason: 'Dibatalkan pelanggan lewat aplikasi' }); this.toast(err || 'Pesanan dibatalkan', err ? 'err' : 'ok'); } }
    ] } });
  }
  sendPay() {
    const f = this.state.pay;
    const err = this.run('claim.add', { id: f.id, orderId: f.orderId, amount: BB.toInt(f.amount), method: f.method, reference: f.reference, proofName: f.proofName });
    if (err) { this.setState({ payErr: err }); return; }
    this.setState(s => ({ stack: s.stack.slice(0, -1), pay: null, payErr: '' }));
    this.toast('Bukti terkirim. Toko akan memeriksanya.');
  }
  saveProfile() {
    const e = this.state.edit;
    const c = BB.byId(this.db().customers, this.state.cid);
    const err = this.run('customer.save', { id: c.id, name: e.name, phone: e.phone, address: e.address, notes: c.notes });
    if (err) { this.setState({ editErr: err }); return; }
    this.setState({ edit: null, editErr: '' });
    this.toast('Profil disimpan');
  }

  renderVals() {
    const self = this, st = this.state, P = this.props || {};
    const PLAT = PelangganApp.platOf(P);
    const W = PLAT === 'web', A = PLAT === 'android', I = PLAT === 'ios';
    const wire = P.mode === 'wireframe';
    const db = this.db();
    const me = BB.byId(db.customers, st.cid) || db.customers[0];
    const per = BB.openPeriod(db);
    const top0 = st.stack[st.stack.length - 1] || { s: 'home' };
    const scr = st.authed ? top0.s : (top0.s === 'register' ? 'register' : 'login');
    const s = {}; ['login', 'register', 'home', 'menu', 'confirm', 'success', 'orders', 'order', 'pay', 'profile'].forEach(k => { s[k] = scr === k; });
    const ROOTS = ['home', 'menu', 'orders', 'profile'];
    const isRoot = st.stack.length === 1 && ROOTS.indexOf(scr) >= 0;
    const out = { s };

    const ui = {
      bg: W ? '#F4EFE2' : (A ? '#FBF7EC' : '#F4F0E5'),
      font: wire ? "'Balsamiq Sans', 'Comic Sans MS', cursive" : "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      display: wire ? "'Balsamiq Sans', 'Comic Sans MS', cursive" : "'Lilita One', 'Plus Jakarta Sans', sans-serif",
      filter: wire ? 'grayscale(1) contrast(0.96)' : 'none',
      card: W ? 'background:#FFFDF7;border:1px solid #E6DDC6;border-radius:16px' : (A ? 'background:#FFFDF7;border:1px solid #E9E0CA;border-radius:16px' : 'background:#FFFFFF;border:0;border-radius:12px'),
      input: A ? 'height:52px;padding:0 14px;border:1px solid #B8AD92;border-radius:10px;background:#FFFDF7' : (I ? 'height:44px;padding:0 14px;border:1px solid #E2D9C3;border-radius:10px;background:#FFFFFF' : 'height:44px;padding:0 14px;border:1px solid #CFC5AA;border-radius:10px;background:#FFFFFF'),
      label: A ? 'color:#3F4A12;font-weight:700' : (I ? 'color:#6E6250;font-weight:600' : 'color:#4F4636;font-weight:700'),
      btn: A ? 'height:48px;border-radius:999px' : (I ? 'height:50px;border-radius:12px' : 'height:46px;border-radius:10px'),
      sec: A ? 'margin:0;padding:20px 4px 8px;font-size:14px;font-weight:800;color:#56631A' : (I ? 'margin:0;padding:20px 16px 7px;font-size:13px;font-weight:600;color:#6E6250;text-transform:uppercase;letter-spacing:0.04em' : 'margin:0;padding:6px 0 4px;font-size:18px;font-weight:800;color:#2B2116'),
      seg: A ? 'padding:0;gap:0;border:1px solid #8C826C;border-radius:999px;background:transparent' : 'padding:2px;gap:2px;border:0;border-radius:9px;background:#E7E1D0',
      pad: W ? '0' : '0 16px'
    };
    const seg = on => (A ? (on ? 'background:#EEEDD3;color:#3F4A12;border-radius:999px;font-weight:800' : 'background:transparent;color:#2B2116;border-radius:999px;font-weight:600')
      : (on ? 'background:#FFFFFF;color:#2B2116;border-radius:7px;box-shadow:0 1px 3px rgba(60,50,20,0.18);font-weight:700' : 'background:transparent;color:#2B2116;border-radius:7px;font-weight:600'));
    out.ui = ui;
    const fld = (obj, key, k2) => e => { const val = e && e.target ? e.target.value : e; self.setState(s0 => ({ [key]: Object.assign({}, s0[key], { [k2]: val, err: '' }) })); };

    // ---------- LOGIN / REGISTER ----------
    out.lg = {
      id: st.login.id, pass: st.login.pass, type: st.login.show ? 'text' : 'password', hidden: !st.login.show, shown: st.login.show,
      showLabel: st.login.show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi', toggle: () => self.setState(s0 => ({ login: Object.assign({}, s0.login, { show: !s0.login.show }) })),
      onId: fld(null, 'login', 'id'), onPass: fld(null, 'login', 'pass'), err: st.login.err, hasErr: !!st.login.err,
      submit: () => self.doLogin(), demo: () => self.doLogin('sari@contoh.id', BB.DEMO_PASS), goReg: () => self.go('register')
    };
    const r = st.reg;
    out.rg = {
      name: r.name, phone: r.phone, email: r.email, pass: r.pass, address: r.address, type: r.show ? 'text' : 'password', hidden: !r.show, shown: r.show,
      toggle: () => self.setState(s0 => ({ reg: Object.assign({}, s0.reg, { show: !s0.reg.show }) })),
      onName: fld(null, 'reg', 'name'), onPhone: fld(null, 'reg', 'phone'), onEmail: fld(null, 'reg', 'email'), onPass: fld(null, 'reg', 'pass'), onAddress: fld(null, 'reg', 'address'),
      err: r.err, hasErr: !!r.err, submit: () => self.doRegister(), goLogin: () => (typeof P.onLogout === 'function' && st.stack.length === 1 ? P.onLogout() : self.back())
    };

    // ---------- helpers ----------
    const myOrders = db.orders.filter(o => o.customerId === me.id).sort((x, y) => (x.createdAt < y.createdAt ? 1 : -1));
    const perName = id => { const p0 = BB.byId(db.periods, id); return p0 ? 'PO #' + p0.number : ''; };
    const custStatus = o => {
      if (o.status === 'batal') return 'Dibatalkan';
      if (o.status === 'baru') return 'Diterima toko, menunggu diproses';
      if (o.status === 'diproses') return 'Sedang dibuat';
      if (o.status === 'siap') return o.deliveryMethod === 'antar' ? 'Siap diantar ' + BB.dDay(o.pickupDate) : 'Siap diambil ' + BB.dDay(o.pickupDate);
      return o.deliveryMethod === 'antar' ? 'Sudah diantar' : 'Sudah diambil';
    };
    const row = o => {
      const sb = BB.STATUS[o.status], pb = BB.PAY[o.paymentStatus], pend = BB.pendingClaims(db, o.id);
      return { no: o.orderNo, per: perName(o.periodId), sum: o.itemsSummary, total: BB.rp(o.totalAmount), stLabel: sb.label, stBg: sb.bg, stFg: sb.fg,
        payLabel: o.status === 'batal' ? '' : pb.label, hasPay: o.status !== 'batal', payBg: pb.bg, payFg: pb.fg, hasPend: pend > 0, pend: 'Bukti ' + BB.rp(pend) + ' diperiksa',
        msg: custStatus(o), date: BB.dShort(o.createdAt), open: () => self.go('order', o.id) };
    };

    // ---------- HOME ----------
    const active = myOrders.filter(o => BB.ACTIVE.indexOf(o.status) >= 0);
    const due = active.reduce((a, o) => a + o.totalAmount - o.paidAmount, 0);
    const prods = BB.sortProducts(db.products.filter(p => p.isActive));
    const tints = ['#F6E3A6', '#F4C7B4', '#E8D3B8', '#DCE3B5', '#EFE4C8'];
    out.hm = {
      greet: 'Halo, ' + me.name, hasPeriod: !!per, noPeriod: !per,
      perName: per ? per.name : '', perClose: per ? 'Pesan sebelum ' + BB.dDay(per.closeDate) : '', perPick: per ? 'Diambil atau diantar ' + BB.dDay(per.pickupDate) : '',
      order: () => self.tab('menu'), hasActive: active.length > 0, active: active.slice(0, 2).map(row), activeN: String(active.length),
      due: BB.rp(due), hasDue: due > 0, goOrders: () => self.tab('orders'),
      menu: prods.map((p, k) => ({ name: BB.short(p.name), full: p.name, init: BB.short(p.name).slice(0, 1), tint: tints[k % 5], pcs: BB.rp(p.pricePerPcs) + '/pcs', porsi: BB.rp(p.pricePerPortion) + '/porsi isi ' + p.pcsPerPortion, add: () => { self.setLine(p.id, { qty: ((st.cart.lines[p.id] || {}).qty || 0) + 1 }); self.tab('menu'); } })),
      nextNote: 'Info periode berikutnya dikirim toko lewat WhatsApp.'
    };

    // ---------- MENU / CART ----------
    const ci = this.cartItems(db);
    const sel = ci.filter(x => x.qty > 0);
    const total = sel.reduce((a, x) => a + x.sub, 0), pcs = sel.reduce((a, x) => a + x.pcs, 0);
    const c = st.cart;
    out.mn = {
      hasPeriod: !!per, noPeriod: !per, perName: per ? per.name : '', perSub: per ? 'Tutup ' + BB.dDay(per.closeDate) + ' · ambil ' + BB.dDay(per.pickupDate) : '',
      items: ci.map((x, k) => ({ name: BB.short(x.p.name), init: BB.short(x.p.name).slice(0, 1), tint: tints[k % 5], price: BB.rp(x.p.pricePerPcs) + '/pcs · ' + BB.rp(x.p.pricePerPortion) + '/porsi isi ' + x.p.pcsPerPortion,
        qty: String(x.qty), porsiStyle: seg(x.unit === 'porsi'), pcsStyle: seg(x.unit === 'pcs'), setPorsi: () => self.setLine(x.p.id, { unit: 'porsi' }), setPcs: () => self.setLine(x.p.id, { unit: 'pcs' }),
        inc: () => self.setLine(x.p.id, { qty: x.qty + 1 }), dec: () => self.setLine(x.p.id, { qty: Math.max(0, x.qty - 1) }), decDis: x.qty === 0, decFg: x.qty === 0 ? '#C9BFA6' : '#3F4A12',
        sub: x.qty ? x.qty + ' ' + x.unit + ' = ' + BB.rp(x.sub) : 'Belum dipilih', subFg: x.qty ? '#3F4A12' : '#8C826C', on: x.qty > 0, border: x.qty > 0 ? '#56631A' : 'transparent' })),
      ambil: seg(c.deliv === 'ambil'), antar: seg(c.deliv === 'antar'), setAmbil: () => self.setState(s0 => ({ cart: Object.assign({}, s0.cart, { deliv: 'ambil' }) })), setAntar: () => self.setState(s0 => ({ cart: Object.assign({}, s0.cart, { deliv: 'antar' }) })),
      isAntar: c.deliv === 'antar', isAmbil: c.deliv === 'ambil', address: c.address, onAddress: e => { const v0 = e.target.value; self.setState(s0 => ({ cart: Object.assign({}, s0.cart, { address: v0 }), cartErr: '' })); },
      notes: c.notes, onNotes: e => { const v0 = e.target.value; self.setState(s0 => ({ cart: Object.assign({}, s0.cart, { notes: v0 }) })); },
      pickLine: per ? (c.deliv === 'antar' ? 'Diantar ' : 'Diambil di toko ') + BB.dDay(per.pickupDate) : '',
      total: BB.rp(total), pcs: pcs + ' pcs', count: sel.length ? sel.length + ' rasa · ' + pcs + ' pcs' : 'Belum ada rasa dipilih', has: sel.length > 0,
      err: st.cartErr, hasErr: !!st.cartErr, next: () => self.toConfirm(),
      sel: sel.map(x => ({ name: BB.short(x.p.name), line: x.qty + ' ' + x.unit + (x.unit === 'porsi' ? ' (' + x.pcs + ' pcs)' : '') + ' × ' + BB.rp(x.price), sub: BB.rp(x.sub) }))
    };
    out.cf = { send: () => self.sendOrder(), edit: () => self.back(), deliv: c.deliv === 'antar' ? 'Diantar ke ' + c.address : 'Diambil di toko', when: per ? BB.dDay(per.pickupDate) : '—', notes: c.notes || '—', perName: per ? per.name : '' };

    // ---------- SUCCESS ----------
    const so = top0.s === 'success' ? BB.byId(db.orders, top0.a) : null;
    out.sc = { ok: !!so, no: so ? so.orderNo : '', total: so ? BB.rp(so.totalAmount) : '', pick: so ? (so.deliveryMethod === 'antar' ? 'Diantar ' : 'Diambil ') + BB.dDay(so.pickupDate) : '',
      pay: () => { if (so) self.setState({ stack: [{ s: 'orders' }, { s: 'order', a: so.id }, { s: 'pay', a: so.id }], pay: PelangganApp.payForm(so.id, db, false), payErr: '' }); },
      view: () => { if (so) self.setState({ stack: [{ s: 'orders' }, { s: 'order', a: so.id }] }); }, more: () => self.tab('menu') };

    // ---------- ORDERS ----------
    const hist = myOrders.filter(o => BB.ACTIVE.indexOf(o.status) < 0);
    const list = st.ordTab === 'aktif' ? active : hist;
    out.ol = { rows: list.map(row), empty: list.length === 0, emptyText: st.ordTab === 'aktif' ? 'Belum ada pesanan aktif.' : 'Belum ada riwayat pesanan.',
      tA: seg(st.ordTab === 'aktif'), tR: seg(st.ordTab === 'riwayat'), setA: () => self.setState({ ordTab: 'aktif' }), setR: () => self.setState({ ordTab: 'riwayat' }),
      aLabel: 'Aktif (' + active.length + ')', rLabel: 'Riwayat (' + hist.length + ')', order: () => self.tab('menu'), canOrder: !!per };

    // ---------- ORDER DETAIL ----------
    const oo = top0.s === 'order' || top0.s === 'pay' ? BB.byId(db.orders, top0.a) : null;
    if (oo && oo.customerId === me.id) {
      const items = db.items.filter(i => i.orderId === oo.id);
      const pays = db.payments.filter(p => p.orderId === oo.id).sort((x, y) => (x.paidAt < y.paidAt ? -1 : 1));
      const cls = (db.claims || []).filter(x => x.orderId === oo.id && x.status !== 'diterima').sort((x, y) => (x.createdAt < y.createdAt ? 1 : -1));
      const pend = BB.pendingClaims(db, oo.id);
      const rem = oo.totalAmount - oo.paidAmount;
      const idx = BB.FLOW.indexOf(oo.status);
      const sb = BB.STATUS[oo.status], pb = BB.PAY[oo.paymentStatus];
      out.od = { ok: true, no: oo.orderNo, per: perName(oo.periodId), msg: custStatus(oo), stLabel: sb.label, stBg: sb.bg, stFg: sb.fg, payLabel: pb.label, payBg: pb.bg, payFg: pb.fg,
        isCancelled: oo.status === 'batal', notCancelled: oo.status !== 'batal', cancelReason: oo.cancelReason,
        steps: BB.FLOW.map((k, i) => ({ label: ['Diterima', 'Dibuat', 'Siap', 'Selesai'][i], dot: i <= idx ? '#56631A' : '#D9CFB6', fg: i === idx ? '#2B2116' : '#6E6250', fw: i === idx ? '800' : '600', left: i === 0 ? 'transparent' : (i <= idx ? '#56631A' : '#D9CFB6'), right: i === 3 ? 'transparent' : (i < idx ? '#56631A' : '#D9CFB6') })),
        deliv: (oo.deliveryMethod === 'antar' ? 'Diantar · ' : 'Diambil di toko · ') + BB.dDay(oo.pickupDate), created: 'Dipesan ' + BB.dTime(oo.createdAt), notes: oo.notes, hasNotes: !!oo.notes,
        items: items.map(i => ({ name: BB.short(i.productName), qty: i.qty + ' ' + i.unit + (i.unit === 'porsi' ? ' · ' + i.qtyPcs + ' pcs' : '') + ' · @' + BB.rp(i.unitPrice), sub: BB.rp(i.subtotal) })),
        total: BB.rp(oo.totalAmount), totalPcs: oo.totalQtyPcs + ' pcs', paid: BB.rp(oo.paidAmount), rem: BB.rp(rem), remFg: rem > 0 ? '#A4301C' : '#2F6B2F',
        pays: pays.map(p => ({ title: (p.type === 'pelunasan' ? 'Pelunasan' : 'Uang muka') + ' · ' + BB.METHOD[p.method], sub: BB.dTime(p.paidAt) + (p.reference ? ' · ' + p.reference : ''), amount: BB.rp(p.amount) })),
        claims: cls.map(x => { const cb = BB.CLAIM[x.status]; return { title: 'Bukti ' + BB.METHOD[x.method] + ' · ' + x.proofName, sub: x.status === 'ditolak' ? 'Alasan toko: ' + x.rejectReason : 'Dikirim ' + BB.dTime(x.createdAt) + ' · toko sedang memeriksa', amount: BB.rp(x.amount), label: cb.label, bg: cb.bg, fg: cb.fg }; }),
        hasPayList: pays.length + cls.length > 0, noPayList: pays.length + cls.length === 0 && oo.status !== 'batal',
        canPay: oo.status !== 'batal' && rem - pend > 0, payLabel2: pend > 0 ? 'Kirim bukti sisa ' + BB.rp(rem - pend) : (oo.paidAmount > 0 ? 'Bayar sisa ' + BB.rp(rem) : 'Bayar sekarang'),
        pay: () => self.setState(s0 => ({ stack: s0.stack.concat([{ s: 'pay', a: oo.id }]), pay: PelangganApp.payForm(oo.id, db, false), payErr: '' })),
        hasPend: pend > 0, pendText: 'Bukti pembayaran ' + BB.rp(pend) + ' sedang diperiksa toko. Status lunas berubah setelah diverifikasi.',
        canCancel: oo.status === 'baru' && oo.paidAmount === 0 && pend === 0, cancel: () => self.cancelOrder(oo),
        canNote: oo.status !== 'selesai' && oo.status !== 'batal', noteEditing: st.noteEdit != null, noteViewing: st.noteEdit == null, noteVal: st.noteEdit == null ? '' : st.noteEdit, noteShow: oo.notes || 'Belum ada catatan',
        noteEdit: () => self.setState({ noteEdit: oo.notes || '' }), noteCancel: () => self.setState({ noteEdit: null }), onNote: e => { const v0 = e.target.value; self.setState({ noteEdit: v0 }); },
        noteSave: () => { const err = self.run('order.notes', { orderId: oo.id, notes: st.noteEdit }); if (err) { self.toast(err, 'err'); return; } self.setState({ noteEdit: null }); self.toast('Catatan pesanan diperbarui'); },
        isDone: oo.status === 'selesai', doneText: 'Terima kasih sudah memesan di Cireng 94 Naga!'
      };
    } else out.od = { ok: false };

    // ---------- PAY ----------
    const f = st.pay;
    if (f && oo) {
      const rem = oo.totalAmount - oo.paidAmount - BB.pendingClaims(db, oo.id);
      const setF = patch => self.setState(s0 => ({ pay: Object.assign({}, s0.pay, patch), payErr: '' }));
      const amt = BB.toInt(f.amount);
      out.py = { no: oo.orderNo, rem: BB.rp(rem), total: BB.rp(oo.totalAmount), paid: BB.rp(oo.paidAmount),
        tT: seg(f.method === 'transfer'), tQ: seg(f.method === 'qris'), tE: seg(f.method === 'ewallet'), setT: () => setF({ method: 'transfer' }), setQ: () => setF({ method: 'qris' }), setE: () => setF({ method: 'ewallet' }),
        isT: f.method === 'transfer', isQ: f.method === 'qris', isE: f.method === 'ewallet',
        copy: () => { try { navigator.clipboard.writeText('2049566929'); } catch (e) {} self.toast('Nomor rekening BNI 2049566929 disalin'); }, copyE: () => { try { navigator.clipboard.writeText('085134660473'); } catch (e) {} self.toast('Nomor DANA 085134660473 disalin'); },
        amount: f.amount, onAmount: e => setF({ amount: e.target.value }), preview: amt > 0 ? '= ' + BB.rp(amt) + (amt >= rem ? ' · melunasi tagihan' : ' · sisa ' + BB.rp(rem - amt)) : 'Isi nominal yang kamu bayar',
        full: () => setF({ amount: String(rem) }), half: () => setF({ amount: String(Math.ceil(rem / 2 / 1000) * 1000) }), fullLabel: 'Lunasi ' + BB.rp(rem), halfLabel: 'Uang muka ' + BB.rp(Math.ceil(rem / 2 / 1000) * 1000),
        reference: f.reference, onRef: e => setF({ reference: e.target.value }),
        hasProof: !!f.proofName, noProof: !f.proofName, proof: f.proofName, clearProof: () => setF({ proofName: '' }),
        onFile: e => { const file = e && e.target && e.target.files && e.target.files[0]; if (file) setF({ proofName: file.name }); },
        sample: () => setF({ proofName: 'bukti-' + (f.method === 'qris' ? 'qris' : f.method) + '.jpg' }),
        err: st.payErr, hasErr: !!st.payErr, send: () => self.sendPay(), cancel: () => self.back() };
    } else out.py = { hasErr: false, isT: true };

    // ---------- PROFILE ----------
    const e0 = st.edit;
    out.pf = { name: me.name, init: me.name.slice(0, 1), phone: BB.showPhone(me.phone) || '—', email: me.email || '—', address: me.address || 'Belum diisi',
      since: 'Pelanggan sejak ' + BB.dLong(me.createdAt), count: myOrders.filter(o => o.status === 'selesai').length + ' pesanan selesai',
      editing: !!e0, viewing: !e0, edit: () => self.setState({ edit: { name: me.name, phone: BB.showPhone(me.phone), address: me.address }, editErr: '' }),
      eName: e0 ? e0.name : '', ePhone: e0 ? e0.phone : '', eAddress: e0 ? e0.address : '',
      onName: e => { const v0 = e.target.value; self.setState(s0 => ({ edit: Object.assign({}, s0.edit, { name: v0 }) })); },
      onPhone: e => { const v0 = e.target.value; self.setState(s0 => ({ edit: Object.assign({}, s0.edit, { phone: v0 }) })); },
      onAddress: e => { const v0 = e.target.value; self.setState(s0 => ({ edit: Object.assign({}, s0.edit, { address: v0 }) })); },
      save: () => self.saveProfile(), cancel: () => self.setState({ edit: null, editErr: '' }), err: st.editErr, hasErr: !!st.editErr,
      logout: () => { if (typeof P.onLogout === 'function') { P.onLogout(); return; } self.setState({ authed: false, stack: [{ s: 'login' }], edit: null, toast: null }); } };

    // ---------- CHROME ----------
    const titles = { home: 'Beranda', menu: 'Pesan cireng', confirm: 'Periksa pesanan', success: 'Pesanan terkirim', orders: 'Pesanan saya', order: oo ? oo.orderNo : 'Detail pesanan', pay: 'Bayar pesanan', profile: 'Profil', register: 'Daftar akun', login: 'Masuk' };
    const backLabels = { register: 'Masuk', confirm: 'Menu', order: 'Pesanan', pay: oo ? oo.orderNo : 'Kembali' };
    const showNav = st.authed && !W && ['home', 'menu', 'orders', 'profile'].indexOf(scr) >= 0 && isRoot;
    const navItem = k => { const on = scr === k || (k === 'orders' && (scr === 'order' || scr === 'pay')) || (k === 'menu' && (scr === 'confirm' || scr === 'success')); return { go: () => self.tab(k), on, fg: on ? (A ? '#2B2116' : '#56631A') : (A ? '#4F4636' : '#6E6250'), pill: on ? '#E4E7C2' : 'transparent', fw: on ? '800' : '600', webStyle: on ? 'background:#F6E7B9;color:#3F4A12' : 'background:transparent;color:#F6E7B9' }; };
    out.nav = { home: navItem('home'), menu: navItem('menu'), orders: navItem('orders'), profile: navItem('profile') };
    const bottomBar = scr === 'menu' || scr === 'confirm' || scr === 'pay';
    out.top = { title: titles[scr] || '', back: st.stack.length > 1 && scr !== 'success', backFn: () => self.back(), backLabel: backLabels[scr] || 'Kembali', large: I && isRoot && scr !== 'home', small: !(I && isRoot && scr !== 'home') };
    out.v = {
      A, I, W, wire, img: !wire, app: st.authed, guest: !st.authed,
      topA: A && st.authed && scr !== 'home', topI: I && st.authed && scr !== 'home', topReg: !W && scr === 'register',
      navA: A && showNav, navI: I && showNav, safeTop: A ? '24px' : '47px', safeBg: (scr === 'login' || scr === 'home') ? '#3F4A12' : ui.bg,
      safeBottom: !showNav, safeB: A ? '16px' : '28px', safeBBg: bottomBar ? '#FFFDF7' : ui.bg, noBar: !bottomBar
    };
    // web header
    const vw = st.vw || (typeof window !== 'undefined' ? window.innerWidth : 1440);
    const narrow = vw < 800;
    out.wn = { narrow, wide: !narrow, showLinks: !narrow || st.navOpen, toggle: () => self.setState(s0 => ({ navOpen: !s0.navOpen })), menuLabel: st.navOpen ? 'Tutup' : 'Menu', expanded: st.navOpen ? 'true' : 'false',
      padX: narrow ? '16px' : '40px', title: titles[scr] || '', crumbs: st.stack.length > 1 && scr !== 'success', backFn: () => self.back(), backLabel: '← ' + (backLabels[scr] || 'Kembali'), initial: me.name.slice(0, 1), name: me.name,
      loginPad: narrow ? '36px 20px' : '56px 64px', bullets: !narrow, titleSize: narrow ? '48px' : '64px', dir: narrow ? 'column' : 'row' };

    // ---------- DIALOG / TOAST ----------
    const d = st.dialog;
    out.dlg = { open: !!d, title: d ? d.title : '', text: d ? d.text : '', actions: d ? d.actions.map(x => ({ label: x.label, fn: x.fn, fg: x.kind === 'danger' ? '#A4301C' : '#56631A', fw: x.kind === 'danger' ? '800' : '600' })) : [], scrim: () => self.setState({ dialog: null }) };
    const t = st.toast;
    out.tst = { on: !!t, text: t ? t.text : '', err: !!t && t.kind === 'err', ok: !!t && t.kind !== 'err', bottom: showNav ? (A ? '96px' : '100px') : (bottomBar ? '108px' : '28px') };
    return out;
  }
}
