/*
 * data.js — aturan bisnis dan DATA CONTOH BatchBite (Cireng 94 Naga).
 *
 * BB.seed() membuat data contoh (bukan data usaha asli).
 * BB.check(db, op) memvalidasi perubahan; BB.apply(db, op) menerapkannya.
 * Di aplikasi asli, operasi yang sama dikirim ke Cloud Firestore.
 */
const BB_DEFAULT_PLATFORM = 'web';
const BB = (() => {
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const pad = n => String(n).padStart(2, '0');
  const num = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rp = n => (n < 0 ? '−' : '') + 'Rp' + num(n);
  const r3 = n => Math.round(n * 1000) / 1000;
  const qty = n => { const r = r3(n); return (r < 0 ? '−' : '') + String(Math.abs(r)).replace('.', ','); };
  const signed = n => (r3(n) > 0 ? '+' : '') + qty(n);
  const parseD = s => {
    if (!s) return null;
    const parts = String(s).split('T');
    const d = parts[0].split('-').map(Number);
    let hh = 0, mi = 0;
    if (parts[1]) { const t = parts[1].split(':').map(Number); hh = t[0] || 0; mi = t[1] || 0; }
    return new Date(d[0], d[1] - 1, d[2], hh, mi);
  };
  const dShort = s => { const d = parseD(s); return d ? d.getDate() + ' ' + MONTHS[d.getMonth()] : '—'; };
  const dDay = s => { const d = parseD(s); return d ? DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] : '—'; };
  const dLong = s => { const d = parseD(s); return d ? d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() : '—'; };
  const dTime = s => { const d = parseD(s); return d ? d.getDate() + ' ' + MONTHS[d.getMonth()] + ' · ' + pad(d.getHours()) + '.' + pad(d.getMinutes()) : '—'; };
  const range = (a, b) => {
    const x = parseD(a), y = parseD(b);
    if (!x || !y) return '';
    return x.getMonth() === y.getMonth() ? x.getDate() + '–' + y.getDate() + ' ' + MONTHS[y.getMonth()] : dShort(a) + '–' + dShort(b);
  };
  const nowIso = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const todayIso = () => nowIso().slice(0, 10);
  let seqN = 0;
  const uid = p => p + Date.now().toString(36) + (seqN++).toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = o => JSON.parse(JSON.stringify(o));
  const byId = (a, id) => a.find(x => x.id === id);
  const short = name => String(name || '').replace(/^Cireng\s+/i, '');
  const digits = s => String(s || '').replace(/\D/g, '');
  const toInt = s => { const d = digits(s); return d ? parseInt(d, 10) : NaN; };
  const toNum = s => { const t = String(s == null ? '' : s).trim().replace(',', '.'); if (t === '' || !/^-?\d*\.?\d*$/.test(t)) return NaN; return parseFloat(t); };
  const normPhone = s => { let d = digits(s); if (!d) return ''; if (d[0] === '0') d = '62' + d.slice(1); else if (d[0] === '8') d = '62' + d; return d; };
  const showPhone = s => {
    if (!s) return '';
    const local = '0' + String(s).replace(/^62/, '');
    return local.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
  };
  const emailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
  const DEMO_PASS = 'demo123';
  const ACTIVE = ['baru', 'diproses', 'siap'];
  const FLOW = ['baru', 'diproses', 'siap', 'selesai'];
  const STATUS = {
    baru: { label: 'Baru', bg: '#F6EAC8', fg: '#5A4A1E' },
    diproses: { label: 'Diproses', bg: '#EEEDD3', fg: '#3F4A12' },
    siap: { label: 'Siap diambil', bg: '#DCEFEA', fg: '#1F5E52' },
    selesai: { label: 'Selesai', bg: '#E3F0DA', fg: '#2F6B2F' },
    batal: { label: 'Batal', bg: '#F9E0D9', fg: '#A4301C' }
  };
  const PAY = {
    belum_bayar: { label: 'Belum bayar', bg: '#F9E0D9', fg: '#A4301C' },
    dp: { label: 'Uang muka', bg: '#FCEBC4', fg: '#8A5A00' },
    lunas: { label: 'Lunas', bg: '#E3F0DA', fg: '#2F6B2F' }
  };
  const LEVEL = {
    aman: { label: 'Aman', bg: '#E3F0DA', fg: '#2F6B2F', bar: '#56631A' },
    menipis: { label: 'Menipis', bg: '#FCEBC4', fg: '#8A5A00', bar: '#C98A00' },
    habis: { label: 'Habis', bg: '#F9E0D9', fg: '#A4301C', bar: '#A4301C' }
  };
  const METHOD = { tunai: 'Tunai', transfer: 'Transfer', qris: 'QRIS', ewallet: 'DANA' };
  const FIN = { modal: 'Modal', pengeluaran: 'Pengeluaran', pemasukan_lain: 'Pemasukan lain', penarikan_pribadi: 'Penarikan pribadi' };
  const FINCAT = { pembelian_bahan: 'Pembelian bahan', operasional: 'Operasional', transportasi: 'Transportasi', lainnya: 'Lainnya' };
  const REF = { saldo_awal: 'Saldo awal', produksi: 'Produksi', pesanan: 'Pesanan selesai', pembelian: 'Pembelian', rusak: 'Rusak', opname: 'Opname', lainnya: 'Lainnya' };
  const UNITS = ['kg', 'gram', 'liter', 'ml', 'pcs', 'pak', 'ikat'];

  const payStatus = (paid, total) => (paid <= 0 ? 'belum_bayar' : (paid >= total ? 'lunas' : 'dp'));
  const level = it => (it.stockQty <= 0 ? 'habis' : (it.stockQty <= it.minStock ? 'menipis' : 'aman'));
  const openPeriod = db => db.periods.find(p => p.status === 'dibuka') || null;
  const latestPeriod = db => db.periods.slice().sort((a, b) => b.number - a.number)[0] || null;
  const sortProducts = arr => arr.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  const pendingClaims = (db, orderId) => (db.claims || []).filter(c => c.orderId === orderId && c.status === 'menunggu').reduce((s, c) => s + c.amount, 0);
  const CLAIM = {
    menunggu: { label: 'Menunggu verifikasi', bg: '#FCEBC4', fg: '#8A5A00' },
    diterima: { label: 'Diterima', bg: '#E3F0DA', fg: '#2F6B2F' },
    ditolak: { label: 'Ditolak', bg: '#F9E0D9', fg: '#A4301C' }
  };
  function check(db, op) {
    const p = op.p || {};
    switch (op.t) {
      case 'order.add': {
        const per = byId(db.periods, p.periodId);
        if (!per || per.status !== 'dibuka') return 'Belum ada periode PO yang dibuka.';
        if (!p.customerId && !(p.newCustomer && String(p.newCustomer.name || '').trim().length >= 2)) return 'Pilih atau tambahkan pelanggan.';
        if (p.newCustomer && p.newCustomer.phone) { const d = normPhone(p.newCustomer.phone); if (d.length < 10 || d.length > 15) return 'Nomor WA harus 10–15 digit.'; }
        if (!(p.items || []).some(i => i.qty > 0)) return 'Isi jumlah minimal satu rasa.';
        if ((p.items || []).some(i => i.qty > 0 && !byId(db.products, i.productId))) return 'Produk tidak ditemukan.';
        return null;
      }
      case 'order.status': {
        const o = byId(db.orders, p.orderId);
        if (!o) return 'Pesanan tidak ditemukan.';
        if (o.status === 'selesai' || o.status === 'batal') return 'Pesanan sudah ' + STATUS[o.status].label.toLowerCase() + '.';
        if (p.status === 'batal') {
          if (o.paidAmount > 0) return 'Pesanan sudah menerima pembayaran, jadi belum bisa dibatalkan.';
          if (String(p.reason || '').trim().length < 5) return 'Alasan pembatalan minimal 5 karakter.';
          return null;
        }
        if (FLOW.indexOf(p.status) <= FLOW.indexOf(o.status)) return 'Status tidak bisa mundur.';
        if (p.status === 'selesai') {
          const need = {};
          db.items.filter(i => i.orderId === o.id).forEach(i => { need[i.productId] = (need[i.productId] || 0) + i.qtyPcs; });
          for (const pid in need) {
            const pr = byId(db.products, pid);
            if (!pr || pr.stockQty < need[pid]) return 'Stok ' + (pr ? pr.name : 'produk') + ' tidak cukup (' + (pr ? pr.stockQty : 0) + ' dari ' + need[pid] + ' pcs). Catat batch produksi dulu.';
          }
        }
        return null;
      }
      case 'pay.add': {
        if (byId(db.payments, p.id)) return null;
        const o = byId(db.orders, p.orderId);
        if (!o) return 'Pesanan tidak ditemukan.';
        if (o.status === 'batal') return 'Pesanan sudah batal.';
        const rem = o.totalAmount - o.paidAmount;
        if (rem <= 0) return 'Pesanan sudah lunas.';
        if (!Number.isInteger(p.amount) || p.amount <= 0) return 'Nominal harus lebih dari 0.';
        if (p.amount > rem) return 'Melebihi sisa tagihan ' + rp(rem) + '.';
        if (!METHOD[p.method]) return 'Pilih metode pembayaran.';
        if (!p.paidAt) return 'Tanggal terima wajib diisi.';
        if (String(p.paidAt).slice(0, 10) > todayIso() && !op.sample) return 'Tanggal terima tidak boleh di masa depan.';
        return null;
      }
      case 'cust.register': {
        if (String(p.name || '').trim().length < 2) return 'Nama minimal 2 huruf.';
        const d = normPhone(p.phone); if (d.length < 10 || d.length > 15) return 'Nomor WA harus 10–15 digit.';
        if (!emailOk(p.email)) return 'Format email belum benar.';
        if (String(p.password || '').length < 6) return 'Kata sandi minimal 6 karakter.';
        const em = String(p.email).trim().toLowerCase();
        if (db.customers.some(x => (x.email || '').toLowerCase() === em)) return 'Email ini sudah terdaftar. Silakan masuk.';
        if (db.customers.some(x => x.phone === d && x.hasAccount)) return 'Nomor WA ini sudah punya akun. Silakan masuk.';
        return null;
      }
      case 'order.edit': {
        const o = byId(db.orders, p.orderId);
        if (!o) return 'Pesanan tidak ditemukan.';
        if (o.status === 'selesai' || o.status === 'batal') return 'Pesanan yang sudah ' + STATUS[o.status].label.toLowerCase() + ' tidak bisa diubah.';
        if (!(p.items || []).some(i => i.qty > 0)) return 'Isi jumlah minimal satu rasa.';
        if ((p.items || []).some(i => i.qty < 0 || !Number.isInteger(i.qty))) return 'Jumlah harus bilangan bulat.';
        const tot = (p.items || []).filter(i => i.qty > 0).reduce((s, i) => { const pr = byId(db.products, i.productId); const old = db.items.find(x => x.orderId === o.id && x.productId === i.productId && x.unit === i.unit); const price = old ? old.unitPrice : (i.unit === 'porsi' ? pr.pricePerPortion : pr.pricePerPcs); return s + price * i.qty; }, 0);
        if (tot < o.paidAmount) return 'Total baru ' + rp(tot) + ' lebih kecil dari uang yang sudah dibayar ' + rp(o.paidAmount) + '.';
        if (String(p.notes || '').length > 200) return 'Catatan maksimal 200 karakter.';
        return null;
      }
      case 'order.notes': {
        const o = byId(db.orders, p.orderId);
        if (!o) return 'Pesanan tidak ditemukan.';
        if (o.status === 'selesai' || o.status === 'batal') return 'Catatan pesanan yang sudah ' + STATUS[o.status].label.toLowerCase() + ' tidak bisa diubah.';
        if (String(p.notes || '').length > 200) return 'Catatan maksimal 200 karakter.';
        return null;
      }
      case 'fin.edit': {
        const t = byId(db.fin, p.id);
        if (!t) return 'Transaksi tidak ditemukan.';
        if (!FIN[p.type]) return 'Pilih jenis transaksi.';
        if (p.type === 'pengeluaran' && !FINCAT[p.category]) return 'Pilih kategori pengeluaran.';
        if (!Number.isInteger(p.amount) || p.amount <= 0) return 'Nominal harus lebih dari 0.';
        if (!p.date) return 'Tanggal wajib diisi.';
        const desc = String(p.description || '').trim();
        if (desc.length < 3 || desc.length > 100) return 'Keterangan 3–100 karakter.';
        return null;
      }
      case 'claim.add': {
        if (byId(db.claims || [], p.id)) return null;
        const o = byId(db.orders, p.orderId);
        if (!o) return 'Pesanan tidak ditemukan.';
        if (o.status === 'batal') return 'Pesanan sudah batal.';
        const rem = o.totalAmount - o.paidAmount - pendingClaims(db, o.id);
        if (rem <= 0) return 'Tidak ada sisa tagihan yang perlu dikonfirmasi.';
        if (!Number.isInteger(p.amount) || p.amount <= 0) return 'Nominal harus lebih dari 0.';
        if (p.amount > rem) return 'Melebihi sisa tagihan ' + rp(rem) + '.';
        if (['transfer', 'qris', 'ewallet'].indexOf(p.method) < 0) return 'Pilih metode pembayaran.';
        if (!String(p.proofName || '').trim()) return 'Lampirkan bukti pembayaran.';
        return null;
      }
      case 'claim.review': {
        const cl = byId(db.claims || [], p.claimId);
        if (!cl) return 'Konfirmasi tidak ditemukan.';
        if (cl.status !== 'menunggu') return 'Konfirmasi ini sudah diperiksa.';
        if (p.accept) { const o = byId(db.orders, cl.orderId); if (!o || o.status === 'batal') return 'Pesanan sudah batal.'; if (cl.amount > o.totalAmount - o.paidAmount) return 'Nominal melebihi sisa tagihan.'; return null; }
        if (String(p.reason || '').trim().length < 5) return 'Alasan penolakan minimal 5 karakter.';
        return null;
      }
      case 'period.add': {
        if (db.periods.some(x => x.status === 'dibuka')) return 'Tutup periode yang masih dibuka dulu.';
        if (!p.openDate || !p.closeDate) return 'Tanggal buka dan tutup wajib diisi.';
        if (p.closeDate < p.openDate) return 'Tanggal tutup harus sama atau setelah tanggal buka.';
        if (p.pickupDate && p.pickupDate < p.closeDate) return 'Tanggal ambil harus sama atau setelah tanggal tutup.';
        return null;
      }
      case 'period.close': {
        const per = byId(db.periods, p.periodId);
        if (!per || per.status !== 'dibuka') return 'Periode ini tidak sedang dibuka.';
        return null;
      }
      case 'batch.add': {
        const pr = byId(db.products, p.productId);
        if (!pr) return 'Pilih rasa yang diproduksi.';
        if (!byId(db.periods, p.periodId)) return 'Periode tidak ditemukan.';
        if (!Number.isInteger(p.plannedQty) || p.plannedQty < 1) return 'Rencana minimal 1 pcs.';
        if (!Number.isInteger(p.actualQty) || p.actualQty < 0) return 'Isi hasil aktual (pcs).';
        if (!Number.isInteger(p.goodQty) || p.goodQty < 0) return 'Isi jumlah layak jual (pcs).';
        if (p.goodQty > p.actualQty) return 'Layak jual tidak boleh melebihi hasil aktual.';
        for (const m of p.materials || []) {
          if (!(m.qty > 0)) continue;
          const ing = byId(db.ingredients, m.ingredientId);
          if (!ing) return 'Bahan tidak ditemukan.';
          if (m.qty > ing.stockQty + 1e-9) return 'Stok ' + ing.name + ' tidak cukup (tersisa ' + qty(ing.stockQty) + ' ' + ing.unit + ').';
        }
        if (!(p.otherCost >= 0)) return 'Biaya lain tidak boleh negatif.';
        return null;
      }
      case 'stock.move': {
        const coll = p.itemType === 'product' ? db.products : db.ingredients;
        const it = byId(coll, p.itemId);
        if (!it) return 'Barang tidak ditemukan.';
        if (p.type === 'masuk') {
          if (!(p.qty > 0)) return 'Jumlah harus lebih dari 0.';
          if (p.itemType === 'product' && !Number.isInteger(p.qty)) return 'Jumlah produk harus bilangan bulat.';
          if (p.unitCost != null && p.unitCost < 0) return 'Harga tidak boleh negatif.';
        } else if (p.type === 'keluar') {
          if (!(p.qty > 0)) return 'Jumlah harus lebih dari 0.';
          if (p.qty > it.stockQty + 1e-9) return 'Melebihi stok tersisa (' + qty(it.stockQty) + ' ' + it.unit + ').';
          if (String(p.reason || '').trim().length < 3) return 'Keterangan wajib diisi.';
        } else if (p.type === 'penyesuaian') {
          if (!(p.actual >= 0)) return 'Stok fisik harus diisi dan tidak boleh negatif.';
          if (r3(p.actual - it.stockQty) === 0) return 'Stok fisik sama dengan catatan; tidak ada yang disesuaikan.';
          if (String(p.reason || '').trim().length < 5) return 'Alasan penyesuaian wajib, minimal 5 karakter.';
        } else return 'Jenis perubahan stok tidak dikenal.';
        return null;
      }
      case 'product.save': {
        const name = String(p.name || '').trim();
        if (name.length < 2 || name.length > 40) return 'Nama rasa 2–40 karakter.';
        if (db.products.some(x => x.id !== p.id && x.name.toLowerCase() === name.toLowerCase())) return 'Nama rasa sudah dipakai.';
        if (!Number.isInteger(p.pricePerPcs) || p.pricePerPcs <= 0) return 'Harga per pcs harus lebih dari 0.';
        if (!Number.isInteger(p.pricePerPortion) || p.pricePerPortion <= 0) return 'Harga per porsi harus lebih dari 0.';
        if (!Number.isInteger(p.pcsPerPortion) || p.pcsPerPortion < 1) return 'Isi per porsi minimal 1 pcs.';
        if (!Number.isInteger(p.minStock) || p.minStock < 0) return 'Stok minimum tidak boleh negatif.';
        return null;
      }
      case 'ingredient.save': {
        const name = String(p.name || '').trim();
        if (name.length < 2 || name.length > 40) return 'Nama bahan 2–40 karakter.';
        if (db.ingredients.some(x => x.id !== p.id && x.name.toLowerCase() === name.toLowerCase())) return 'Nama bahan sudah dipakai.';
        if (UNITS.indexOf(p.unit) < 0) return 'Pilih satuan.';
        if (!(p.minStock >= 0)) return 'Stok minimum tidak boleh negatif.';
        if (!Number.isInteger(p.unitCost) || p.unitCost < 0) return 'Harga per satuan tidak boleh negatif.';
        if (p.initialStock != null && !(p.initialStock >= 0)) return 'Stok awal tidak boleh negatif.';
        return null;
      }
      case 'customer.save': {
        const name = String(p.name || '').trim();
        if (name.length < 2 || name.length > 60) return 'Nama pelanggan 2–60 karakter.';
        if (p.phone) { const d = normPhone(p.phone); if (d.length < 10 || d.length > 15) return 'Nomor WA harus 10–15 digit.'; }
        return null;
      }
      case 'fin.add': {
        if (!FIN[p.type]) return 'Pilih jenis transaksi.';
        if (p.type === 'pengeluaran' && !FINCAT[p.category]) return 'Pilih kategori pengeluaran.';
        if (!Number.isInteger(p.amount) || p.amount <= 0) return 'Nominal harus lebih dari 0.';
        if (!p.date) return 'Tanggal wajib diisi.';
        if (p.date > todayIso() && !op.sample) return 'Tanggal tidak boleh di masa depan.';
        const desc = String(p.description || '').trim();
        if (desc.length < 3 || desc.length > 100) return 'Keterangan 3–100 karakter.';
        return null;
      }
      case 'user.save': {
        const name = String(p.name || '').trim();
        if (name.length < 2 || name.length > 50) return 'Nama 2–50 karakter.';
        if (!emailOk(p.email)) return 'Format email tidak valid.';
        if (db.users.some(x => x.id !== p.id && x.email.toLowerCase() === String(p.email).trim().toLowerCase())) return 'Email sudah terdaftar.';
        if (['admin', 'staf'].indexOf(p.role) < 0) return 'Pilih peran.';
        if (['aktif', 'nonaktif'].indexOf(p.status) < 0) return 'Status tidak dikenal.';
        return null;
      }
      default:
        return 'Aksi tidak dikenal.';
    }
  }

  function moveStock(db, m) {
    const coll = m.itemType === 'product' ? db.products : db.ingredients;
    const it = byId(coll, m.itemId);
    const bal = r3(it.stockQty + m.delta);
    it.stockQty = bal;
    it.updatedAt = m.at;
    db.moves.push({
      id: m.id, itemType: m.itemType, itemId: it.id, itemName: it.name, unit: it.unit, type: m.type,
      delta: r3(m.delta), balanceAfter: bal, reason: m.reason || '', refType: m.refType, refId: m.refId || '',
      unitCost: m.unitCost || 0, createdAt: m.at, createdBy: m.by, isSample: !!m.sample
    });
  }

  function apply(db0, op) {
    if (!db0 || !op) return db0;
    if (check(db0, op)) return db0;
    const p = op.p || {};
    if (op.t === 'pay.add' && byId(db0.payments, p.id)) return db0;
    const db = clone(db0);
    const at = op.at, by = op.by, sample = !!op.sample;
    switch (op.t) {
      case 'order.add': {
        const per = byId(db.periods, p.periodId);
        let cust = p.customerId ? byId(db.customers, p.customerId) : null;
        if (!cust) {
          cust = { id: p.newCustomer.id, name: String(p.newCustomer.name).trim(), phone: normPhone(p.newCustomer.phone), address: '', notes: '', isActive: true, createdAt: at, createdBy: by, updatedAt: at, isSample: sample };
          db.customers.push(cust);
        }
        per.orderCounter += 1;
        per.updatedAt = at;
        const orderNo = 'PO' + per.number + '-' + String(per.orderCounter).padStart(3, '0');
        const items = p.items.filter(i => i.qty > 0).map((i, k) => {
          const pr = byId(db.products, i.productId);
          const pcsPerUnit = i.unit === 'porsi' ? (i.pcsPerUnit || pr.pcsPerPortion) : 1;
          const unitPrice = i.unitPrice != null ? i.unitPrice : (i.unit === 'porsi' ? pr.pricePerPortion : pr.pricePerPcs);
          return { id: p.id + '-' + (k + 1), orderId: p.id, periodId: per.id, productId: pr.id, productName: pr.name, unit: i.unit, qty: i.qty, pcsPerUnit, qtyPcs: i.qty * pcsPerUnit, unitPrice, subtotal: i.qty * unitPrice, createdAt: at, createdBy: by, isSample: sample };
        });
        db.items.push.apply(db.items, items);
        const total = items.reduce((s, i) => s + i.subtotal, 0);
        db.orders.push({
          id: p.id, orderNo, periodId: per.id, customerId: cust.id, customerName: cust.name, customerPhone: cust.phone || '',
          status: 'baru', itemsSummary: items.map(i => short(i.productName) + ' ' + i.qty + ' ' + i.unit).join(', '),
          totalQtyPcs: items.reduce((s, i) => s + i.qtyPcs, 0), totalAmount: total, paidAmount: 0, paymentStatus: 'belum_bayar',
          deliveryMethod: p.deliveryMethod === 'antar' ? 'antar' : 'ambil', pickupDate: p.pickupDate || per.pickupDate || '',
          notes: String(p.notes || '').trim(), completedAt: '', cancelReason: '', createdAt: at, createdBy: by, updatedAt: at, isSample: sample
        });
        break;
      }
      case 'order.status': {
        const o = byId(db.orders, p.orderId);
        if (p.status === 'selesai') {
          db.items.filter(i => i.orderId === o.id).forEach(i => moveStock(db, { id: o.id + ':ambil:' + i.id, itemType: 'product', itemId: i.productId, delta: -i.qtyPcs, type: 'keluar', refType: 'pesanan', refId: o.id, reason: 'Pesanan ' + o.orderNo + ' diserahkan', at, by, sample }));
          o.completedAt = at;
        }
        if (p.status === 'batal') o.cancelReason = String(p.reason).trim();
        o.status = p.status;
        o.updatedAt = at;
        break;
      }
      case 'pay.add': {
        const o = byId(db.orders, p.orderId);
        const rem = o.totalAmount - o.paidAmount;
        o.paidAmount += p.amount;
        o.paymentStatus = payStatus(o.paidAmount, o.totalAmount);
        o.updatedAt = at;
        db.payments.push({ id: p.id, orderId: o.id, orderNo: o.orderNo, customerName: o.customerName, periodId: o.periodId, amount: p.amount, type: p.amount >= rem ? 'pelunasan' : 'uang_muka', method: p.method, paidAt: p.paidAt, reference: String(p.reference || '').trim(), remainingAfter: o.totalAmount - o.paidAmount, createdAt: at, createdBy: by, isSample: sample });
        break;
      }
      case 'cust.register': {
        const d = normPhone(p.phone);
        const ex = db.customers.find(x => x.phone === d && !x.hasAccount);
        const vals = { email: String(p.email).trim().toLowerCase(), hasAccount: true, accountSince: at, updatedAt: at };
        if (ex) { Object.assign(ex, vals); if (p.address && !ex.address) ex.address = String(p.address).trim(); }
        else db.customers.push(Object.assign({ id: p.id, name: String(p.name).trim(), phone: d, address: String(p.address || '').trim(), notes: '', isActive: true, createdAt: at, createdBy: by, isSample: sample }, vals));
        break;
      }
      case 'order.edit': {
        const o = byId(db.orders, p.orderId);
        const olds = db.items.filter(x => x.orderId === o.id);
        db.items = db.items.filter(x => x.orderId !== o.id);
        const items = p.items.filter(i => i.qty > 0).map((i, k) => {
          const pr = byId(db.products, i.productId);
          const old = olds.find(x => x.productId === i.productId && x.unit === i.unit);
          const pcsPerUnit = old ? old.pcsPerUnit : (i.unit === 'porsi' ? pr.pcsPerPortion : 1);
          const unitPrice = old ? old.unitPrice : (i.unit === 'porsi' ? pr.pricePerPortion : pr.pricePerPcs);
          return { id: o.id + '-e' + Date.now().toString(36) + k, orderId: o.id, periodId: o.periodId, productId: pr.id, productName: old ? old.productName : pr.name, unit: i.unit, qty: i.qty, pcsPerUnit, qtyPcs: i.qty * pcsPerUnit, unitPrice, subtotal: i.qty * unitPrice, createdAt: old ? old.createdAt : at, createdBy: old ? old.createdBy : by, isSample: sample };
        });
        db.items.push.apply(db.items, items);
        o.totalAmount = items.reduce((s, i) => s + i.subtotal, 0);
        o.totalQtyPcs = items.reduce((s, i) => s + i.qtyPcs, 0);
        o.itemsSummary = items.map(i => short(i.productName) + ' ' + i.qty + ' ' + i.unit).join(', ');
        o.paymentStatus = payStatus(o.paidAmount, o.totalAmount);
        if (p.deliveryMethod) o.deliveryMethod = p.deliveryMethod === 'antar' ? 'antar' : 'ambil';
        if (p.pickupDate) o.pickupDate = p.pickupDate;
        o.notes = String(p.notes || '').trim();
        o.updatedAt = at; o.editedAt = at; o.editedBy = by;
        break;
      }
      case 'order.notes': {
        const o = byId(db.orders, p.orderId);
        o.notes = String(p.notes || '').trim(); o.updatedAt = at;
        break;
      }
      case 'fin.edit': {
        const t = byId(db.fin, p.id);
        Object.assign(t, { type: p.type, category: p.type === 'pengeluaran' ? p.category : '', amount: p.amount, date: p.date, description: String(p.description).trim(), updatedAt: at, updatedBy: by });
        break;
      }
      case 'claim.add': {
        const o = byId(db.orders, p.orderId);
        db.claims = db.claims || [];
        db.claims.push({ id: p.id, orderId: o.id, orderNo: o.orderNo, customerId: o.customerId, customerName: o.customerName, amount: p.amount, method: p.method, reference: String(p.reference || '').trim(), proofName: String(p.proofName).trim(), status: 'menunggu', reviewedAt: '', reviewedBy: '', rejectReason: '', paymentId: '', createdAt: at, createdBy: by, isSample: sample });
        break;
      }
      case 'claim.review': {
        const cl = byId(db.claims, p.claimId);
        cl.reviewedAt = at; cl.reviewedBy = by;
        if (p.accept) {
          const o = byId(db.orders, cl.orderId);
          const rem = o.totalAmount - o.paidAmount;
          o.paidAmount += cl.amount; o.paymentStatus = payStatus(o.paidAmount, o.totalAmount); o.updatedAt = at;
          const pid = 'pay-' + cl.id;
          db.payments.push({ id: pid, orderId: o.id, orderNo: o.orderNo, customerName: o.customerName, periodId: o.periodId, amount: cl.amount, type: cl.amount >= rem ? 'pelunasan' : 'uang_muka', method: cl.method, paidAt: cl.createdAt, reference: cl.reference, remainingAfter: o.totalAmount - o.paidAmount, claimId: cl.id, createdAt: at, createdBy: by, isSample: sample });
          cl.status = 'diterima'; cl.paymentId = pid;
        } else { cl.status = 'ditolak'; cl.rejectReason = String(p.reason).trim(); }
        break;
      }
      case 'period.add': {
        const number = p.number || (db.periods.reduce((m, x) => Math.max(m, x.number), 0) + 1);
        db.periods.push({ id: p.id, number, name: 'PO #' + number + ' · ' + range(p.openDate, p.closeDate), openDate: p.openDate, closeDate: p.closeDate, pickupDate: p.pickupDate || '', status: 'dibuka', orderCounter: 0, closedAt: '', createdAt: at, createdBy: by, updatedAt: at, isSample: sample });
        break;
      }
      case 'period.close': {
        const per = byId(db.periods, p.periodId);
        per.status = 'ditutup';
        per.closedAt = at;
        per.updatedAt = at;
        break;
      }
      case 'batch.add': {
        const pr = byId(db.products, p.productId);
        const mats = (p.materials || []).filter(m => m.qty > 0).map(m => { const ing = byId(db.ingredients, m.ingredientId); return { ingredientId: ing.id, name: ing.name, unit: ing.unit, qty: r3(m.qty), unitCost: ing.unitCost }; });
        const materialCost = Math.round(mats.reduce((s, m) => s + m.qty * m.unitCost, 0));
        const other = p.otherCost || 0;
        db.batches.push({ id: p.id, periodId: p.periodId, productId: pr.id, productName: pr.name, plannedQty: p.plannedQty, actualQty: p.actualQty, goodQty: p.goodQty, wasteQty: p.actualQty - p.goodQty, materials: mats, materialCost, otherCost: other, costPerPcs: p.goodQty > 0 ? Math.round((materialCost + other) / p.goodQty) : 0, status: 'selesai', producedAt: at, note: String(p.note || '').trim(), createdAt: at, createdBy: by, isSample: sample });
        if (p.goodQty > 0) moveStock(db, { id: p.id + ':hasil', itemType: 'product', itemId: pr.id, delta: p.goodQty, type: 'masuk', refType: 'produksi', refId: p.id, reason: 'Hasil batch produksi', at, by, sample });
        mats.forEach(m => moveStock(db, { id: p.id + ':' + m.ingredientId, itemType: 'ingredient', itemId: m.ingredientId, delta: -m.qty, type: 'keluar', refType: 'produksi', refId: p.id, reason: 'Dipakai batch ' + short(pr.name), at, by, sample }));
        break;
      }
      case 'stock.move': {
        const coll = p.itemType === 'product' ? db.products : db.ingredients;
        const it = byId(coll, p.itemId);
        let delta;
        if (p.type === 'masuk') delta = p.qty;
        else if (p.type === 'keluar') delta = -p.qty;
        else delta = r3(p.actual - it.stockQty);
        if (p.type === 'masuk' && p.itemType === 'ingredient' && p.unitCost > 0) {
          const newQty = it.stockQty + p.qty;
          it.unitCost = Math.round((Math.max(0, it.stockQty) * it.unitCost + p.qty * p.unitCost) / newQty);
        }
        const refType = p.refType || (p.type === 'penyesuaian' ? 'opname' : 'lainnya');
        moveStock(db, { id: p.id, itemType: p.itemType, itemId: p.itemId, delta, type: p.type, refType, reason: String(p.reason || '').trim(), unitCost: p.unitCost || 0, refId: p.refId || '', at, by, sample });
        if (p.finance && p.type === 'masuk' && p.unitCost > 0) {
          const per = openPeriod(db);
          db.fin.push({ id: p.id + ':fin', type: 'pengeluaran', category: 'pembelian_bahan', amount: Math.round(p.qty * p.unitCost), date: String(at).slice(0, 10), description: 'Beli ' + it.name + ' ' + qty(p.qty) + ' ' + it.unit, periodId: per ? per.id : '', refType: 'stock_movement', refId: p.id, createdAt: at, createdBy: by, isSample: sample });
        }
        break;
      }
      case 'product.save': {
        const ex = p.id ? byId(db.products, p.id) : null;
        const vals = { name: String(p.name).trim(), pricePerPcs: p.pricePerPcs, pricePerPortion: p.pricePerPortion, pcsPerPortion: p.pcsPerPortion, minStock: p.minStock, isActive: !!p.isActive, updatedAt: at };
        if (ex) Object.assign(ex, vals);
        else db.products.push(Object.assign({ id: p.id, unit: 'pcs', stockQty: 0, sortOrder: db.products.length + 1, createdAt: at, createdBy: by, isSample: sample }, vals));
        break;
      }
      case 'ingredient.save': {
        const ex = p.id ? byId(db.ingredients, p.id) : null;
        const vals = { name: String(p.name).trim(), unit: p.unit, minStock: r3(p.minStock), unitCost: p.unitCost, isActive: !!p.isActive, updatedAt: at };
        if (ex) Object.assign(ex, vals);
        else {
          db.ingredients.push(Object.assign({ id: p.id, stockQty: 0, createdAt: at, createdBy: by, isSample: sample }, vals));
          if (p.initialStock > 0) moveStock(db, { id: p.id + ':awal', itemType: 'ingredient', itemId: p.id, delta: r3(p.initialStock), type: 'masuk', refType: 'saldo_awal', reason: 'Saldo awal', unitCost: p.unitCost, at, by, sample });
        }
        break;
      }
      case 'customer.save': {
        const ex = p.id ? byId(db.customers, p.id) : null;
        const vals = { name: String(p.name).trim(), phone: normPhone(p.phone), address: String(p.address || '').trim(), notes: String(p.notes || '').trim(), updatedAt: at };
        if (ex) {
          Object.assign(ex, vals);
        } else db.customers.push(Object.assign({ id: p.id, isActive: true, createdAt: at, createdBy: by, isSample: sample }, vals));
        break;
      }
      case 'fin.add': {
        const per = openPeriod(db);
        db.fin.push({ id: p.id, type: p.type, category: p.type === 'pengeluaran' ? p.category : '', amount: p.amount, date: p.date, description: String(p.description).trim(), periodId: p.periodId || (per ? per.id : ''), refType: '', refId: '', createdAt: at, createdBy: by, isSample: sample });
        break;
      }
      case 'user.save': {
        const ex = p.id ? byId(db.users, p.id) : null;
        const vals = { name: String(p.name).trim(), email: String(p.email).trim().toLowerCase(), role: p.role, status: p.status, updatedAt: at };
        if (ex) Object.assign(ex, vals);
        else db.users.push(Object.assign({ id: p.id, createdAt: at, createdBy: by, lastLoginAt: '', isSample: sample }, vals));
        break;
      }
    }
    db.rev = (db0.rev || 0) + 1;
    return db;
  }

  function seed() {
    let db = {
      rev: 0, sample: true,
      users: [
        { id: 'u-dewi', name: 'Dewi', email: 'admin@contoh.id', role: 'admin', status: 'aktif', lastLoginAt: '2026-12-18T07:00', createdAt: '2026-12-01T08:00', createdBy: 'u-dewi', isSample: true },
        { id: 'u-bagas', name: 'Bagas', email: 'staf@contoh.id', role: 'staf', status: 'aktif', lastLoginAt: '2026-12-17T16:20', createdAt: '2026-12-01T08:05', createdBy: 'u-dewi', isSample: true },
        { id: 'u-rani', name: 'Rani', email: 'rani@contoh.id', role: 'staf', status: 'nonaktif', lastLoginAt: '2026-12-05T10:00', createdAt: '2026-12-01T08:06', createdBy: 'u-dewi', isSample: true }
      ],
      products: [
        ['p-keju', 'Cireng Keju'], ['p-ayam', 'Cireng Ayam Pedas'], ['p-sosis', 'Cireng Sosis'], ['p-bakso', 'Cireng Bakso'], ['p-ori', 'Cireng Original']
      ].map((x, k) => ({ id: x[0], name: x[1], unit: 'pcs', pricePerPcs: 2000, pricePerPortion: 10000, pcsPerPortion: 5, stockQty: 0, minStock: 5, isActive: true, sortOrder: k + 1, createdAt: '2026-12-01T08:00', createdBy: 'u-dewi', isSample: true })),
      ingredients: [
        ['i-tapioka', 'Tepung tapioka', 'kg', 5, 14000], ['i-terigu', 'Tepung terigu', 'kg', 1, 12000], ['i-keju', 'Keju mozzarella', 'kg', 1, 95000],
        ['i-ayam', 'Daging ayam', 'kg', 0.5, 38000], ['i-sosis', 'Sosis sapi', 'pak', 2, 25000], ['i-bakso', 'Bakso sapi', 'pak', 1, 30000],
        ['i-bawang', 'Bawang putih', 'kg', 0.1, 40000], ['i-daun', 'Daun bawang', 'ikat', 2, 3000], ['i-minyak', 'Minyak goreng', 'liter', 1, 18000], ['i-mika', 'Mika kemasan', 'pcs', 30, 500]
      ].map(x => ({ id: x[0], name: x[1], unit: x[2], stockQty: 0, minStock: x[3], unitCost: x[4], isActive: true, createdAt: '2026-12-01T08:00', createdBy: 'u-dewi', isSample: true })),
      customers: [
        ['c-sari', 'Bu Sari', '6281200000001', 'Jl. Melati 3', ''], ['c-kantin', 'Kantin Sekolah', '6281200000002', 'Jl. Pendidikan 10', 'Pesan rutin tiap minggu'],
        ['c-rizky', 'Mas Rizky', '6281200000003', '', ''], ['c-nanda', 'Kak Nanda', '6281200000004', '', 'Suka pedas'],
        ['c-joko', 'Pak Joko', '6281200000005', 'Ruko Blok B2', ''], ['c-lala', 'Mbak Lala', '6281200000006', '', '']
      ].map(x => ({ id: x[0], name: x[1], phone: x[2], address: x[3], notes: x[4], isActive: true, createdAt: '2026-12-01T08:00', createdBy: 'u-dewi', isSample: true })),
      periods: [], orders: [], items: [], payments: [], moves: [], batches: [], fin: [], claims: []
    };
    const A = 'u-dewi', S = 'u-bagas';
    const ops = [];
    const add = (at, by, t, p) => ops.push({ t, p, at, by, sample: true });
    add('2026-12-01T08:00', A, 'fin.add', { id: 'f-modal', type: 'modal', amount: 500000, date: '2026-12-01', description: 'Modal awal pemilik' });
    [['i-tapioka', 5], ['i-terigu', 2], ['i-keju', 0.5], ['i-ayam', 1], ['i-sosis', 3], ['i-bakso', 1], ['i-bawang', 0.5], ['i-daun', 5], ['i-minyak', 5], ['i-mika', 50]]
      .forEach(x => add('2026-12-01T08:10', A, 'stock.move', { id: 'm-awal-' + x[0], itemType: 'ingredient', itemId: x[0], type: 'masuk', qty: x[1], refType: 'saldo_awal', reason: 'Saldo awal' }));
    add('2026-12-07T09:00', A, 'stock.move', { id: 'm-beli-tapioka', itemType: 'ingredient', itemId: 'i-tapioka', type: 'masuk', qty: 5, unitCost: 14000, refType: 'pembelian', reason: 'Belanja pasar' });
    add('2026-12-07T09:01', A, 'stock.move', { id: 'm-beli-keju', itemType: 'ingredient', itemId: 'i-keju', type: 'masuk', qty: 0.5, unitCost: 95000, refType: 'pembelian', reason: 'Belanja pasar' });
    add('2026-12-07T09:02', A, 'stock.move', { id: 'm-beli-mika', itemType: 'ingredient', itemId: 'i-mika', type: 'masuk', qty: 50, unitCost: 500, refType: 'pembelian', reason: 'Belanja pasar' });
    add('2026-12-07T09:05', A, 'fin.add', { id: 'f-beli', type: 'pengeluaran', category: 'pembelian_bahan', amount: 142500, date: '2026-12-07', description: 'Belanja tapioka 5 kg, keju 0,5 kg, mika 50 pcs' });
    add('2026-12-08T07:00', A, 'period.add', { id: 'per-11', number: 11, openDate: '2026-12-08', closeDate: '2026-12-14', pickupDate: '2026-12-16' });
    const item = (productId, unit, q) => ({ productId, unit, qty: q, unitPrice: unit === 'porsi' ? 10000 : 2000 });
    add('2026-12-09T10:00', S, 'order.add', { id: 'o-11-1', periodId: 'per-11', customerId: 'c-sari', items: [item('p-ori', 'porsi', 3)] });
    add('2026-12-09T13:30', A, 'order.add', { id: 'o-11-2', periodId: 'per-11', customerId: 'c-kantin', items: [item('p-keju', 'pcs', 30), item('p-ori', 'pcs', 30)], deliveryMethod: 'antar', notes: 'Antar sebelum jam istirahat' });
    add('2026-12-10T09:15', S, 'pay.add', { id: 'pay-11-2a', orderId: 'o-11-2', amount: 50000, method: 'tunai', paidAt: '2026-12-10T09:15' });
    add('2026-12-11T16:00', S, 'order.add', { id: 'o-11-3', periodId: 'per-11', customerId: 'c-joko', items: [item('p-ayam', 'porsi', 2)] });
    add('2026-12-12T08:20', A, 'pay.add', { id: 'pay-11-1', orderId: 'o-11-1', amount: 30000, method: 'transfer', paidAt: '2026-12-12T08:20', reference: 'TRX 10231' });
    add('2026-12-12T19:45', S, 'order.add', { id: 'o-11-4', periodId: 'per-11', customerId: 'c-rizky', items: [item('p-sosis', 'porsi', 1)] });
    add('2026-12-13T11:00', S, 'pay.add', { id: 'pay-11-3', orderId: 'o-11-3', amount: 20000, method: 'qris', paidAt: '2026-12-13T11:00' });
    add('2026-12-13T12:00', S, 'order.status', { orderId: 'o-11-4', status: 'batal', reason: 'Pelanggan membatalkan lewat WA' });
    add('2026-12-14T20:00', A, 'period.close', { periodId: 'per-11' });
    const mat = (pairs) => pairs.map(x => ({ ingredientId: x[0], qty: x[1] }));
    const ORI = mat([['i-tapioka', 1.2], ['i-terigu', 0.2], ['i-bawang', 0.05], ['i-daun', 1], ['i-minyak', 0.5]]);
    add('2026-12-15T06:00', S, 'batch.add', { id: 'b-11-ori', periodId: 'per-11', productId: 'p-ori', plannedQty: 45, actualQty: 48, goodQty: 46, materials: ORI, otherCost: 5000 });
    add('2026-12-15T07:00', A, 'fin.add', { id: 'f-gas', type: 'pengeluaran', category: 'operasional', amount: 22000, date: '2026-12-15', description: 'Isi ulang gas 3 kg' });
    add('2026-12-15T08:00', S, 'batch.add', { id: 'b-11-keju', periodId: 'per-11', productId: 'p-keju', plannedQty: 30, actualQty: 32, goodQty: 30, materials: mat([['i-tapioka', 0.8], ['i-terigu', 0.15], ['i-keju', 0.25], ['i-bawang', 0.03], ['i-minyak', 0.4]]), otherCost: 4000 });
    add('2026-12-15T09:00', A, 'period.add', { id: 'per-12', number: 12, openDate: '2026-12-15', closeDate: '2026-12-21', pickupDate: '2026-12-23' });
    add('2026-12-15T10:00', S, 'batch.add', { id: 'b-11-ayam', periodId: 'per-11', productId: 'p-ayam', plannedQty: 20, actualQty: 22, goodQty: 20, materials: mat([['i-tapioka', 0.5], ['i-terigu', 0.1], ['i-ayam', 0.4], ['i-bawang', 0.02], ['i-minyak', 0.25]]), otherCost: 2000 });
    add('2026-12-15T12:00', S, 'order.add', { id: 'o-12-1', periodId: 'per-12', customerId: 'c-sari', items: [item('p-keju', 'porsi', 2), item('p-ayam', 'porsi', 1)] });
    add('2026-12-15T15:00', A, 'order.add', { id: 'o-12-2', periodId: 'per-12', customerId: 'c-kantin', items: [item('p-ori', 'pcs', 40)], deliveryMethod: 'antar' });
    add('2026-12-16T08:00', A, 'pay.add', { id: 'pay-12-1', orderId: 'o-12-1', amount: 15000, method: 'transfer', paidAt: '2026-12-16T08:00', reference: 'TRX 10377' });
    add('2026-12-16T09:30', S, 'pay.add', { id: 'pay-12-2a', orderId: 'o-12-2', amount: 30000, method: 'tunai', paidAt: '2026-12-16T09:30' });
    add('2026-12-16T10:00', A, 'pay.add', { id: 'pay-11-2b', orderId: 'o-11-2', amount: 70000, method: 'transfer', paidAt: '2026-12-16T10:00', reference: 'TRX 10388' });
    add('2026-12-16T10:05', A, 'order.status', { orderId: 'o-11-2', status: 'selesai' });
    add('2026-12-16T10:30', S, 'order.status', { orderId: 'o-11-1', status: 'selesai' });
    add('2026-12-16T11:00', S, 'order.status', { orderId: 'o-11-3', status: 'selesai' });
    add('2026-12-16T11:30', S, 'stock.move', { id: 'm-mika-11', itemType: 'ingredient', itemId: 'i-mika', type: 'keluar', qty: 20, refType: 'lainnya', reason: 'Kemasan pesanan PO #11' });
    add('2026-12-16T12:00', A, 'fin.add', { id: 'f-ongkir', type: 'pengeluaran', category: 'transportasi', amount: 15000, date: '2026-12-16', description: 'Ongkos antar ke Kantin Sekolah' });
    add('2026-12-16T14:00', S, 'order.add', { id: 'o-12-3', periodId: 'per-12', customerId: 'c-rizky', items: [item('p-sosis', 'porsi', 2)] });
    add('2026-12-17T06:00', S, 'batch.add', { id: 'b-12-ori', periodId: 'per-12', productId: 'p-ori', plannedQty: 45, actualQty: 47, goodQty: 45, materials: ORI, otherCost: 5000 });
    add('2026-12-17T08:00', S, 'order.add', { id: 'o-12-4', periodId: 'per-12', customerId: 'c-nanda', items: [item('p-ori', 'porsi', 1), item('p-ayam', 'pcs', 3)] });
    add('2026-12-17T08:05', S, 'pay.add', { id: 'pay-12-4', orderId: 'o-12-4', amount: 16000, method: 'tunai', paidAt: '2026-12-17T08:05' });
    add('2026-12-17T08:10', S, 'order.status', { orderId: 'o-12-4', status: 'selesai' });
    add('2026-12-17T09:00', A, 'pay.add', { id: 'pay-12-2b', orderId: 'o-12-2', amount: 50000, method: 'qris', paidAt: '2026-12-17T09:00' });
    add('2026-12-17T09:05', A, 'order.status', { orderId: 'o-12-2', status: 'siap' });
    add('2026-12-17T10:00', A, 'stock.move', { id: 'm-opname-keju', itemType: 'ingredient', itemId: 'i-keju', type: 'penyesuaian', actual: 0.7, refType: 'opname', reason: 'Selisih timbang saat opname' });
    add('2026-12-17T11:00', S, 'order.add', { id: 'o-12-5', periodId: 'per-12', customerId: 'c-joko', items: [item('p-ayam', 'porsi', 3)] });
    add('2026-12-17T17:00', A, 'fin.add', { id: 'f-tarik', type: 'penarikan_pribadi', amount: 50000, date: '2026-12-17', description: 'Keperluan pribadi pemilik' });
    add('2026-12-18T07:30', S, 'order.add', { id: 'o-12-6', periodId: 'per-12', customerId: 'c-lala', items: [item('p-keju', 'porsi', 4)] });
    add('2026-12-18T08:00', S, 'pay.add', { id: 'pay-12-6', orderId: 'o-12-6', amount: 20000, method: 'ewallet', paidAt: '2026-12-18T08:00', reference: 'EW 7781' });
    add('2026-12-18T09:00', A, 'order.status', { orderId: 'o-12-1', status: 'diproses' });
    add('2026-12-18T09:10', A, 'fin.add', { id: 'f-jelantah', type: 'pemasukan_lain', amount: 10000, date: '2026-12-18', description: 'Jual minyak jelantah 2 liter' });
    add('2026-12-01T09:00', 'cust:c-sari', 'cust.register', { id: 'c-sari', name: 'Bu Sari', phone: '081200000001', email: 'sari@contoh.id', password: 'demo123' });
    add('2026-12-17T11:05', 'cust:c-joko', 'cust.register', { id: 'c-joko', name: 'Pak Joko', phone: '081200000005', email: 'joko@contoh.id', password: 'demo123' });
    add('2026-12-18T10:15', 'cust:c-joko', 'claim.add', { id: 'cl-12-5', orderId: 'o-12-5', amount: 30000, method: 'transfer', reference: 'TRX 10412', proofName: 'bukti-transfer-joko.jpg' });
    ops.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    for (const op of ops) {
      const err = check(db, op);
      if (err) { db.seedErrors = (db.seedErrors || []).concat([op.t + ' ' + (op.p.id || op.p.orderId || '') + ': ' + err]); continue; }
      db = apply(db, op);
    }
    db.rev = 1;
    return db;
  }

  function needs(db, pid) {
    const active = new Set(db.orders.filter(o => o.periodId === pid && ACTIVE.indexOf(o.status) >= 0).map(o => o.id));
    const need = {};
    db.items.filter(i => active.has(i.orderId)).forEach(i => { need[i.productId] = (need[i.productId] || 0) + i.qtyPcs; });
    return sortProducts(db.products).filter(pr => pr.isActive || need[pr.id]).map(pr => { const n = need[pr.id] || 0; return { product: pr, need: n, stock: pr.stockQty, short: Math.max(0, n - pr.stockQty) }; });
  }

  function avgCost(db) {
    const acc = {}; let allCost = 0, allGood = 0;
    db.batches.forEach(b => { const a = acc[b.productId] || (acc[b.productId] = { cost: 0, good: 0 }); a.cost += b.materialCost; a.good += b.goodQty; allCost += b.materialCost; allGood += b.goodQty; });
    const out = { _all: allGood > 0 ? allCost / allGood : 0 };
    Object.keys(acc).forEach(k => { out[k] = acc[k].good > 0 ? acc[k].cost / acc[k].good : out._all; });
    return out;
  }

  function pl(db) {
    const done = db.orders.filter(o => o.status === 'selesai');
    const avg = avgCost(db);
    let hpp = 0, sold = 0;
    done.forEach(o => db.items.filter(i => i.orderId === o.id).forEach(i => { hpp += i.qtyPcs * (avg[i.productId] != null ? avg[i.productId] : avg._all); sold += i.qtyPcs; }));
    const sales = done.reduce((s, o) => s + o.totalAmount, 0);
    hpp = Math.round(hpp);
    const opex = db.fin.filter(f => f.type === 'pengeluaran' && f.category !== 'pembelian_bahan').reduce((s, f) => s + f.amount, 0);
    const otherIn = db.fin.filter(f => f.type === 'pemasukan_lain').reduce((s, f) => s + f.amount, 0);
    return { sales, hpp, gross: sales - hpp, opex, otherIn, net: sales - hpp - opex + otherIn, sold, orders: done.length };
  }

  function cash(db) {
    const sum = f => db.fin.filter(f).reduce((s, x) => s + x.amount, 0);
    const modal = sum(f => f.type === 'modal');
    const otherIn = sum(f => f.type === 'pemasukan_lain');
    const buy = sum(f => f.type === 'pengeluaran' && f.category === 'pembelian_bahan');
    const opex = sum(f => f.type === 'pengeluaran' && f.category !== 'pembelian_bahan');
    const withdraw = sum(f => f.type === 'penarikan_pribadi');
    const received = db.payments.reduce((s, p) => s + p.amount, 0);
    return { modal, received, otherIn, buy, opex, withdraw, balance: modal + received + otherIn - buy - opex - withdraw };
  }

  function receivable(db, pid) {
    return db.orders.filter(o => o.status !== 'batal' && (!pid || o.periodId === pid)).reduce((s, o) => s + (o.totalAmount - o.paidAmount), 0);
  }

  function lowStock(db) {
    const a = sortProducts(db.products).filter(x => x.isActive && level(x) !== 'aman').map(x => ({ kind: 'product', it: x }));
    const b = db.ingredients.filter(x => x.isActive && level(x) !== 'aman').map(x => ({ kind: 'ingredient', it: x }));
    return a.concat(b);
  }

  const api = {
    MONTHS, DAYS, pad, num, rp, r3, qty, signed, parseD, dShort, dDay, dLong, dTime, range, nowIso, todayIso, uid, clone, byId, short,
    digits, toInt, toNum, normPhone, showPhone, emailOk, DEMO_PASS, ACTIVE, FLOW, STATUS, PAY, LEVEL, METHOD, FIN, FINCAT, REF, UNITS,
    payStatus, level, pendingClaims, CLAIM, openPeriod, latestPeriod, sortProducts, check, apply, seed, needs, avgCost, pl, cash, receivable, lowStock
  };
  return api;
})();
