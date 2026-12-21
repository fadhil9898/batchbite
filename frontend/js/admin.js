/*
 * admin.js — website admin dan staf: pesanan PO, pembayaran, produksi, stok,
 * pelanggan, produk dan harga, riwayat penjualan, keuangan, laporan, pengguna, sinkronisasi.
 * Tampilannya ada di js/views/admin-view.js.
 */
class AdminApp extends DCLogic {
  constructor(...args) {
    super(...args);
    const props = this.props || args[0] || {};
    const seed = BB.seed();
    const base = {
      localDb: seed, authed: false, uid: 'u-dewi', stack: [{ s: 'login' }],
      login: { email: '', pass: '', show: false, errEmail: '', errPass: '', banner: '' },
      ordFilter: 'semua', ordQ: '', ordPeriod: '', prodPeriod: '', stockTab: 'produk', finTab: 'ringkasan',
      repPeriod: 'semua', histPeriod: 'semua', histPay: 'semua', histMethod: 'semua', custQ: '',
      on: null, sheet: null, f: {}, ferr: '', saving: false, dialog: null, toast: null,
      offline: false, pending: [], frozen: null, lastSync: '2026-12-18T09:12'
    };
    const st0 = AdminApp.startState(String(props.start || 'login'), props.role === 'staf' ? 'u-bagas' : 'u-dewi', seed);
    if (AdminApp.platOf(props) === 'web' && st0.stack) {
      let sk = st0.stack.filter(e => e.s !== 'more');
      if (sk.length > 1 && sk[0].s === 'orders' && sk[1].s === 'periods') sk = sk.slice(1);
      st0.stack = sk.length ? sk : [{ s: 'home' }];
    }
    this.state = Object.assign(base, st0);
    this.timer = null;
  }

  static platOf(p) {
    return (p && p.platform) || (typeof BB_DEFAULT_PLATFORM !== 'undefined' ? BB_DEFAULT_PLATFORM : 'android');
  }

  static startState(start, uid, seed) {
    const parts = start.split(':');
    const s = parts[0], a = parts[1], b = parts[2];
    if (s === 'login') return { authed: false, uid };
    const out = { authed: true, uid };
    const stack = (arr) => { out.stack = arr; };
    switch (s) {
      case 'home': case 'orders': case 'production': case 'more': stack([{ s }]); break;
      case 'stock': stack([{ s: 'stock' }]); if (a === 'bahan') out.stockTab = 'bahan'; break;
      case 'order-new': stack([{ s: 'orders' }, { s: 'order-new' }]); out.on = AdminApp.blankOrder(seed, a === 'demo'); break;
      case 'order': stack([{ s: 'orders' }, { s: 'order', a }]); break;
      case 'pay': stack([{ s: 'orders' }, { s: 'order', a }]); out.sheet = 'pay'; out.f = AdminApp.payForm(a); if (b) out.f.amount = b; break;
      case 'cancel': stack([{ s: 'orders' }, { s: 'order', a }]); out.sheet = 'cancel'; out.f = { orderId: a, reason: '' }; break;
      case 'periods': stack([{ s: 'orders' }, { s: 'periods' }]); break;
      case 'batch-new': stack([{ s: 'production' }, { s: 'batch-new', a: a || 'p-keju' }]); out.f = AdminApp.batchForm(seed, a || 'p-keju'); break;
      case 'stock-item': stack([{ s: 'stock' }, { s: 'stock-item', a: a || 'i-keju', b: b || 'ingredient' }]); out.stockTab = (b || 'ingredient') === 'product' ? 'produk' : 'bahan'; break;
      case 'move': stack([{ s: 'stock' }, { s: 'stock-item', a: a || 'i-keju', b: 'ingredient' }]); out.stockTab = 'bahan'; out.sheet = 'move'; out.f = AdminApp.moveForm('ingredient', a || 'i-keju', b || 'penyesuaian'); break;
      case 'products': case 'customers': case 'history': case 'reports': case 'users': case 'sync': stack([{ s: 'more' }, { s }]); break;
      case 'product': stack([{ s: 'more' }, { s: 'products' }]); out.sheet = 'product'; out.f = AdminApp.productForm(BB.byId(seed.products, a || 'p-keju')); break;
      case 'customer': stack([{ s: 'more' }, { s: 'customers' }, { s: 'customer', a: a || 'c-sari' }]); break;
      case 'finance': stack([{ s: 'more' }, { s: 'finance' }]); if (a === 'transaksi') out.finTab = 'transaksi'; break;
      case 'fin-new': stack([{ s: 'more' }, { s: 'finance' }]); out.finTab = 'transaksi'; out.sheet = 'fin'; out.f = AdminApp.finForm(); break;
      case 'offline': stack([{ s: 'more' }, { s: 'sync' }]); out.offline = true; out.frozen = seed; out.pending = [{ t: 'order.add', p: { id: 'o-off-1', periodId: 'per-12', customerId: 'c-nanda', items: [{ productId: 'p-keju', unit: 'porsi', qty: 1, unitPrice: 10000 }] }, at: '2026-12-18T10:20', by: uid }]; break;
      default: stack([{ s: 'home' }]);
    }
    return out;
  }

  static blankOrder(db, demo) {
    const per = BB.openPeriod(db);
    const lines = {};
    db.products.forEach(p => { lines[p.id] = { unit: 'porsi', qty: 0 }; });
    const o = { customerId: '', newCust: false, ncName: '', ncPhone: '', lines, deliveryMethod: 'ambil', pickupDate: per ? per.pickupDate : '', notes: '', errCust: '', errItems: '', errPhone: '' };
    if (demo) { o.customerId = 'c-lala'; o.lines['p-keju'] = { unit: 'porsi', qty: 2 }; o.lines['p-ori'] = { unit: 'pcs', qty: 4 }; o.notes = 'Saus dipisah'; }
    return o;
  }
  static payForm(orderId) { return { orderId, reqId: BB.uid('pay-'), amount: '', method: 'transfer', date: BB.todayIso(), ref: '' }; }
  static moveForm(itemType, itemId, mode) { return { itemType, itemId, mode, qty: '', actual: '', reason: '', refType: mode === 'masuk' ? (itemType === 'ingredient' ? 'pembelian' : 'produksi') : (mode === 'keluar' ? 'rusak' : 'opname'), cost: '', fin: true, reqId: BB.uid('mv-') }; }
  static productForm(p) { return p ? { id: p.id, name: p.name, pricePcs: String(p.pricePerPcs), pricePorsi: String(p.pricePerPortion), isi: String(p.pcsPerPortion), min: String(p.minStock), active: p.isActive } : { id: '', name: '', pricePcs: '2000', pricePorsi: '10000', isi: '5', min: '5', active: true }; }
  static ingredientForm(i) { return i ? { id: i.id, name: i.name, unit: i.unit, min: String(i.minStock).replace('.', ','), cost: String(i.unitCost), initial: '', active: i.isActive } : { id: '', name: '', unit: 'kg', min: '', cost: '', initial: '', active: true }; }
  static customerForm(c) { return c ? { id: c.id, name: c.name, phone: c.phone ? BB.showPhone(c.phone) : '', address: c.address, notes: c.notes } : { id: '', name: '', phone: '', address: '', notes: '' }; }
  static orderEditForm(db, o) {
    const lines = {};
    BB.sortProducts(db.products).forEach(p => { lines[p.id] = { unit: 'porsi', qty: 0 }; });
    db.items.filter(i => i.orderId === o.id).forEach(i => { lines[i.productId] = { unit: i.unit, qty: i.qty }; });
    return { orderId: o.id, lines, deliv: o.deliveryMethod, pickup: o.pickupDate, notes: o.notes };
  }
  static finForm() { return { type: 'pengeluaran', category: 'operasional', amount: '', date: BB.todayIso(), desc: '', reqId: BB.uid('f-') }; }
  static batchForm(db, productId) {
    const per = BB.openPeriod(db) || BB.latestPeriod(db);
    const n = per ? BB.needs(db, per.id).find(x => x.product.id === productId) : null;
    const planned = n && n.short > 0 ? n.short : 10;
    return { productId, planned: String(planned), actual: '', good: '', other: '', mats: {}, reqId: BB.uid('b-') };
  }

  componentDidMount() {
    this.ensureShared();
    if (AdminApp.platOf(this.props) === 'web' && typeof window !== 'undefined') {
      this.onResize = () => { if (window.innerWidth !== this.state.vw) this.setState({ vw: window.innerWidth }); };
      window.addEventListener('resize', this.onResize);
      this.onResize();
    }
  }
  componentDidUpdate() { this.ensureShared(); }
  componentWillUnmount() { if (this.timer) clearTimeout(this.timer); if (this.onResize) window.removeEventListener('resize', this.onResize); }
  ensureShared() {
    const P = this.props || {};
    if (typeof P.setDb === 'function' && !P.db) P.setDb(prev => prev || BB.seed());
  }

  db() {
    const P = this.props || {};
    const base = typeof P.setDb === 'function' ? (P.db || this.state.localDb) : this.state.localDb;
    if (this.state.offline) return this.state.pending.reduce(BB.apply, this.state.frozen || base);
    return base;
  }
  commit(ops) {
    const P = this.props || {};
    if (typeof P.setDb === 'function') P.setDb(prev => ops.reduce(BB.apply, prev || this.state.localDb));
    else this.setState(s => ({ localDb: ops.reduce(BB.apply, s.localDb) }));
  }
  run(t, p) {
    const op = { t, p, at: BB.nowIso(), by: this.state.uid };
    const err = BB.check(this.db(), op);
    if (err) return err;
    if (this.state.offline) this.setState(s => ({ pending: s.pending.concat([op]) }));
    else this.commit([op]);
    return null;
  }
  setOffline(on) {
    if (on) { this.setState({ offline: true, frozen: this.db(), pending: [] }); this.toast('Mode offline: perubahan disimpan di perangkat dulu'); return; }
    const ops = this.state.pending;
    this.setState({ offline: false, frozen: null, pending: [], lastSync: BB.nowIso() });
    if (ops.length) this.commit(ops);
    this.toast(ops.length ? ops.length + ' perubahan tersinkron ke Firestore' : 'Kembali online, data sudah sinkron');
  }

  reviewClaim(c, accept) {
    if (accept) {
      const err = this.run('claim.review', { claimId: c.id, accept: true });
      this.toast(err || 'Pembayaran ' + BB.rp(c.amount) + ' diterima. Tagihan pelanggan diperbarui.', err ? 'err' : 'ok');
      return;
    }
    const close = () => this.setState({ dialog: null });
    this.setState({ dialog: { title: 'Tolak konfirmasi ' + BB.rp(c.amount) + '?', text: 'Pelanggan akan melihat alasan: "Bukti tidak sesuai mutasi rekening". Tagihan tidak berubah.', actions: [
      { label: 'Batal', fn: close },
      { label: 'Tolak', kind: 'danger', fn: () => { close(); const err = this.run('claim.review', { claimId: c.id, accept: false, reason: 'Bukti tidak sesuai mutasi rekening' }); this.toast(err || 'Konfirmasi ditolak. Pelanggan diberi tahu.', err ? 'err' : 'ok'); } }
    ] } });
  }
  toast(text, kind) {
    if (this.timer) clearTimeout(this.timer);
    this.setState({ toast: { text, kind: kind || 'ok' } });
    this.timer = setTimeout(() => { this.timer = null; this.setState({ toast: null }); }, 2800);
  }
  go(s, a, b) { this.setState(st => ({ stack: st.stack.concat([{ s, a, b }]), sheet: null, dialog: null })); }
  back() { this.setState(st => ({ stack: st.stack.length > 1 ? st.stack.slice(0, -1) : st.stack, sheet: null, dialog: null })); }
  tab(s) { this.setState({ stack: [{ s }], sheet: null, dialog: null }); }
  openSheet(sheet, f) { this.setState({ sheet, f: f || {}, ferr: '', saving: false }); }
  closeSheet() { this.setState({ sheet: null, ferr: '', saving: false }); }
  setF(k, v) { this.setState(s => ({ f: Object.assign({}, s.f, { [k]: v }), ferr: '' })); }
  setOn(patch) { this.setState(s => ({ on: Object.assign({}, s.on, patch) })); }
  setLogin(patch) { this.setState(s => ({ login: Object.assign({}, s.login, patch) })); }
  confirm(title, text, actions) { this.setState({ dialog: { title, text, actions } }); }

  doLogin(email, pass) {
    const db = this.db();
    const e = String(email || '').trim().toLowerCase();
    const errEmail = !e ? 'Email wajib diisi.' : (!BB.emailOk(e) ? 'Format email tidak valid.' : '');
    const errPass = !pass ? 'Kata sandi wajib diisi.' : '';
    if (errEmail || errPass) { this.setLogin({ errEmail, errPass, banner: '' }); return; }
    const u = db.users.find(x => x.email === e);
    if (!u || pass !== BB.DEMO_PASS) { this.setLogin({ errEmail: '', errPass: '', banner: 'Email atau kata sandi salah.' }); return; }
    if (u.status !== 'aktif') { this.setLogin({ errEmail: '', errPass: '', banner: 'Akun ini nonaktif. Hubungi admin toko.' }); return; }
    this.setState({ authed: true, uid: u.id, stack: [{ s: 'home' }], login: { email: '', pass: '', show: false, errEmail: '', errPass: '', banner: '' } });
    this.toast('Masuk sebagai ' + u.name + ' (' + (u.role === 'admin' ? 'Admin' : 'Staf') + ')');
  }
  logout() { const P = this.props || {}; if (typeof P.onLogout === 'function') { P.onLogout(); return; } this.setState({ authed: false, stack: [{ s: 'login' }], sheet: null, dialog: null }); }

  startOrder() {
    const db = this.db();
    if (!BB.openPeriod(db)) { this.toast('Belum ada periode PO yang dibuka.', 'err'); return; }
    this.setState(st => ({ on: AdminApp.blankOrder(db, false), stack: st.stack.concat([{ s: 'order-new' }]), sheet: null }));
  }
  saveOrder() {
    const db = this.db();
    const on = this.state.on;
    const per = BB.openPeriod(db);
    const items = Object.keys(on.lines).filter(k => on.lines[k].qty > 0).map(k => {
      const pr = BB.byId(db.products, k); const l = on.lines[k];
      return { productId: k, unit: l.unit, qty: l.qty, pcsPerUnit: l.unit === 'porsi' ? pr.pcsPerPortion : 1, unitPrice: l.unit === 'porsi' ? pr.pricePerPortion : pr.pricePerPcs };
    });
    const errCust = (!on.customerId && !(on.newCust && on.ncName.trim().length >= 2)) ? (on.newCust ? 'Nama pelanggan minimal 2 huruf.' : 'Pilih pelanggan atau tambah pelanggan baru.') : '';
    const d = BB.normPhone(on.ncPhone);
    const errPhone = on.newCust && on.ncPhone && (d.length < 10 || d.length > 15) ? 'Nomor WA harus 10–15 digit.' : '';
    const errItems = items.length ? '' : 'Isi jumlah minimal satu rasa.';
    if (errCust || errItems || errPhone) { this.setOn({ errCust, errItems, errPhone }); this.toast('Periksa isian yang ditandai merah.', 'err'); return; }
    const id = BB.uid('o-');
    const p = { id, periodId: per ? per.id : '', items, deliveryMethod: on.deliveryMethod, pickupDate: on.pickupDate, notes: on.notes };
    if (on.newCust) p.newCustomer = { id: BB.uid('c-'), name: on.ncName, phone: on.ncPhone }; else p.customerId = on.customerId;
    const err = this.run('order.add', p);
    if (err) { this.toast(err, 'err'); return; }
    this.setState(st => ({ on: null, stack: st.stack.slice(0, -1).concat([{ s: 'order', a: id }]) }));
    this.toast('Pesanan tersimpan');
  }

  advance(o, next) {
    const db = this.db();
    if (next === 'selesai' && o.paidAmount < o.totalAmount) {
      const rem = BB.rp(o.totalAmount - o.paidAmount);
      this.confirm('Masih ada sisa tagihan', 'Sisa ' + rem + ' belum dibayar. Catat pelunasan sekarang, atau tandai selesai dan biarkan sisanya tercatat sebagai piutang?', [
        { label: 'Catat pelunasan', kind: 'primary', fn: () => this.setState({ dialog: null, sheet: 'pay', f: Object.assign(AdminApp.payForm(o.id), { amount: String(o.totalAmount - o.paidAmount) }), ferr: '' }) },
        { label: 'Tetap selesai', kind: 'plain', fn: () => { this.setState({ dialog: null }); this.finishStatus(o, next); } },
        { label: 'Batal', kind: 'plain', fn: () => this.setState({ dialog: null }) }
      ]);
      return;
    }
    this.finishStatus(o, next, db);
  }
  finishStatus(o, next) {
    const err = this.run('order.status', { orderId: o.id, status: next });
    if (err) { this.confirm('Tidak bisa diproses', err, [{ label: 'Mengerti', kind: 'primary', fn: () => this.setState({ dialog: null }) }]); return; }
    this.toast(o.orderNo + ' → ' + BB.STATUS[next].label);
  }

  saveSheet() {
    const st = this.state, f = st.f, db = this.db();
    const fail = msg => { this.setState({ ferr: msg, saving: false }); };
    if (st.saving) return;
    let err = null, msg = '';
    switch (st.sheet) {
      case 'pay': {
        const amount = BB.toInt(f.amount);
        if (isNaN(amount)) return fail('Nominal wajib diisi.');
        this.setState({ saving: true });
        err = this.run('pay.add', { id: f.reqId, orderId: f.orderId, amount, method: f.method, paidAt: f.date + 'T' + BB.nowIso().slice(11), reference: f.ref });
        msg = 'Pembayaran ' + BB.rp(amount) + ' tercatat';
        break;
      }
      case 'cancel': {
        err = this.run('order.status', { orderId: f.orderId, status: 'batal', reason: f.reason });
        msg = 'Pesanan dibatalkan';
        break;
      }
      case 'move': {
        const it = BB.byId(f.itemType === 'product' ? db.products : db.ingredients, f.itemId);
        if (f.mode === 'penyesuaian') {
          const actual = BB.toNum(f.actual);
          if (isNaN(actual)) return fail('Isi stok fisik hasil hitung.');
          err = this.run('stock.move', { id: f.reqId, itemType: f.itemType, itemId: f.itemId, type: 'penyesuaian', actual, refType: f.refType, reason: f.reason });
        } else {
          const q = BB.toNum(f.qty);
          if (isNaN(q)) return fail('Isi jumlah.');
          const cost = f.mode === 'masuk' && f.itemType === 'ingredient' && f.refType === 'pembelian' ? BB.toInt(f.cost) : NaN;
          if (f.mode === 'masuk' && f.itemType === 'ingredient' && f.refType === 'pembelian' && isNaN(cost)) return fail('Isi harga per ' + it.unit + '.');
          const admin = (BB.byId(db.users, st.uid) || {}).role === 'admin';
          err = this.run('stock.move', { id: f.reqId, itemType: f.itemType, itemId: f.itemId, type: f.mode, qty: q, refType: f.refType, reason: f.reason || BB.REF[f.refType], unitCost: isNaN(cost) ? null : cost, finance: admin && f.fin && !isNaN(cost) });
        }
        msg = 'Stok ' + (it ? it.name : '') + ' diperbarui';
        break;
      }
      case 'product': {
        err = this.run('product.save', { id: f.id || BB.uid('p-'), name: f.name, pricePerPcs: BB.toInt(f.pricePcs), pricePerPortion: BB.toInt(f.pricePorsi), pcsPerPortion: BB.toInt(f.isi), minStock: BB.toInt(f.min), isActive: !!f.active });
        msg = f.id ? 'Produk diperbarui. Pesanan lama tetap memakai harga lama.' : 'Produk ditambahkan';
        break;
      }
      case 'ingredient': {
        const min = BB.toNum(f.min), cost = BB.toInt(f.cost), initial = f.initial === '' ? 0 : BB.toNum(f.initial);
        if (isNaN(min)) return fail('Isi stok minimum.');
        if (isNaN(cost)) return fail('Isi harga per satuan.');
        if (isNaN(initial)) return fail('Stok awal harus angka.');
        err = this.run('ingredient.save', { id: f.id || BB.uid('i-'), name: f.name, unit: f.unit, minStock: min, unitCost: cost, initialStock: f.id ? null : initial, isActive: !!f.active });
        msg = f.id ? 'Bahan diperbarui' : 'Bahan ditambahkan';
        break;
      }
      case 'customer': {
        err = this.run('customer.save', { id: f.id || BB.uid('c-'), name: f.name, phone: f.phone, address: f.address, notes: f.notes });
        msg = f.id ? 'Pelanggan diperbarui' : 'Pelanggan ditambahkan';
        break;
      }
      case 'fin': {
        const amount = BB.toInt(f.amount);
        if (isNaN(amount)) return fail('Nominal wajib diisi.');
        if (f.editId) { err = this.run('fin.edit', { id: f.editId, type: f.type, category: f.category, amount, date: f.date, description: f.desc }); msg = 'Transaksi diperbarui. Laporan ikut berubah.'; break; }
        err = this.run('fin.add', { id: f.reqId, type: f.type, category: f.category, amount, date: f.date, description: f.desc });
        msg = BB.FIN[f.type] + ' ' + BB.rp(amount) + ' tercatat';
        break;
      }
      case 'orderEdit': {
        const items = Object.keys(f.lines).map(pid => ({ productId: pid, unit: f.lines[pid].unit, qty: f.lines[pid].qty }));
        err = this.run('order.edit', { orderId: f.orderId, items, deliveryMethod: f.deliv, pickupDate: f.pickup, notes: f.notes });
        msg = 'Pesanan diperbarui. Data penjualan dan laporan ikut berubah.';
        break;
      }
      case 'period': {
        err = this.run('period.add', { id: BB.uid('per-'), openDate: f.open, closeDate: f.close, pickupDate: f.pickup });
        msg = 'Periode baru dibuka';
        break;
      }
      case 'user': {
        err = this.run('user.save', { id: f.id || BB.uid('u-'), name: f.name, email: f.email, role: f.role, status: f.status || 'aktif' });
        msg = f.self ? 'Profil admin diperbarui' : (f.id ? 'Pengguna diperbarui' : 'Pengguna ditambahkan');
        break;
      }
      case 'batch': break;
      default: return;
    }
    if (err) return fail(err);
    this.setState({ sheet: null, ferr: '', saving: false });
    this.toast(msg);
  }

  saveBatch() {
    const f = this.state.f, db = this.db();
    const per = BB.openPeriod(db) || BB.latestPeriod(db);
    const planned = BB.toInt(f.planned), actual = BB.toInt(f.actual), good = BB.toInt(f.good), other = f.other === '' ? 0 : BB.toInt(f.other);
    const errs = [];
    if (isNaN(planned)) errs.push('rencana');
    if (isNaN(actual)) errs.push('hasil aktual');
    if (isNaN(good)) errs.push('layak jual');
    if (errs.length) { this.setState({ ferr: 'Isi ' + errs.join(', ') + ' (pcs).' }); return; }
    const materials = Object.keys(f.mats || {}).map(k => ({ ingredientId: k, qty: BB.toNum(f.mats[k]) })).filter(m => m.qty > 0);
    if (Object.keys(f.mats || {}).some(k => f.mats[k] !== '' && isNaN(BB.toNum(f.mats[k])))) { this.setState({ ferr: 'Jumlah bahan harus angka (pakai koma untuk desimal).' }); return; }
    const err = this.run('batch.add', { id: f.reqId, periodId: per ? per.id : '', productId: f.productId, plannedQty: planned, actualQty: actual, goodQty: good, materials, otherCost: isNaN(other) ? -1 : other });
    if (err) { this.setState({ ferr: err }); return; }
    this.setState(st => ({ ferr: '', stack: st.stack.slice(0, -1) }));
    this.toast('Batch tersimpan, stok ' + BB.short((BB.byId(db.products, f.productId) || {}).name) + ' +' + good + ' pcs');
  }

  renderVals() {
    const P = this.props || {};
    const PLAT = AdminApp.platOf(P);
    const W = PLAT === 'web';
    const A = !W && PLAT !== 'ios', I = PLAT === 'ios';
    const wire = P.mode === 'wireframe';
    const st = this.state;
    const db = this.db();
    const me = BB.byId(db.users, st.uid) || db.users[0];
    const admin = me.role === 'admin';
    const top0 = st.stack[st.stack.length - 1] || { s: 'home' };
    const scr = st.authed ? top0.s : 'login';
    const denied = st.authed && !admin && (scr === 'finance' || scr === 'users');
    const ROOTS_W = ['home', 'orders', 'production', 'stock', 'customers', 'products', 'periods', 'history', 'reports', 'finance', 'users', 'sync'];
    const tabRoot = W ? (ROOTS_W.indexOf(scr) >= 0 && st.stack.length === 1) : ['home', 'orders', 'production', 'stock', 'more'].indexOf(scr) >= 0;
    const self = this;
    const ui = {
      bg: A ? '#FBF7EC' : '#F4F0E5',
      font: wire ? "'Balsamiq Sans', 'Comic Sans MS', cursive" : "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      display: wire ? "'Balsamiq Sans', 'Comic Sans MS', cursive" : "'Lilita One', 'Plus Jakarta Sans', sans-serif",
      filter: wire ? 'grayscale(1) contrast(0.96)' : 'none',
      sec: A ? 'padding:20px 20px 8px;font-size:14px;font-weight:800;color:#56631A' : 'padding:22px 32px 7px;font-size:13px;font-weight:600;color:#6E6250;text-transform:uppercase;letter-spacing:0.04em',
      list: A ? 'gap:8px;margin:0 16px;background:transparent;border-radius:0' : 'gap:0;margin:0 16px;background:#FFFFFF;border-radius:12px',
      row: A ? 'background:#FFFDF7;border:1px solid #E9E0CA;border-radius:16px;padding:14px 16px' : 'background:#FFFFFF;border:0;border-bottom:1px solid #EFE9DA;border-radius:0;padding:12px 16px',
      card: A ? 'background:#FFFDF7;border:1px solid #E9E0CA;border-radius:16px' : 'background:#FFFFFF;border:0;border-radius:12px',
      input: A ? 'height:52px;padding:0 14px;border:1px solid #B8AD92;border-radius:10px;background:#FFFDF7' : 'height:44px;padding:0 14px;border:1px solid #E2D9C3;border-radius:10px;background:#FFFFFF',
      area: A ? 'min-height:84px;padding:12px 14px;border:1px solid #B8AD92;border-radius:10px;background:#FFFDF7' : 'min-height:76px;padding:10px 14px;border:1px solid #E2D9C3;border-radius:10px;background:#FFFFFF',
      label: A ? 'color:#3F4A12;font-weight:700' : 'color:#6E6250;font-weight:600',
      btn: A ? 'height:48px;border-radius:999px' : 'height:50px;border-radius:12px',
      search: A ? 'height:48px;border-radius:999px;background:#F1EBDA' : 'height:38px;border-radius:10px;background:#E8E2D2',
      seg: A ? 'padding:0;gap:0;border:1px solid #8C826C;border-radius:999px;background:transparent' : 'padding:2px;gap:2px;border:0;border-radius:9px;background:#E7E1D0',
      sheetR: A ? '28px 28px 0 0' : '12px 12px 0 0',
      sheetBg: A ? '#FBF7EC' : '#F4F0E5',
      sheetMax: A ? '88%' : '93%'
    };
    if (W) Object.assign(ui, {
      bg: '#F4EFE2',
      sec: 'padding:0 0 8px;font-size:12.5px;font-weight:800;color:#56631A;text-transform:uppercase;letter-spacing:0.05em',
      list: 'gap:0;margin:0;background:#FFFDF7;border:1px solid #E6DDC6;border-radius:14px',
      row: 'background:transparent;border:0;border-bottom:1px solid #EFE9DA;border-radius:0;padding:12px 16px',
      card: 'background:#FFFDF7;border:1px solid #E6DDC6;border-radius:16px',
      input: 'height:44px;padding:0 14px;border:1px solid #CFC5AA;border-radius:10px;background:#FFFFFF',
      area: 'min-height:80px;padding:10px 14px;border:1px solid #CFC5AA;border-radius:10px;background:#FFFFFF',
      label: 'color:#4F4636;font-weight:700',
      btn: 'height:44px;border-radius:10px',
      search: 'height:42px;border-radius:10px;background:#FFFFFF;border:1px solid #DDD3BB',
      seg: 'padding:3px;gap:3px;border:0;border-radius:10px;background:#E9E2CF'
    });
    const seg = on => (A ? (on ? 'background:#EEEDD3;color:#3F4A12;border-radius:999px;font-weight:800' : 'background:transparent;color:#2B2116;border-radius:999px;font-weight:600')
      : (on ? 'background:#FFFFFF;color:#2B2116;border-radius:7px;box-shadow:0 1px 3px rgba(60,50,20,0.18);font-weight:700' : 'background:transparent;color:#2B2116;border-radius:7px;font-weight:600'));
    const chip = on => (A ? (on ? 'background:#EEEDD3;border-color:#56631A;color:#3F4A12;border-radius:8px' : 'background:#FFFDF7;border-color:#B8AD92;color:#2B2116;border-radius:8px')
      : (on ? 'background:#56631A;border-color:#56631A;color:#FFFFFF;border-radius:999px' : 'background:#FFFFFF;border-color:#E2D9C3;color:#2B2116;border-radius:999px'));
    const sw = on => ({
      track: A ? (on ? 'width:52px;height:32px;border-radius:16px;background:#56631A;border:2px solid #56631A' : 'width:52px;height:32px;border-radius:16px;background:#ECE5D2;border:2px solid #8C826C')
        : (on ? 'width:51px;height:31px;border-radius:16px;background:#56631A;border:0' : 'width:51px;height:31px;border-radius:16px;background:#E3DDCB;border:0'),
      thumb: A ? (on ? 'width:24px;height:24px;left:24px;top:2px;background:#FFFFFF' : 'width:16px;height:16px;left:6px;top:6px;background:#8C826C')
        : (on ? 'width:27px;height:27px;left:22px;top:2px;background:#FFFFFF;box-shadow:0 2px 4px rgba(0,0,0,0.2)' : 'width:27px;height:27px;left:2px;top:2px;background:#FFFFFF;box-shadow:0 2px 4px rgba(0,0,0,0.2)')
    });
    const badge = o => ({ label: o.label, bg: o.bg, fg: o.fg });
    const fx = {};
    ['name', 'phone', 'address', 'notes', 'amount', 'date', 'ref', 'qty', 'actual', 'reason', 'cost', 'pricePcs', 'pricePorsi', 'isi', 'min', 'initial', 'desc', 'email', 'open', 'close', 'pickup', 'q', 'planned', 'good', 'other']
      .forEach(k => { fx[k] = e => self.setF(k, e.target.value); });
    fx.actualQty = e => self.setF('actual', e.target.value);
    const f = st.f || {};
    const per = BB.openPeriod(db);
    const latest = BB.latestPeriod(db);
    const perName = p => (p ? p.name : '—');
    const userName = id => (String(id || '').indexOf('cust:') === 0 ? 'pelanggan lewat aplikasi' : (BB.byId(db.users, id) || { name: '—' }).name);
    const orderRow = o => {
      const sb = BB.STATUS[o.status], pb = BB.PAY[o.paymentStatus];
      return { cust: o.customerName, no: o.orderNo, sum: o.itemsSummary, total: BB.rp(o.totalAmount), stLabel: sb.label, stBg: sb.bg, stFg: sb.fg, payLabel: o.status === 'batal' ? 'Tanpa tagihan' : pb.label, payBg: o.status === 'batal' ? '#EFE9DA' : pb.bg, payFg: o.status === 'batal' ? '#6E6250' : pb.fg, pickup: o.status === 'selesai' ? 'Selesai ' + BB.dShort(o.completedAt) : (o.deliveryMethod === 'antar' ? 'Antar ' : 'Ambil ') + BB.dShort(o.pickupDate), open: () => self.go('order', o.id), paid: BB.rp(o.paidAmount), rem: BB.rp(Math.max(0, o.totalAmount - o.paidAmount)), remFg: o.status !== 'batal' && o.totalAmount > o.paidAmount ? '#A4301C' : '#6E6250', created: BB.dShort(o.createdAt), qtyPcs: o.totalQtyPcs + ' pcs' };
    };

    const titles = { home: 'Beranda', orders: 'Pesanan', production: 'Produksi', stock: 'Stok', more: 'Lainnya', 'order-new': 'Pesanan baru', periods: 'Periode PO', 'batch-new': 'Batch produksi', products: 'Produk dan harga', customers: 'Pelanggan', history: 'Riwayat penjualan', finance: 'Keuangan', reports: 'Laporan', users: 'Pengguna', sync: 'Profil dan sinkronisasi' };
    const titleOf = e => {
      if (!e) return '';
      if (e.s === 'order') { const o = BB.byId(db.orders, e.a); return o ? o.orderNo : 'Pesanan'; }
      if (e.s === 'stock-item') { const it = BB.byId(e.b === 'product' ? db.products : db.ingredients, e.a); return it ? it.name : 'Stok'; }
      if (e.s === 'customer') { const c = BB.byId(db.customers, e.a); return c ? c.name : 'Pelanggan'; }
      return titles[e.s] || '';
    };
    const prev = st.stack.length > 1 ? st.stack[st.stack.length - 2] : null;
    const prevTitle = titleOf(prev);
    const top = {
      title: denied ? 'Akses ditolak' : titleOf(top0), back: st.stack.length > 1, noBack: st.stack.length <= 1,
      backLabel: prevTitle && prevTitle.length <= 11 ? prevTitle : 'Kembali', large: I && tabRoot, inline: !(I && tabRoot),
      hasText: false, textLabel: '', textFn: null, hasPlus: false, plusFn: null, plusLabel: ''
    };
    const fab = { show: false, ext: false, label: '', fn: null, bottom: '24px' };
    const pg = { title: top.title, hasSub: false, sub: '', crumbs: [], hasCrumbs: false, hasAction: false, actionLabel: '', action: null };
    const setAdd = (label, fn, ext) => { if (W) { pg.hasAction = true; pg.actionLabel = /baru$/.test(label) ? label : label + ' baru'; pg.action = fn; } else if (A) { fab.show = true; fab.label = label; fab.fn = fn; fab.ext = !!ext; } else { top.hasPlus = true; top.plusFn = fn; top.plusLabel = label; } };
    const setSub = t => { pg.sub = t || ''; pg.hasSub = !!t; };

    const s = { login: false, home: false, orders: false, orderNew: false, order: false, periods: false, production: false, batchNew: false, stock: false, stockItem: false, products: false, customers: false, customer: false, history: false, finance: false, reports: false, users: false, sync: false, more: false, denied: false };
    const keyMap = { 'order-new': 'orderNew', 'batch-new': 'batchNew', 'stock-item': 'stockItem' };
    if (denied) s.denied = true; else s[keyMap[scr] || scr] = true;

    const out = { v: {}, ui, top, fab, s, fx, h: {}, f, lg: {}, hm: {}, ol: {}, on: {}, od: {}, pe: {}, pr: {}, bn: {}, sk: {}, si: {}, pd: {}, cu: {}, cd: {}, hi: {}, fi: {}, rp: {}, us: {}, sy: {}, mo: {}, dn: {}, sh: {}, dlg: {}, tst: {}, nav: {} };
    out.h.back = () => self.back();

    // ---------- LOGIN ----------
    if (scr === 'login') {
      const L = st.login;
      out.lg = {
        email: L.email, pass: L.pass, type: L.show ? 'text' : 'password', showLabel: L.show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi', shown: !!L.show, hidden: !L.show,
        errEmail: L.errEmail, hasErrEmail: !!L.errEmail, errPass: L.errPass, hasErrPass: !!L.errPass, banner: L.banner, hasBanner: !!L.banner,
        emailBorder: L.errEmail ? 'border-color:#A4301C;border-width:2px' : '', passBorder: L.errPass ? 'border-color:#A4301C;border-width:2px' : '',
        onEmail: e => self.setLogin({ email: e.target.value, errEmail: '', banner: '' }),
        onPass: e => self.setLogin({ pass: e.target.value, errPass: '', banner: '' }),
        toggle: () => self.setLogin({ show: !st.login.show }),
        submit: () => self.doLogin(st.login.email, st.login.pass),
        demoAdmin: () => self.doLogin('admin@contoh.id', BB.DEMO_PASS),
        demoStaf: () => self.doLogin('staf@contoh.id', BB.DEMO_PASS),
        demoOff: () => { self.setLogin({ email: 'rani@contoh.id', pass: BB.DEMO_PASS }); self.doLogin('rani@contoh.id', BB.DEMO_PASS); }
      };
    }

    // ---------- HOME ----------
    if (s.home) {
      const pid = per ? per.id : (latest ? latest.id : '');
      const po = db.orders.filter(o => o.periodId === pid);
      const active = po.filter(o => BB.ACTIVE.indexOf(o.status) >= 0);
      const nd = pid ? BB.needs(db, pid) : [];
      const maxNeed = Math.max(1, ...nd.map(n => n.need));
      const shortTotal = nd.reduce((x, n) => x + n.short, 0);
      const received = db.payments.filter(p => p.periodId === pid).reduce((x, p) => x + p.amount, 0);
      const unpaid = po.filter(o => o.status !== 'batal' && o.paymentStatus !== 'lunas');
      const low = BB.lowStock(db);
      const alerts = [];
      const pend = (db.claims || []).filter(c => c.status === 'menunggu');
      if (pend.length) alerts.push({ title: pend.length + ' konfirmasi bayar dari pelanggan', sub: pend.slice(0, 2).map(c => c.orderNo + ' · ' + BB.rp(c.amount)).join(', ') + ' · periksa buktinya', bg: '#FCEBC4', fg: '#8A5A00', go: () => self.setState({ stack: [{ s: 'orders' }, { s: 'order', a: pend[0].orderId }] }) });
      if (low.length) alerts.push({ title: low.length + ' barang di bawah stok minimum', sub: low.slice(0, 3).map(x => BB.short(x.it.name)).join(', ') + (low.length > 3 ? ', …' : ''), bg: '#FCEBC4', fg: '#8A5A00', go: () => self.setState({ stack: [{ s: 'stock' }], stockTab: low[0].kind === 'product' ? 'produk' : 'bahan' }) });
      if (unpaid.length) alerts.push({ title: unpaid.length + ' pesanan belum lunas', sub: 'Sisa tagihan ' + BB.rp(BB.receivable(db, pid)), bg: '#F9E0D9', fg: '#A4301C', go: () => self.setState({ stack: [{ s: 'orders' }], ordFilter: 'belum', ordPeriod: pid }) });
      if (shortTotal > 0) alerts.push({ title: shortTotal + ' pcs perlu diproduksi', sub: nd.filter(n => n.short > 0).map(n => BB.short(n.product.name) + ' ' + n.short).join(', '), bg: '#EEEDD3', fg: '#3F4A12', go: () => self.tab('production') });
      out.hm = {
        greet: 'Halo, ' + me.name, role: admin ? 'Admin' : 'Staf', hasPeriod: !!per, noPeriod: !per, canOpen: !per && admin,
        periodName: per ? per.name : '', periodSub: per ? 'Tutup ' + BB.dDay(per.closeDate) + ' · ambil ' + BB.dDay(per.pickupDate) : '',
        k1: String(active.length), k2: String(shortTotal), k3: BB.rp(received), k4: BB.rp(BB.receivable(db, pid)),
        syncText: st.offline ? 'Offline · ' + st.pending.length : 'Tersinkron', syncDot: st.offline ? '#F4C24F' : '#9BD27A',
        alerts, hasAlerts: alerts.length > 0, noAlerts: alerts.length === 0,
        needs: nd.filter(n => n.need > 0 || n.stock > 0).map(n => ({ name: BB.short(n.product.name), w: Math.round(n.need / maxNeed * 100) + '%', c: n.short > 0 ? '#C98A00' : '#56631A', label: n.need + ' pcs dipesan · stok ' + n.stock, shortLabel: n.short > 0 ? 'Kurang ' + n.short : 'Cukup', shortFg: n.short > 0 ? '#8A5A00' : '#2F6B2F' })),
        goPeriods: () => self.setState({ stack: W ? [{ s: 'periods' }] : [{ s: 'orders' }, { s: 'periods' }] }),
        goSync: () => self.setState({ stack: W ? [{ s: 'sync' }] : [{ s: 'more' }, { s: 'sync' }] }),
        recent: po.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 6).map(orderRow), goOrders: () => self.tab('orders'),
        qNew: () => self.startOrder(),
        qPay: () => self.setState({ stack: [{ s: 'orders' }], ordFilter: 'belum', ordPeriod: pid }),
        qBatch: () => self.tab('production'),
        qStock: () => self.setState({ stack: [{ s: 'stock' }], stockTab: 'bahan' }),
        goProd: () => self.tab('production')
      };
      if (per) setSub(per.name + ' · tutup ' + BB.dDay(per.closeDate) + ' · ambil ' + BB.dDay(per.pickupDate));
      if (W) setAdd('Pesanan baru', () => self.startOrder(), true);
    }

    // ---------- ORDERS ----------
    if (s.orders) {
      const pid = st.ordPeriod || (per ? per.id : (latest ? latest.id : ''));
      const p0 = BB.byId(db.periods, pid);
      const po = db.orders.filter(o => o.periodId === pid).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      const q = st.ordQ.trim().toLowerCase();
      const filters = [['semua', 'Semua', () => true], ['baru', 'Baru', o => o.status === 'baru'], ['diproses', 'Diproses', o => o.status === 'diproses'], ['siap', 'Siap', o => o.status === 'siap'], ['selesai', 'Selesai', o => o.status === 'selesai'], ['batal', 'Batal', o => o.status === 'batal'], ['belum', 'Belum lunas', o => o.status !== 'batal' && o.paymentStatus !== 'lunas']];
      const fsel = filters.find(x => x[0] === st.ordFilter) || filters[0];
      const rows = po.filter(fsel[2]).filter(o => !q || o.customerName.toLowerCase().indexOf(q) >= 0 || o.orderNo.toLowerCase().indexOf(q) >= 0).map(orderRow);
      out.ol = {
        periodLabel: p0 ? 'PO #' + p0.number : 'Pilih periode', periodSt: p0 ? (p0.status === 'dibuka' ? 'Dibuka' : 'Ditutup') : '', count: rows.length + ' dari ' + po.length + ' pesanan',
        q: st.ordQ, onQ: e => self.setState({ ordQ: e.target.value }),
        chips: filters.map(x => ({ label: x[1] + ' ' + po.filter(x[2]).length, style: chip(x[0] === fsel[0]), on: x[0] === fsel[0], pick: () => self.setState({ ordFilter: x[0] }) })),
        rows, empty: rows.length === 0, emptyText: q ? 'Tidak ada pesanan yang cocok dengan "' + st.ordQ + '".' : 'Belum ada pesanan di filter ini.',
        pickPeriod: () => self.openSheet('pickPeriod', { target: 'ordPeriod' }),
        goPeriods: () => (W ? self.tab('periods') : self.go('periods'))
      };
      setAdd(W ? 'Pesanan baru' : 'Pesanan', () => self.startOrder(), true);
      setSub(p0 ? p0.name + ' · ' + (p0.status === 'dibuka' ? 'dibuka' : 'ditutup') : '');
    }

    // ---------- ORDER NEW ----------
    if (s.orderNew) {
      const on = st.on || AdminApp.blankOrder(db, false);
      const cust = on.customerId ? BB.byId(db.customers, on.customerId) : null;
      let totalPcs = 0, total = 0;
      const prods = BB.sortProducts(db.products).filter(p => p.isActive).map(p => {
        const l = on.lines[p.id] || { unit: 'porsi', qty: 0 };
        const price = l.unit === 'porsi' ? p.pricePerPortion : p.pricePerPcs;
        const pcs = l.qty * (l.unit === 'porsi' ? p.pcsPerPortion : 1);
        totalPcs += pcs; total += l.qty * price;
        const setLine = patch => self.setState(s0 => { const lines = Object.assign({}, s0.on.lines); lines[p.id] = Object.assign({}, lines[p.id] || { unit: 'porsi', qty: 0 }, patch); return { on: Object.assign({}, s0.on, { lines, errItems: '' }) }; });
        return {
          name: BB.short(p.name), price: BB.rp(p.pricePerPcs) + '/pcs · ' + BB.rp(p.pricePerPortion) + '/porsi isi ' + p.pcsPerPortion,
          qty: String(l.qty), has: l.qty > 0, sub: l.qty > 0 ? l.qty + ' × ' + BB.rp(price) + ' = ' + BB.rp(l.qty * price) : 'Belum dipesan',
          subFg: l.qty > 0 ? '#3F4A12' : '#6E6250',
          pcsStyle: seg(l.unit === 'pcs'), porsiStyle: seg(l.unit === 'porsi'), pcsOn: A && l.unit === 'pcs', porsiOn: A && l.unit === 'porsi',
          setPcs: () => setLine({ unit: 'pcs' }), setPorsi: () => setLine({ unit: 'porsi' }),
          inc: () => setLine({ qty: Math.min(999, (l.qty || 0) + 1) }), dec: () => setLine({ qty: Math.max(0, (l.qty || 0) - 1) }),
          decDis: l.qty <= 0, decFg: l.qty <= 0 ? '#B8AD92' : '#3F4A12'
        };
      });
      out.on = {
        hasPeriod: !!per, noPeriod: !per, periodName: per ? per.name : '', periodSub: per ? 'Dibuka · ambil ' + BB.dDay(per.pickupDate) : '',
        hasCust: !!cust && !on.newCust, custName: cust ? cust.name : '', custSub: cust ? (BB.showPhone(cust.phone) || 'Tanpa nomor WA') : '',
        pickMode: !cust && !on.newCust, newCust: on.newCust,
        pickCust: () => self.openSheet('pickCust', { q: '' }),
        toggleNew: () => self.setOn({ newCust: !st.on.newCust, customerId: '', errCust: '' }),
        clearCust: () => self.setOn({ customerId: '' }),
        ncName: on.ncName, ncPhone: on.ncPhone, onNcName: e => self.setOn({ ncName: e.target.value, errCust: '' }), onNcPhone: e => self.setOn({ ncPhone: e.target.value, errPhone: '' }),
        errCust: on.errCust, hasErrCust: !!on.errCust, errPhone: on.errPhone, hasErrPhone: !!on.errPhone, errItems: on.errItems, hasErrItems: !!on.errItems,
        prods,
        ambil: seg(on.deliveryMethod === 'ambil'), antar: seg(on.deliveryMethod === 'antar'), ambilOn: A && on.deliveryMethod === 'ambil', antarOn: A && on.deliveryMethod === 'antar',
        setAmbil: () => self.setOn({ deliveryMethod: 'ambil' }), setAntar: () => self.setOn({ deliveryMethod: 'antar' }),
        dateLabel: on.deliveryMethod === 'antar' ? 'Tanggal antar' : 'Tanggal ambil',
        pickup: on.pickupDate, onPickup: e => self.setOn({ pickupDate: e.target.value }), notes: on.notes, onNotes: e => self.setOn({ notes: e.target.value }),
        totalPcs: totalPcs + ' pcs', total: BB.rp(total), save: () => self.saveOrder(),
        sel: prods.filter(p => p.has).map(p => ({ name: p.name, sub: p.sub })), hasSel: prods.some(p => p.has), noSel: !prods.some(p => p.has), cancel: () => self.back()
      };
      if (per) setSub('Masuk ke ' + per.name);
      if (I) { top.hasText = true; top.textLabel = 'Simpan'; top.textFn = () => self.saveOrder(); top.backLabel = 'Batal'; }
    }

    // ---------- ORDER DETAIL ----------
    if (s.order) {
      const o = BB.byId(db.orders, top0.a);
      if (o) {
        const items = db.items.filter(i => i.orderId === o.id);
        const pays = db.payments.filter(p => p.orderId === o.id).sort((a, b) => (a.paidAt < b.paidAt ? -1 : 1));
        const idx = BB.FLOW.indexOf(o.status);
        const next = o.status === 'batal' ? null : BB.FLOW[idx + 1];
        const nextLabel = { diproses: 'Mulai proses', siap: 'Tandai siap diambil', selesai: o.deliveryMethod === 'antar' ? 'Tandai sudah diantar' : 'Tandai sudah diambil' };
        const changed = items.filter(i => { const pr = BB.byId(db.products, i.productId); return pr && i.unitPrice !== (i.unit === 'porsi' ? pr.pricePerPortion : pr.pricePerPcs); });
        const sb = BB.STATUS[o.status], pb = BB.PAY[o.paymentStatus];
        const rem = o.totalAmount - o.paidAmount;
        out.od = {
          ok: true, no: o.orderNo, cust: o.customerName, phone: BB.showPhone(o.customerPhone) || 'Tanpa nomor WA', stLabel: sb.label, stBg: sb.bg, stFg: sb.fg,
          payLabel: pb.label, payBg: pb.bg, payFg: pb.fg, isCancelled: o.status === 'batal', notCancelled: o.status !== 'batal',
          created: 'Dibuat ' + BB.dTime(o.createdAt) + ' oleh ' + userName(o.createdBy), period: perName(BB.byId(db.periods, o.periodId)),
          deliv: (o.deliveryMethod === 'antar' ? 'Diantar · ' : 'Diambil · ') + BB.dDay(o.pickupDate), notes: o.notes, hasNotes: !!o.notes,
          steps: BB.FLOW.map((k, i) => ({ label: BB.STATUS[k].label.replace(' diambil', ''), dot: i <= idx ? '#56631A' : '#D9CFB6', fg: i === idx ? '#2B2116' : '#6E6250', fw: i === idx ? '800' : '600', left: i === 0 ? 'transparent' : (i <= idx ? '#56631A' : '#D9CFB6'), right: i === 3 ? 'transparent' : (i < idx ? '#56631A' : '#D9CFB6') })),
          items: items.map(i => ({ name: BB.short(i.productName), qty: i.qty + ' ' + i.unit + (i.unit === 'porsi' ? ' · ' + i.qtyPcs + ' pcs' : ''), price: '@' + BB.rp(i.unitPrice), sub: BB.rp(i.subtotal) })),
          total: BB.rp(o.totalAmount), paid: BB.rp(o.paidAmount), rem: BB.rp(rem), remFg: rem > 0 ? '#A4301C' : '#2F6B2F', totalPcs: o.totalQtyPcs + ' pcs',
          priceChanged: changed.length > 0, priceNote: changed.length ? 'Harga ' + changed.map(i => BB.short(i.productName)).join(', ') + ' sudah diubah di master produk. Pesanan ini tetap memakai harga saat dipesan.' : '',
          pays: pays.map(p => ({ amount: BB.rp(p.amount), title: (p.type === 'pelunasan' ? 'Pelunasan' : 'Uang muka') + ' · ' + BB.METHOD[p.method], sub: BB.dTime(p.paidAt) + (p.reference ? ' · ' + p.reference : '') + ' · ' + userName(p.createdBy), after: 'Sisa ' + BB.rp(p.remainingAfter) })),
          claims: (db.claims || []).filter(c => c.orderId === o.id && c.status === 'menunggu').map(c => ({ title: 'Konfirmasi pelanggan · ' + BB.METHOD[c.method], sub: BB.dTime(c.createdAt) + (c.reference ? ' · ' + c.reference : '') + ' · bukti: ' + c.proofName, amount: BB.rp(c.amount), accept: () => self.reviewClaim(c, true), reject: () => self.reviewClaim(c, false) })),
          canEdit: admin && BB.ACTIVE.indexOf(o.status) >= 0, edit: () => self.openSheet('orderEdit', AdminApp.orderEditForm(db, o)), editedNote: o.editedAt ? 'Diubah admin ' + BB.dTime(o.editedAt) : '', hasEdited: !!o.editedAt,
          hasPays: pays.length > 0, noPays: pays.length === 0 && o.status !== 'batal',
          canPay: o.status !== 'batal' && rem > 0, pay: () => self.openSheet('pay', AdminApp.payForm(o.id)),
          hasNext: !!next, nextLabel: next ? nextLabel[next] : '', next: () => self.advance(o, next),
          canCancel: BB.ACTIVE.indexOf(o.status) >= 0 && o.paidAmount === 0, cancel: () => self.openSheet('cancel', { orderId: o.id, reason: '' }),
          cancelLocked: BB.ACTIVE.indexOf(o.status) >= 0 && o.paidAmount > 0,
          cancelReason: o.cancelReason, custLine: o.customerName + ' · ' + (BB.showPhone(o.customerPhone) || 'tanpa nomor WA'), doneText: o.status === 'selesai' ? 'Selesai ' + BB.dTime(o.completedAt) + '. Stok produk sudah dikurangi.' : '', isDone: o.status === 'selesai'
        };
        setSub(o.customerName + ' · ' + BB.STATUS[o.status].label + ' · ' + BB.PAY[o.paymentStatus].label);
      } else out.od = { ok: false };
    }

    // ---------- PERIODS ----------
    if (s.periods) {
      const rows = db.periods.slice().sort((a, b) => b.number - a.number).map(p => {
        const po = db.orders.filter(o => o.periodId === p.id && o.status !== 'batal');
        const open = p.status === 'dibuka';
        return {
          name: p.name, dates: 'Buka ' + BB.dShort(p.openDate) + ' · tutup ' + BB.dShort(p.closeDate) + ' · ambil ' + BB.dShort(p.pickupDate),
          stats: po.length + ' pesanan · ' + BB.rp(po.reduce((x, o) => x + o.totalAmount, 0)) + ' tagihan', stLabel: open ? 'Dibuka' : 'Ditutup', stBg: open ? '#E3F0DA' : '#EFE9DA', stFg: open ? '#2F6B2F' : '#6E6250',
          canClose: open && admin, close: () => self.confirm('Tutup ' + p.name + '?', 'Pesanan baru tidak bisa ditambahkan ke periode ini setelah ditutup. Pesanan yang sudah ada tetap bisa diproses dan dibayar.', [
            { label: 'Tutup periode', kind: 'danger', fn: () => { const err = self.run('period.close', { periodId: p.id }); self.setState({ dialog: null }); self.toast(err || p.name + ' ditutup', err ? 'err' : 'ok'); } },
            { label: 'Batal', kind: 'plain', fn: () => self.setState({ dialog: null }) }])
        };
      });
      out.pe = { rows, staffNote: !admin, adminNote: admin && !!per, canOpen: admin && !per };
      if (admin && !per) setAdd('Periode baru', () => { const d = BB.todayIso(); self.openSheet('period', { open: d, close: '', pickup: '' }); }, true);
    }

    // ---------- PRODUCTION ----------
    if (s.production) {
      const pid = st.prodPeriod || (per ? per.id : (latest ? latest.id : ''));
      const p0 = BB.byId(db.periods, pid);
      const nd = pid ? BB.needs(db, pid) : [];
      const batches = db.batches.filter(b => b.periodId === pid).sort((a, b) => (a.producedAt < b.producedAt ? 1 : -1));
      out.pr = {
        periodLabel: p0 ? 'PO #' + p0.number : 'Pilih periode', pickPeriod: () => self.openSheet('pickPeriod', { target: 'prodPeriod' }),
        rows: nd.map(n => ({ name: BB.short(n.product.name), need: String(n.need), stock: String(n.stock), short: n.short > 0 ? String(n.short) : '0', shortBg: n.short > 0 ? '#FCEBC4' : '#E3F0DA', shortFg: n.short > 0 ? '#8A5A00' : '#2F6B2F', make: () => { self.setState(s0 => ({ stack: s0.stack.concat([{ s: 'batch-new', a: n.product.id }]), f: AdminApp.batchForm(db, n.product.id), ferr: '' })); } })),
        totNeed: String(nd.reduce((x, n) => x + n.need, 0)), totStock: String(nd.reduce((x, n) => x + Math.min(n.stock, n.need), 0)), totShort: String(nd.reduce((x, n) => x + n.short, 0)),
        batches: batches.map(b => ({ planned: String(b.plannedQty), actual: String(b.actualQty), good: String(b.goodQty), wasteQ: String(b.wasteQty), matC: BB.rp(b.materialCost), otherC: BB.rp(b.otherCost), at: BB.dTime(b.producedAt), by: userName(b.createdBy), name: BB.short(b.productName), when: BB.dTime(b.producedAt) + ' · ' + userName(b.createdBy), line: 'Rencana ' + b.plannedQty + ' · hasil ' + b.actualQty + ' · layak ' + b.goodQty + ' · susut ' + b.wasteQty, cost: BB.rp(b.costPerPcs) + '/pcs', mat: 'Bahan ' + BB.rp(b.materialCost) + ' + lain ' + BB.rp(b.otherCost) })),
        hasBatches: batches.length > 0, noBatches: batches.length === 0,
        isAdmin: admin, goProducts: () => (W ? self.tab('products') : self.go('products')), goIngr: () => self.setState({ stack: [{ s: 'stock' }], stockTab: 'bahan', sheet: null }), goProdStock: () => self.setState({ stack: [{ s: 'stock' }], stockTab: 'produk', sheet: null })
      };
      setSub(p0 ? 'Kebutuhan dari pesanan aktif ' + p0.name : '');
      setAdd('Batch', () => { const first = (nd.find(n => n.short > 0) || nd[0] || { product: db.products[0] }).product.id; self.setState(s0 => ({ stack: s0.stack.concat([{ s: 'batch-new', a: first }]), f: AdminApp.batchForm(db, first), ferr: '' })); }, true);
    }

    // ---------- BATCH NEW ----------
    if (s.batchNew) {
      const pr = BB.byId(db.products, f.productId) || db.products[0];
      const planned = BB.toInt(f.planned), actual = BB.toInt(f.actual), good = BB.toInt(f.good), other = f.other === '' ? 0 : BB.toInt(f.other);
      let matCost = 0;
      const mats = db.ingredients.filter(i => i.isActive).map(i => {
        const v = (f.mats || {})[i.id] || '';
        const n = BB.toNum(v);
        if (n > 0) matCost += n * i.unitCost;
        const over = n > i.stockQty + 1e-9;
        return { name: i.name, unit: i.unit, stock: 'Stok ' + BB.qty(i.stockQty) + ' ' + i.unit, val: v, over, overText: over ? 'Melebihi stok' : '', bd: over ? 'border-color:#A4301C' : '', onVal: e => { const val = e.target.value; self.setState(s0 => ({ f: Object.assign({}, s0.f, { mats: Object.assign({}, s0.f.mats, { [i.id]: val }) }), ferr: '' })); } };
      });
      matCost = Math.round(matCost);
      const waste = !isNaN(actual) && !isNaN(good) ? actual - good : null;
      out.bn = {
        period: per ? per.name : (latest ? latest.name + ' (ditutup)' : '—'),
        prods: BB.sortProducts(db.products).filter(p => p.isActive).map(p => ({ label: BB.short(p.name), style: chip(p.id === pr.id), on: A && p.id === pr.id, pick: () => self.setF('productId', p.id) })),
        planned: f.planned, actual: f.actual, good: f.good, other: f.other, mats,
        waste: waste == null ? '—' : String(waste) + ' pcs', wasteFg: waste != null && waste < 0 ? '#A4301C' : '#2B2116',
        matCost: BB.rp(matCost), cpp: !isNaN(good) && good > 0 ? BB.rp(Math.round((matCost + (isNaN(other) ? 0 : other)) / good)) + ' per pcs' : '—',
        err: st.ferr, hasErr: !!st.ferr, save: () => self.saveBatch()
      };
      if (I) { top.hasText = true; top.textLabel = 'Simpan'; top.textFn = () => self.saveBatch(); }
    }

    // ---------- STOCK ----------
    if (s.stock) {
      const isP = st.stockTab !== 'bahan';
      const list = isP ? BB.sortProducts(db.products).filter(p => p.isActive) : db.ingredients.filter(i => i.isActive);
      const low = list.filter(x => BB.level(x) !== 'aman');
      out.sk = {
        tP: seg(isP), tI: seg(!isP), tPOn: A && isP, tIOn: A && !isP, setP: () => self.setState({ stockTab: 'produk' }), setI: () => self.setState({ stockTab: 'bahan' }),
        hasWarn: low.length > 0, warn: low.length + ' ' + (isP ? 'produk' : 'bahan') + ' di bawah stok minimum',
        rows: list.map(x => {
          const lv = BB.LEVEL[BB.level(x)];
          const max = Math.max(x.minStock * 3, x.stockQty, 1);
          return { minOnly: BB.qty(x.minStock) + ' ' + x.unit, cost: isP ? '—' : BB.rp(x.unitCost) + '/' + x.unit, name: isP ? x.name : x.name, qty: BB.qty(x.stockQty) + ' ' + x.unit, min: 'Min. ' + BB.qty(x.minStock) + ' ' + x.unit + (isP ? '' : ' · ' + BB.rp(x.unitCost) + '/' + x.unit), lvl: lv.label, lvBg: lv.bg, lvFg: lv.fg, w: Math.min(100, Math.round(x.stockQty / max * 100)) + '%', bar: lv.bar, open: () => self.go('stock-item', x.id, isP ? 'product' : 'ingredient'), canEdit: admin, editLabel: 'Ubah ' + (isP ? 'produk' : 'bahan'), edit: () => (isP ? self.openSheet('product', AdminApp.productForm(x)) : self.openSheet('ingredient', AdminApp.ingredientForm(x))) };
        }),
        isProd: isP, isIng: !isP,
        note: isP ? 'Stok produk bertambah dari batch produksi dan berkurang saat pesanan selesai.' : 'Stok bahan berkurang otomatis saat batch produksi disimpan.'
      };
      if (admin) setAdd(isP ? 'Produk' : 'Bahan', () => (isP ? self.openSheet('product', AdminApp.productForm(null)) : self.openSheet('ingredient', AdminApp.ingredientForm(null))), true);
    }

    // ---------- STOCK ITEM ----------
    if (s.stockItem) {
      const isP = top0.b === 'product';
      const it = BB.byId(isP ? db.products : db.ingredients, top0.a);
      if (it) {
        const lv = BB.LEVEL[BB.level(it)];
        const moves = db.moves.filter(m => m.itemId === it.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
        out.si = {
          ok: true, name: it.name, kind: isP ? 'Produk jadi' : 'Bahan baku', qty: BB.qty(it.stockQty), unit: it.unit, lvl: lv.label, lvBg: lv.bg, lvFg: lv.fg,
          min: BB.qty(it.minStock) + ' ' + it.unit, cost: isP ? '—' : BB.rp(it.unitCost) + '/' + it.unit, isIng: !isP,
          moves: moves.map(m => ({ kind: m.type === 'masuk' ? 'Masuk' : m.type === 'keluar' ? 'Keluar' : 'Penyesuaian', src: BB.REF[m.refType], by: userName(m.createdBy), at: BB.dTime(m.createdAt), note: m.reason && m.reason !== BB.REF[m.refType] ? m.reason : '—', isIn: m.type === 'masuk', isOut: m.type === 'keluar', isAdj: m.type === 'penyesuaian', title: (m.type === 'masuk' ? 'Masuk' : m.type === 'keluar' ? 'Keluar' : 'Penyesuaian') + ' · ' + BB.REF[m.refType], sub: BB.dTime(m.createdAt) + ' · ' + userName(m.createdBy) + (m.reason && m.reason !== BB.REF[m.refType] ? ' · ' + m.reason : ''), delta: BB.signed(m.delta), dFg: m.delta >= 0 ? '#2F6B2F' : '#A4301C', bal: 'Saldo ' + BB.qty(m.balanceAfter), balQ: BB.qty(m.balanceAfter), ic: m.type === 'masuk' ? '#E3F0DA' : m.type === 'keluar' ? '#F9E0D9' : '#FCEBC4', icFg: m.type === 'masuk' ? '#2F6B2F' : m.type === 'keluar' ? '#A4301C' : '#8A5A00' })),
          count: moves.length + ' catatan · riwayat tidak bisa diubah atau dihapus',
          doIn: () => self.openSheet('move', AdminApp.moveForm(isP ? 'product' : 'ingredient', it.id, 'masuk')),
          doOut: () => self.openSheet('move', AdminApp.moveForm(isP ? 'product' : 'ingredient', it.id, 'keluar')),
          doAdj: () => self.openSheet('move', AdminApp.moveForm(isP ? 'product' : 'ingredient', it.id, 'penyesuaian')),
          canEdit: admin, edit: () => (isP ? self.openSheet('product', AdminApp.productForm(it)) : self.openSheet('ingredient', AdminApp.ingredientForm(it)))
        };
      } else out.si = { ok: false };
    }

    // ---------- PRODUCTS ----------
    if (s.products) {
      out.pd = {
        rows: BB.sortProducts(db.products).map(p => ({ pcs: BB.rp(p.pricePerPcs), porsi: BB.rp(p.pricePerPortion), isi: p.pcsPerPortion + ' pcs', stockQ: p.stockQty + ' pcs', minQ: p.minStock + ' pcs', actLabel: admin ? 'Ubah' : 'Lihat', name: p.name, price: BB.rp(p.pricePerPcs) + '/pcs · ' + BB.rp(p.pricePerPortion) + '/porsi (' + p.pcsPerPortion + ' pcs)', stock: 'Stok ' + p.stockQty + ' pcs · min. ' + p.minStock, act: p.isActive ? 'Aktif' : 'Nonaktif', actBg: p.isActive ? '#E3F0DA' : '#EFE9DA', actFg: p.isActive ? '#2F6B2F' : '#6E6250', op: p.isActive ? '1' : '0.6', open: () => self.openSheet('product', AdminApp.productForm(p)) })),
        staff: !admin
      };
      if (admin) setAdd('Produk', () => self.openSheet('product', AdminApp.productForm(null)), true);
    }

    // ---------- CUSTOMERS ----------
    if (s.customers) {
      const q = st.custQ.trim().toLowerCase();
      const rows = db.customers.filter(c => !q || c.name.toLowerCase().indexOf(q) >= 0 || (c.phone || '').indexOf(BB.digits(q)) >= 0 && BB.digits(q)).map(c => {
        const os = db.orders.filter(o => o.customerId === c.id && o.status !== 'batal');
        return { address: c.address || '—', count: String(os.length), spent: BB.rp(os.reduce((x, o) => x + o.totalAmount, 0)), phoneOnly: BB.showPhone(c.phone) || '—', name: c.name, initial: c.name.replace(/^(Bu|Pak|Mas|Mbak|Kak)\s+/i, '').slice(0, 1).toUpperCase(), phone: BB.showPhone(c.phone) || 'Tanpa nomor WA', stats: os.length + ' pesanan · ' + BB.rp(os.reduce((x, o) => x + o.totalAmount, 0)), open: () => self.go('customer', c.id) };
      }).sort((a, b) => a.name.localeCompare(b.name));
      out.cu = { q: st.custQ, onQ: e => self.setState({ custQ: e.target.value }), rows, empty: rows.length === 0 };
      setAdd('Pelanggan', () => self.openSheet('customer', AdminApp.customerForm(null)), false);
    }

    // ---------- CUSTOMER DETAIL ----------
    if (s.customer) {
      const c = BB.byId(db.customers, top0.a);
      if (c) {
        const os = db.orders.filter(o => o.customerId === c.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        const valid = os.filter(o => o.status !== 'batal');
        out.cd = {
          ok: true, name: c.name, phone: BB.showPhone(c.phone) || 'Tanpa nomor WA', address: c.address || 'Alamat belum diisi', notes: c.notes, hasNotes: !!c.notes,
          stats: valid.length + ' pesanan · ' + BB.rp(valid.reduce((x, o) => x + o.totalAmount, 0)) + ' · sisa ' + BB.rp(valid.reduce((x, o) => x + o.totalAmount - o.paidAmount, 0)),
          orders: os.map(orderRow), hasOrders: os.length > 0, noOrders: os.length === 0,
          edit: () => self.openSheet('customer', AdminApp.customerForm(c))
        };
      } else out.cd = { ok: false };
    }

    // ---------- HISTORY ----------
    if (s.history) {
      const pf = st.histPeriod, pay = st.histPay, mth = st.histMethod;
      const perIds = db.periods.slice().sort((a, b) => b.number - a.number);
      let os = db.orders.filter(o => o.status !== 'batal');
      if (pf !== 'semua') os = os.filter(o => o.periodId === pf);
      if (pay !== 'semua') os = os.filter(o => o.paymentStatus === pay);
      if (mth !== 'semua') os = os.filter(o => db.payments.some(p => p.orderId === o.id && p.method === mth));
      os = os.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      const recv = os.reduce((x, o) => x + o.paidAmount, 0), bill = os.reduce((x, o) => x + o.totalAmount, 0);
      const mk = (key, val, label, cur) => ({ label, style: chip(cur === val), on: A && cur === val, pick: () => self.setState({ [key]: val }) });
      out.hi = {
        perChips: [mk('histPeriod', 'semua', 'Semua periode', pf)].concat(perIds.map(p => mk('histPeriod', p.id, 'PO #' + p.number, pf))),
        payChips: [mk('histPay', 'semua', 'Semua status', pay), mk('histPay', 'lunas', 'Lunas', pay), mk('histPay', 'dp', 'Uang muka', pay), mk('histPay', 'belum_bayar', 'Belum bayar', pay)],
        mChips: [mk('histMethod', 'semua', 'Semua metode', mth)].concat(Object.keys(BB.METHOD).map(k => mk('histMethod', k, BB.METHOD[k], mth))),
        count: String(os.length), bill: BB.rp(bill), recv: BB.rp(recv), rem: BB.rp(bill - recv), rows: os.map(orderRow), empty: os.length === 0
      };
    }

    // ---------- FINANCE ----------
    if (s.finance && !denied) {
      const isSum = st.finTab !== 'transaksi';
      const plv = BB.pl(db), c = BB.cash(db);
      const tx = db.fin.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.createdAt < b.createdAt ? 1 : -1)));
      const sign = { modal: 1, pemasukan_lain: 1, pengeluaran: -1, penarikan_pribadi: -1 };
      const tone = { modal: ['#EEEDD3', '#3F4A12'], pemasukan_lain: ['#E3F0DA', '#2F6B2F'], pengeluaran: ['#F9E0D9', '#A4301C'], penarikan_pribadi: ['#FCEBC4', '#8A5A00'] };
      out.fi = {
        tS: seg(isSum), tT: seg(!isSum), tSOn: A && isSum, tTOn: A && !isSum, isSum, isTx: !isSum, setS: () => self.setState({ finTab: 'ringkasan' }), setT: () => self.setState({ finTab: 'transaksi' }),
        sales: BB.rp(plv.sales), hpp: '−' + BB.rp(plv.hpp), gross: BB.rp(plv.gross), opex: '−' + BB.rp(plv.opex), otherIn: '+' + BB.rp(plv.otherIn), net: BB.rp(plv.net), netFg: plv.net >= 0 ? '#2F6B2F' : '#A4301C',
        soldNote: plv.orders + ' pesanan selesai · ' + plv.sold + ' pcs terjual',
        modal: BB.rp(c.modal), recv: '+' + BB.rp(c.received), cIn: '+' + BB.rp(c.otherIn), buy: '−' + BB.rp(c.buy), cOpex: '−' + BB.rp(c.opex), wd: '−' + BB.rp(c.withdraw), bal: BB.rp(c.balance),
        piutang: BB.rp(BB.receivable(db)),
        rows: tx.map(t => ({ date: BB.dShort(t.date), typeL: BB.FIN[t.type], cat: t.category ? BB.FINCAT[t.category] : '—', by: userName(t.createdBy), title: t.description, sub: BB.dShort(t.date) + ' · ' + BB.FIN[t.type] + (t.category ? ' · ' + BB.FINCAT[t.category] : '') + ' · ' + userName(t.createdBy), amount: (sign[t.type] > 0 ? '+' : '−') + BB.rp(t.amount), fg: sign[t.type] > 0 ? '#2F6B2F' : '#A4301C', bg: tone[t.type][0], ic: tone[t.type][1], isIn: sign[t.type] > 0, isOut: sign[t.type] < 0, canEdit: admin, edit: () => self.openSheet('fin', { editId: t.id, type: t.type, category: t.category || 'operasional', amount: String(t.amount), date: t.date, desc: t.description }) })),
        empty: tx.length === 0
      };
      if (W || I || !isSum) setAdd('Transaksi', () => self.openSheet('fin', AdminApp.finForm()), true);
    }

    // ---------- REPORTS ----------
    if (s.reports) {
      const pf = st.repPeriod;
      const perIds = db.periods.slice().sort((a, b) => b.number - a.number);
      const os = db.orders.filter(o => o.status !== 'batal' && (pf === 'semua' || o.periodId === pf));
      const ids = new Set(os.map(o => o.id));
      const its = db.items.filter(i => ids.has(i.orderId));
      const byP = {};
      its.forEach(i => { const x = byP[i.productId] || (byP[i.productId] = { pcs: 0, amt: 0 }); x.pcs += i.qtyPcs; x.amt += i.subtotal; });
      const fl = BB.sortProducts(db.products).map(p => ({ name: BB.short(p.name), pcs: (byP[p.id] || { pcs: 0 }).pcs, amt: (byP[p.id] || { amt: 0 }).amt }));
      const maxF = Math.max(1, ...fl.map(x => x.pcs));
      const pays = db.payments.filter(p => ids.has(p.orderId));
      const mt = Object.keys(BB.METHOD).map(k => ({ label: BB.METHOD[k], amt: pays.filter(p => p.method === k).reduce((x, p) => x + p.amount, 0) }));
      const maxM = Math.max(1, ...mt.map(x => x.amt));
      const bs = db.batches.filter(b => pf === 'semua' || b.periodId === pf);
      const actual = bs.reduce((x, b) => x + b.actualQty, 0), waste = bs.reduce((x, b) => x + b.wasteQty, 0), goodQ = bs.reduce((x, b) => x + b.goodQty, 0), cost = bs.reduce((x, b) => x + b.materialCost + b.otherCost, 0);
      const ps = ['lunas', 'dp', 'belum_bayar'].map(k => { const g = os.filter(o => o.paymentStatus === k); return { label: BB.PAY[k].label, bg: BB.PAY[k].bg, fg: BB.PAY[k].fg, count: String(g.length), amt: BB.rp(g.reduce((x, o) => x + o.totalAmount - (k === 'lunas' ? 0 : o.paidAmount), 0)), sub: k === 'lunas' ? 'nilai tagihan' : 'sisa tagihan' }; });
      const plv = BB.pl(db);
      out.rp = {
        chips: [{ label: 'Semua periode', style: chip(pf === 'semua'), on: A && pf === 'semua', pick: () => self.setState({ repPeriod: 'semua' }) }].concat(perIds.map(p => ({ label: 'PO #' + p.number, style: chip(pf === p.id), on: A && pf === p.id, pick: () => self.setState({ repPeriod: p.id }) }))),
        bill: BB.rp(os.reduce((x, o) => x + o.totalAmount, 0)), orders: String(os.length), pcs: String(its.reduce((x, i) => x + i.qtyPcs, 0)), recv: BB.rp(pays.reduce((x, p) => x + p.amount, 0)),
        flavors: fl.map(x => ({ name: x.name, pcs: x.pcs + ' pcs', w: Math.round(x.pcs / maxF * 100) + '%', amt: BB.rp(x.amt) })),
        methods: mt.map(x => ({ label: x.label, amt: BB.rp(x.amt), w: Math.round(x.amt / maxM * 100) + '%' })),
        ps, prodLine: bs.length + ' batch · ' + goodQ + ' pcs layak jual', waste: actual ? (Math.round(waste / actual * 1000) / 10 + '').replace('.', ',') + '%' : '0%', wasteSub: waste + ' dari ' + actual + ' pcs susut',
        cpp: goodQ ? BB.rp(Math.round(cost / goodQ)) : '—',
        low: BB.lowStock(db).map(x => { const lv = BB.LEVEL[BB.level(x.it)]; return { name: x.it.name, qty: BB.qty(x.it.stockQty) + ' ' + x.it.unit + ' (min. ' + BB.qty(x.it.minStock) + ')', lvl: lv.label, bg: lv.bg, fg: lv.fg }; }),
        hasLow: BB.lowStock(db).length > 0, isAdmin: admin, net: BB.rp(plv.net), netSub: 'Laba bersih semua periode · detail di Keuangan',
        goFin: () => (W ? self.tab('finance') : self.go('finance')),
        goHist: () => (W ? self.tab('history') : self.go('history')), goTx: () => { self.setState({ finTab: 'transaksi' }); if (W) self.tab('finance'); else self.go('finance'); }, goUsers: () => (W ? self.tab('users') : self.go('users')), goProd: () => (W ? self.tab('products') : self.go('products'))
      };
    }

    // ---------- USERS ----------
    if (s.users && !denied) {
      out.us = {
        rows: db.users.map(u => ({ name: u.name + (u.id === me.id ? ' (Anda)' : ''), email: u.email, role: u.role === 'admin' ? 'Admin' : 'Staf', rBg: u.role === 'admin' ? '#EEEDD3' : '#F6EAC8', rFg: u.role === 'admin' ? '#3F4A12' : '#5A4A1E', status: u.status === 'aktif' ? 'Aktif' : 'Nonaktif', sFg: u.status === 'aktif' ? '#2F6B2F' : '#A4301C', last: u.lastLoginAt ? 'Terakhir masuk ' + BB.dTime(u.lastLoginAt) : 'Belum pernah masuk', open: () => self.openSheet('user', { id: u.id, name: u.name, email: u.email, role: u.role, status: u.status, self: u.id === me.id }) }))
      };
      setAdd('Pengguna', () => self.openSheet('user', { id: '', name: '', email: '', role: 'staf', status: 'aktif' }), false);
    }

    // ---------- SYNC ----------
    if (s.sync) {
      const w = sw(st.offline);
      out.sy = {
        name: me.name, email: me.email, role: admin ? 'Admin' : 'Staf', initial: me.name.slice(0, 1),
        status: st.offline ? 'Offline' : 'Tersinkron', statusSub: st.offline ? st.pending.length + ' perubahan menunggu dikirim' : 'Terakhir sinkron ' + BB.dTime(st.lastSync),
        stBg: st.offline ? '#FCEBC4' : '#E3F0DA', stFg: st.offline ? '#8A5A00' : '#2F6B2F', isOff: st.offline, isOn: !st.offline,
        track: w.track, thumb: w.thumb, toggle: () => self.setOffline(!st.offline), offLabel: st.offline ? 'Nyalakan lagi untuk mengirim perubahan' : 'Uji NFR-03: data tetap bisa dicatat tanpa internet',
        pend: st.pending.map(op => ({ t: ({ 'order.add': 'Pesanan baru', 'pay.add': 'Pembayaran', 'order.status': 'Ubah status pesanan', 'stock.move': 'Perubahan stok', 'batch.add': 'Batch produksi', 'fin.add': 'Transaksi keuangan', 'customer.save': 'Data pelanggan', 'product.save': 'Data produk', 'ingredient.save': 'Data bahan', 'period.add': 'Periode baru', 'period.close': 'Tutup periode', 'user.save': 'Data pengguna' })[op.t] || op.t, at: BB.dTime(op.at) })),
        hasPend: st.pending.length > 0, isAdmin: admin, editMe: () => self.openSheet('user', { id: me.id, name: me.name, email: me.email, role: me.role, status: me.status, self: true }),
        reset: () => self.confirm('Reset data contoh?', 'Semua perubahan di simulasi ini dihapus dan data contoh awal dimuat ulang.', [
          { label: 'Reset', kind: 'danger', fn: () => { const fresh = BB.seed(); if (typeof (self.props || {}).setDb === 'function') self.props.setDb(fresh); self.setState({ localDb: fresh, dialog: null, offline: false, pending: [], frozen: null }); self.toast('Data contoh dimuat ulang'); } },
          { label: 'Batal', kind: 'plain', fn: () => self.setState({ dialog: null }) }]),
        logout: () => self.logout(), dbRev: 'Revisi data ' + db.rev
      };
    }

    // ---------- MORE ----------
    if (s.more) {
      out.mo = {
        name: me.name, role: admin ? 'Admin' : 'Staf', email: me.email, initial: me.name.slice(0, 1), locked: !admin, unlocked: admin,
        goCust: () => self.go('customers'), goProd: () => self.go('products'), goPer: () => self.go('periods'), goHist: () => self.go('history'),
        goFin: () => self.go('finance'), goRep: () => self.go('reports'), goUsers: () => self.go('users'), goSync: () => self.go('sync'), logout: () => self.logout(),
        syncSub: st.offline ? 'Offline · ' + st.pending.length + ' menunggu' : 'Tersinkron'
      };
    }

    if (denied) out.dn = { what: scr === 'finance' ? 'Keuangan' : 'Pengguna', coll: scr === 'finance' ? 'financial_transactions' : 'users', back: () => (W || st.stack.length <= 1 ? self.tab('home') : self.back()), backLabel: W ? 'Kembali ke Beranda' : 'Kembali' };

    // ---------- SHEETS ----------
    const sh = { open: !!st.sheet, close: () => self.closeSheet(), save: () => self.saveSheet(), err: st.ferr, hasErr: !!st.ferr, title: '', saveLabel: 'Simpan', hasSave: true, saving: st.saving };
    ['pay', 'cancel', 'move', 'product', 'ingredient', 'customer', 'fin', 'period', 'user', 'pickCust', 'pickPeriod', 'orderEdit'].forEach(k => { sh[k] = st.sheet === k; });
    if (st.sheet === 'pay') {
      const o = BB.byId(db.orders, f.orderId);
      const rem = o ? o.totalAmount - o.paidAmount : 0;
      const amt = BB.toInt(f.amount);
      sh.title = 'Catat pembayaran'; sh.saveLabel = st.saving ? 'Menyimpan…' : 'Simpan pembayaran';
      out.pay = {
        order: o ? o.orderNo + ' · ' + o.customerName : '', total: o ? BB.rp(o.totalAmount) : '', paid: o ? BB.rp(o.paidAmount) : '', rem: BB.rp(rem),
        amount: f.amount, preview: isNaN(amt) ? 'Contoh: 15000' : '= ' + BB.rp(amt), kind: isNaN(amt) || amt <= 0 ? '' : (amt > rem ? 'Melebihi sisa tagihan' : (amt === rem ? 'Tercatat sebagai pelunasan · status jadi Lunas' : 'Tercatat sebagai uang muka · sisa ' + BB.rp(rem - amt))), kindFg: !isNaN(amt) && amt > rem ? '#A4301C' : '#3F4A12',
        full: () => self.setF('amount', String(rem)), fullLabel: 'Lunasi ' + BB.rp(rem), half: () => self.setF('amount', String(Math.round(rem / 2 / 500) * 500)), halfLabel: 'Setengah ' + BB.rp(Math.round(rem / 2 / 500) * 500),
        methods: Object.keys(BB.METHOD).map(k => ({ label: BB.METHOD[k], style: seg(f.method === k), on: A && f.method === k, pick: () => self.setF('method', k) })),
        date: f.date, ref: f.ref, showRef: f.method !== 'tunai', req: 'ID simpan ' + String(f.reqId || '').slice(-6) + ' · ketuk Simpan dua kali tetap tercatat sekali'
      };
    }
    if (st.sheet === 'cancel') {
      const o = BB.byId(db.orders, f.orderId);
      sh.title = 'Batalkan pesanan'; sh.saveLabel = 'Batalkan pesanan';
      out.cx = { order: o ? o.orderNo + ' · ' + o.customerName + ' · ' + BB.rp(o.totalAmount) : '', reason: f.reason, count: String((f.reason || '').trim().length) + '/5 karakter minimum' };
    }
    if (st.sheet === 'move') {
      const it = BB.byId(f.itemType === 'product' ? db.products : db.ingredients, f.itemId) || { name: '', unit: '', stockQty: 0, unitCost: 0 };
      const isIn = f.mode === 'masuk', isOut = f.mode === 'keluar', isAdj = f.mode === 'penyesuaian';
      const actual = BB.toNum(f.actual), q = BB.toNum(f.qty), cost = BB.toInt(f.cost);
      const refs = isIn ? (f.itemType === 'ingredient' ? ['pembelian', 'lainnya'] : ['produksi', 'lainnya']) : isOut ? ['rusak', 'lainnya'] : ['opname', 'rusak', 'lainnya'];
      const w = sw(!!f.fin);
      sh.title = (isIn ? 'Stok masuk' : isOut ? 'Stok keluar' : 'Penyesuaian stok');
      sh.saveLabel = 'Simpan';
      out.mv = {
        item: it.name, cur: BB.qty(it.stockQty) + ' ' + it.unit, unit: it.unit, isIn, isOut, isAdj, qty: f.qty, actual: f.actual, reason: f.reason, cost: f.cost,
        modes: [['masuk', 'Masuk'], ['keluar', 'Keluar'], ['penyesuaian', 'Sesuaikan']].map(x => ({ label: x[1], style: seg(f.mode === x[0]), on: A && f.mode === x[0], pick: () => self.setState(s0 => ({ f: AdminApp.moveForm(s0.f.itemType, s0.f.itemId, x[0]), ferr: '' })) })),
        refs: refs.map(r => ({ label: BB.REF[r], style: chip(f.refType === r), on: A && f.refType === r, pick: () => self.setF('refType', r) })),
        diff: isNaN(actual) ? 'Selisih dihitung otomatis' : 'Selisih ' + BB.signed(actual - it.stockQty) + ' ' + it.unit + ' (tercatat ' + BB.qty(it.stockQty) + ')',
        after: isIn && !isNaN(q) ? 'Stok jadi ' + BB.qty(it.stockQty + q) + ' ' + it.unit : isOut && !isNaN(q) ? 'Stok jadi ' + BB.qty(it.stockQty - q) + ' ' + it.unit : '',
        showCost: isIn && f.itemType === 'ingredient' && f.refType === 'pembelian', costNote: !isNaN(cost) && !isNaN(q) ? 'Total ' + BB.rp(Math.round(cost * q)) : 'Harga dipakai untuk menghitung biaya bahan',
        showFin: isIn && f.itemType === 'ingredient' && f.refType === 'pembelian' && admin, track: w.track, thumb: w.thumb, toggleFin: () => self.setF('fin', !f.fin),
        reasonLabel: isAdj ? 'Alasan penyesuaian (wajib)' : 'Keterangan', reasonPh: isAdj ? 'Contoh: selisih timbang saat opname' : isOut ? 'Contoh: 5 pcs gosong' : 'Contoh: belanja di pasar'
      };
    }
    if (st.sheet === 'product') {
      const ro = !admin;
      const w = sw(!!f.active);
      sh.title = f.id ? (ro ? 'Detail produk' : 'Ubah produk') : 'Produk baru'; sh.hasSave = !ro;
      out.pf = { ro, rw: !ro, name: f.name, pricePcs: f.pricePcs, pricePorsi: f.pricePorsi, isi: f.isi, min: f.min, track: w.track, thumb: w.thumb, toggle: () => (ro ? null : self.setF('active', !f.active)), activeText: f.active ? 'Aktif, muncul di form pesanan' : 'Nonaktif, tidak muncul di form pesanan', isEdit: !!f.id, roNote: 'Hanya admin yang bisa mengubah harga dan data produk.' };
    }
    if (st.sheet === 'ingredient') {
      const w = sw(!!f.active);
      sh.title = f.id ? 'Ubah bahan baku' : 'Bahan baku baru';
      out.ig = { name: f.name, min: f.min, cost: f.cost, initial: f.initial, isNew: !f.id, units: BB.UNITS.map(u => ({ label: u, style: chip(f.unit === u), on: A && f.unit === u, pick: () => self.setF('unit', u) })), unit: f.unit, track: w.track, thumb: w.thumb, toggle: () => self.setF('active', !f.active), activeText: f.active ? 'Aktif' : 'Nonaktif' };
    }
    if (st.sheet === 'customer') {
      sh.title = f.id ? 'Ubah pelanggan' : 'Pelanggan baru';
      out.cf = { name: f.name, phone: f.phone, address: f.address, notes: f.notes };
    }
    if (st.sheet === 'fin') {
      const amt = BB.toInt(f.amount);
      const notes = { modal: 'Modal menambah kas, tetapi bukan laba penjualan.', pengeluaran: f.category === 'pembelian_bahan' ? 'Pembelian bahan masuk persediaan. Catat juga lewat Stok masuk agar saldo bahan bertambah.' : 'Biaya ini mengurangi laba bersih.', pemasukan_lain: 'Pemasukan di luar penjualan cireng, menambah laba.', penarikan_pribadi: 'Uang yang diambil pemilik. Mengurangi kas, bukan biaya operasional.' };
      sh.title = f.editId ? 'Ubah transaksi keuangan' : 'Transaksi keuangan';
      out.ff = {
        types: Object.keys(BB.FIN).map(k => ({ label: BB.FIN[k], style: chip(f.type === k), on: A && f.type === k, pick: () => self.setF('type', k) })),
        isOut: f.type === 'pengeluaran', cats: Object.keys(BB.FINCAT).map(k => ({ label: BB.FINCAT[k], style: chip(f.category === k), on: A && f.category === k, pick: () => self.setF('category', k) })),
        amount: f.amount, preview: isNaN(amt) ? 'Contoh: 22000' : '= ' + BB.rp(amt), date: f.date, desc: f.desc, note: notes[f.type] || ''
      };
    }
    if (st.sheet === 'period') {
      sh.title = 'Buka periode PO';
      const n = db.periods.reduce((m, x) => Math.max(m, x.number), 0) + 1;
      out.pf2 = { number: 'PO #' + n, open: f.open, close: f.close, pickup: f.pickup, name: f.open && f.close ? 'PO #' + n + ' · ' + BB.range(f.open, f.close) : 'PO #' + n };
    }
    if (st.sheet === 'user') {
      sh.title = f.self ? 'Ubah profil admin' : (f.id ? 'Ubah pengguna' : 'Pengguna baru');
      const w = sw(f.status === 'aktif');
      out.uf = { self: !!f.self, notSelf: !f.self, on: f.status === 'aktif', name: f.name, email: f.email, isNew: !f.id, roles: [['admin', 'Admin'], ['staf', 'Staf']].map(x => ({ label: x[1], style: seg(f.role === x[0]), on: A && f.role === x[0], pick: () => self.setF('role', x[0]) })), track: w.track, thumb: w.thumb, toggle: () => self.setF('status', f.status === 'aktif' ? 'nonaktif' : 'aktif'), stText: f.status === 'aktif' ? 'Aktif, bisa masuk' : 'Nonaktif, ditolak saat masuk' };
    }
    if (st.sheet === 'orderEdit') {
      const o = BB.byId(db.orders, f.orderId);
      sh.title = 'Ubah pesanan ' + (o ? o.orderNo : '');
      const olds = o ? db.items.filter(i => i.orderId === o.id) : [];
      let tot = 0;
      const rows = BB.sortProducts(db.products).map(p => {
        const l = f.lines[p.id] || { unit: 'porsi', qty: 0 };
        const old = olds.find(x => x.productId === p.id && x.unit === l.unit);
        const price = old ? old.unitPrice : (l.unit === 'porsi' ? p.pricePerPortion : p.pricePerPcs);
        tot += price * l.qty;
        const setL = patch => self.setState(s0 => { const lines = Object.assign({}, s0.f.lines); lines[p.id] = Object.assign({}, lines[p.id], patch); return { f: Object.assign({}, s0.f, { lines }), ferr: '' }; });
        return { name: BB.short(p.name), qty: String(l.qty), porsiStyle: seg(l.unit === 'porsi'), pcsStyle: seg(l.unit === 'pcs'), setPorsi: () => setL({ unit: 'porsi' }), setPcs: () => setL({ unit: 'pcs' }), inc: () => setL({ qty: l.qty + 1 }), dec: () => setL({ qty: Math.max(0, l.qty - 1) }), decFg: l.qty ? '#3F4A12' : '#C9BFA6', sub: l.qty ? l.qty + ' × ' + BB.rp(price) + (old ? ' (harga saat dipesan)' : '') : 'Tidak dipesan' };
      });
      out.oe = { rows, total: BB.rp(tot), paid: o ? 'Sudah dibayar ' + BB.rp(o.paidAmount) : '', ambil: seg(f.deliv !== 'antar'), antar: seg(f.deliv === 'antar'), setAmbil: () => self.setF('deliv', 'ambil'), setAntar: () => self.setF('deliv', 'antar'), pickup: f.pickup, notes: f.notes };
    } else out.oe = { rows: [] };
    if (st.sheet === 'pickCust') {
      sh.title = 'Pilih pelanggan'; sh.hasSave = false;
      const q = String(f.q || '').trim().toLowerCase();
      out.pc = {
        q: f.q, rows: db.customers.filter(c => c.isActive && (!q || c.name.toLowerCase().indexOf(q) >= 0)).sort((a, b) => a.name.localeCompare(b.name)).map(c => ({ name: c.name, phone: BB.showPhone(c.phone) || 'Tanpa nomor WA', pick: () => self.setState(s0 => ({ sheet: null, on: Object.assign({}, s0.on, { customerId: c.id, newCust: false, errCust: '' }) })) })),
        addNew: () => self.setState(s0 => ({ sheet: null, on: Object.assign({}, s0.on, { customerId: '', newCust: true, ncName: s0.f.q || '', errCust: '' }) }))
      };
    }
    if (st.sheet === 'pickPeriod') {
      sh.title = 'Pilih periode'; sh.hasSave = false;
      const target = f.target || 'ordPeriod';
      const cur = st[target] || (per ? per.id : (latest ? latest.id : ''));
      out.pp = { rows: db.periods.slice().sort((a, b) => b.number - a.number).map(p => ({ name: p.name, sub: (p.status === 'dibuka' ? 'Dibuka' : 'Ditutup') + ' · ' + db.orders.filter(o => o.periodId === p.id).length + ' pesanan', on: p.id === cur, pick: () => self.setState({ [target]: p.id, sheet: null }) })) };
    }
    if (!out.pay) out.pay = { methods: [] };
    if (!out.cx) out.cx = {};
    if (!out.mv) out.mv = { modes: [], refs: [] };
    if (!out.pf) out.pf = {};
    if (!out.ig) out.ig = { units: [] };
    if (!out.cf) out.cf = {};
    if (!out.ff) out.ff = { types: [], cats: [] };
    if (!out.pf2) out.pf2 = {};
    if (!out.uf) out.uf = { roles: [] };
    if (!out.pc) out.pc = { rows: [] };
    if (!out.pp) out.pp = { rows: [] };
    sh.android = sh.open && A; sh.ios = sh.open && I; sh.footer = sh.open && A && sh.hasSave; sh.web = sh.open && W; sh.webSave = sh.open && W && sh.hasSave;
    sh.iosSave = sh.open && I && sh.hasSave;
    out.sh = sh;

    // ---------- DIALOG / TOAST ----------
    const d = st.dialog;
    out.dlg = { open: !!d, a: !!d && A, i: !!d && I, w: !!d && W, title: d ? d.title : '', text: d ? d.text : '', actions: d ? d.actions.map(x => ({ label: x.label, fn: x.fn, fg: x.kind === 'danger' ? '#A4301C' : '#56631A', fw: x.kind === 'primary' || x.kind === 'danger' ? '800' : '600' })) : [], scrim: () => self.setState({ dialog: null }) };
    const t = st.toast;
    out.tst = { a: !!t && A, i: !!t && I, w: !!t && W, text: t ? t.text : '', err: !!t && t.kind === 'err', ok: !!t && t.kind !== 'err', bottom: tabRoot ? '96px' : '20px' };

    if (W) {
      const vw0 = st.vw || (typeof window !== 'undefined' ? window.innerWidth : 1440);
      out.lw = { pad: vw0 < 800 ? '36px 20px' : '56px 64px', bullets: vw0 >= 800, title: vw0 < 800 ? '48px' : '64px' };
    } else out.lw = {};
    // ---------- WEB SHELL ----------
    if (W) {
      const navW = k => { const on = (st.stack[0] || {}).s === k && !(denied && (k !== scr)); return { go: () => { self.setState({ navOpen: false }); self.tab(k); }, style: on ? 'background:#F6E7B9;color:#3F4A12' : 'background:transparent;color:#E8DCC0', fw: on ? '800' : '600' }; };
      const sd = {};
      ROOTS_W.forEach(k => { sd[k] = navW(k); });
      const lowN = BB.lowStock(db).length;
      const newN = db.orders.filter(o => o.status === 'baru').length;
      Object.assign(sd, { locked: !admin, name: me.name, role: admin ? 'Admin' : 'Staf', initial: me.name.slice(0, 1), lowN: String(lowN), hasLow: lowN > 0, newN: String(newN), hasNew: newN > 0, period: per ? per.name : 'Belum ada periode dibuka', periodSt: per ? 'Dibuka' : 'Tutup', logout: () => self.logout(), goPeriods: () => self.tab('periods') });
      const vw = st.vw || (typeof window !== 'undefined' ? window.innerWidth : 1440);
      const narrow = vw < 800;
      Object.assign(sd, { narrow, showNav: !narrow || !!st.navOpen, toggle: () => self.setState(s0 => ({ navOpen: !s0.navOpen })), menuLabel: st.navOpen ? 'Tutup' : 'Menu', expanded: st.navOpen ? 'true' : 'false', padX: narrow ? '16px' : '32px', asidePad: narrow ? '12px 16px' : '20px 14px', alignC: narrow ? 'flex-start' : 'stretch' });
      sd.goPeriods = () => { self.setState({ navOpen: false }); self.tab('periods'); };
      out.sd = sd;
      if (st.stack.length > 1) { pg.hasCrumbs = true; pg.crumbs = st.stack.map((e, i) => ({ label: titleOf(e), go: () => self.setState(s0 => ({ stack: s0.stack.slice(0, i + 1), sheet: null, dialog: null })), notLast: i < st.stack.length - 1, last: i === st.stack.length - 1 })); }
      if (denied) { pg.hasAction = false; pg.hasSub = false; }
      pg.title = denied ? 'Akses ditolak' : (scr === 'order' && out.od.ok ? out.od.no : top.title);
      pg.sync = st.offline ? 'Offline · ' + st.pending.length + ' menunggu' : 'Tersinkron'; pg.syncDot = st.offline ? '#C98A00' : '#56631A';
    } else out.sd = {};
    out.pg = pg;

    // ---------- CHROME ----------
    const showNav = !W && st.authed && tabRoot && !denied;
    const navItem = (k) => { const on = scr === k; return { go: () => self.tab(k), fg: on ? (A ? '#2B2116' : '#56631A') : (A ? '#4F4636' : '#6E6250'), pill: on ? '#E4E7C2' : 'transparent', fw: on ? '800' : '600' }; };
    out.nav = { home: navItem('home'), orders: navItem('orders'), production: navItem('production'), stock: navItem('stock'), more: navItem('more') };
    fab.bottom = showNav ? '96px' : '40px';
    const brandTop = scr === 'login' || scr === 'home';
    const barBottom = s.orderNew && !!per;
    out.v = {
      and: A, ios: I, web: W, app: W && st.authed, wire, img: !wire, authed: st.authed,
      showTop: !W && st.authed && scr !== 'home', topA: A && st.authed && scr !== 'home', topI: I && st.authed && scr !== 'home',
      navA: A && showNav, navI: I && showNav, offline: st.offline && st.authed, offText: 'Offline · ' + st.pending.length + ' perubahan menunggu sinkron', admin,
      safeTop: A ? '24px' : '47px', safeBg: brandTop ? '#3F4A12' : (A ? '#FBF7EC' : '#F4F0E5'),
      safeBottom: !showNav, safeB: A ? '16px' : '28px', safeBBg: barBottom ? '#FFFDF7' : (scr === 'login' ? '#FBF7EC' : ui.bg)
    };
    return out;
  }
}
