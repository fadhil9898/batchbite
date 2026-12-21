/*
 * engine.js — mesin tampilan kecil untuk BatchBite (tanpa framework).
 *
 * Cara kerja singkat:
 *   - Setiap layar ditulis sebagai template HTML (folder js/views) dengan:
 *       {{nama.path}}             → diisi nilai dari renderVals()
 *       <sc-if value="{{x}}">     → tampil hanya jika x bernilai benar
 *       <sc-for list="{{xs}}" as="x"> → ulangi isi untuk setiap item
 *       onClick / onChange / onInput="{{fungsi}}" → penanganan event
 *       <dc-import name="Komponen" ...> → memasang komponen lain di dalamnya
 *   - Komponen adalah class turunan DCLogic dengan state, setState(), dan renderVals().
 *   - Setiap setState() menjadwalkan render ulang. DOM lama ditambal (bukan diganti),
 *     jadi fokus, kursor ketik, dan posisi gulir tetap terjaga.
 */
(function (global) {
  'use strict';

  // ---------- Penjadwalan render ----------
  const ROOTS = [];
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    Promise.resolve().then(() => { pending = false; ROOTS.forEach(r => r.render()); });
  }

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(update) {
      const patch = typeof update === 'function' ? update(this.state, this.props) : update;
      if (patch) this.state = Object.assign({}, this.state, patch);
      schedule();
    }
    forceUpdate() { schedule(); }
  }

  // ---------- Membaca nilai {{...}} ----------
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  function lookup(path, scopes) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    const parts = path.split('.');
    let cur;
    for (let i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i] && Object.prototype.hasOwnProperty.call(scopes[i], parts[0])) { cur = scopes[i][parts[0]]; break; }
    }
    for (let i = 1; i < parts.length; i++) { if (cur == null) return undefined; cur = cur[parts[i]]; }
    return cur;
  }
  function interp(str, scopes) {
    return str.replace(HOLE, (m, p) => { const v = lookup(p, scopes); return v == null ? '' : String(v); });
  }
  const camel = s => s.replace(/-(\w)/g, (m, c) => c.toUpperCase());
  const EVENTS = { onclick: 'click', onchange: 'change', oninput: 'input' };

  // ---------- Membangun DOM baru dari template ----------
  function build(node, scopes, out, inSvg) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.nodeValue, scopes))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();

    if (tag === 'sc-if') {
      const m = (node.getAttribute('value') || '').match(WHOLE);
      if (m && lookup(m[1], scopes)) node.childNodes.forEach(c => build(c, scopes, out, inSvg));
      return;
    }
    if (tag === 'sc-for' || (tag === 'tbody' && node.hasAttribute('data-for'))) {
      const isBody = tag === 'tbody';
      const src = isBody ? node.getAttribute('data-for') : ((node.getAttribute('list') || '').match(WHOLE) || [])[1];
      const as = isBody ? node.getAttribute('data-as') : node.getAttribute('as');
      const list = src ? lookup(src, scopes) : null;
      const target = isBody ? document.createElement('tbody') : out;
      if (Array.isArray(list)) list.forEach((item, i) => {
        const sc = scopes.concat([{ [as]: item, $index: i }]);
        node.childNodes.forEach(c => build(c, sc, target, inSvg));
      });
      if (isBody) out.appendChild(target);
      return;
    }
    if (tag === 'dc-import') {
      // Tempat komponen anak. Isinya diurus oleh Mount anak.
      const el = document.createElement('div');
      const props = {};
      let name = '';
      for (const a of Array.from(node.attributes)) {
        if (a.name.startsWith('hint-')) continue;
        const w = a.value.match(WHOLE);
        const v = w ? lookup(w[1], scopes) : interp(a.value, scopes);
        if (a.name === 'name') name = v; else props[camel(a.name)] = v;
      }
      el.setAttribute('data-dc', name);
      el.__dc = { name, props };
      out.appendChild(el);
      return;
    }

    const svg = inSvg || tag === 'svg';
    const el = svg ? document.createElementNS('http://www.w3.org/2000/svg', node.localName) : document.createElement(tag);
    for (const a of Array.from(node.attributes)) {
      const name = a.name;
      if (name.startsWith('hint-')) continue;
      const w = a.value.match(WHOLE);
      const val = w ? lookup(w[1], scopes) : interp(a.value, scopes);
      if (EVENTS[name]) {
        if (typeof val === 'function') {
          let ev = EVENTS[name];
          if (ev === 'change' && (tag === 'input' || tag === 'textarea') && node.getAttribute('type') !== 'checkbox') ev = 'input';
          (el.__on || (el.__on = {}))[ev] = val;
        }
        continue;
      }
      if (name === 'value') { el.__value = val == null ? '' : String(val); continue; }
      if (name === 'disabled' || name === 'checked' || name === 'readonly' || name === 'selected') {
        if (val === true || val === '' || val === 'true') el.setAttribute(name, '');
        continue;
      }
      if (val === false || val == null) continue;
      el.setAttribute(name, String(val));
    }
    node.childNodes.forEach(c => build(c, scopes, el, svg));
    if ('__value' in el) el.value = el.__value;
    out.appendChild(el);
  }

  // ---------- Menambal DOM lama agar sama dengan DOM baru ----------
  function same(a, b) {
    return a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.namespaceURI === b.namespaceURI && a.tagName === b.tagName && a.getAttribute('data-dc') === b.getAttribute('data-dc')));
  }
  function morphElement(a, b) {
    for (const at of Array.from(a.attributes)) if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
    for (const at of Array.from(b.attributes)) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    a.__on = b.__on;
    if (b.__dc) { a.__dc = b.__dc; return; }
    if ('__value' in b && a.value !== b.__value) a.value = b.__value;
    if (a.tagName === 'INPUT') a.checked = b.hasAttribute('checked');
    morphChildren(a, b);
  }
  function morphChildren(a, b) {
    const oldKids = Array.from(a.childNodes), newKids = Array.from(b.childNodes);
    newKids.forEach((nb, i) => {
      const na = oldKids[i];
      if (!na) a.appendChild(nb);
      else if (!same(na, nb)) a.replaceChild(nb, na);
      else if (na.nodeType === 1) morphElement(na, nb);
      else if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue;
    });
    for (let i = newKids.length; i < oldKids.length; i++) a.removeChild(oldKids[i]);
  }

  // ---------- Event: satu pendengar di dokumen, lalu naik ke elemen induk ----------
  ['click', 'input', 'change'].forEach(type => document.addEventListener(type, e => {
    for (let n = e.target; n && n !== document; n = n.parentNode) {
      if (n.__on && n.__on[type]) n.__on[type](e);
    }
  }));

  // ---------- Memasang komponen ke elemen ----------
  const REGISTRY = {};   // nama komponen → { cls, template }
  function register(name, cls, templateHtml) {
    const t = document.createElement('template');
    // Perulangan di dalam <tbody> ditulis ulang agar tidak dipindah oleh parser tabel.
    t.innerHTML = templateHtml.replace(/<tbody><sc-for list="\{\{([^}]+)\}\}" as="(\w+)"[^>]*>([\s\S]*?)<\/sc-for><\/tbody>/g, '<tbody data-for="$1" data-as="$2">$3</tbody>');
    REGISTRY[name] = { cls, tpl: t.content };
  }

  class Mount {
    constructor(host, name, props) {
      const reg = REGISTRY[name];
      if (!reg) throw new Error('Komponen belum didaftarkan: ' + name);
      this.host = host; this.reg = reg; this.children = new Map();
      this.comp = new reg.cls(props || {});
      this.comp.props = props || {};
      this.mounted = false;
    }
    render() {
      const vals = this.comp.renderVals();
      const tmp = document.createElement('div');
      this.reg.tpl.childNodes.forEach(c => build(c, [vals], tmp));
      morphChildren(this.host, tmp);
      // Pasang atau perbarui komponen anak (<dc-import>).
      const seen = new Set(), counts = {};
      this.host.querySelectorAll('[data-dc]').forEach(el => {
        const owner = el.parentElement.closest('[data-dc]');
        if (owner && owner !== this.host && this.host.contains(owner)) return;
        const name = el.__dc.name;
        counts[name] = (counts[name] || 0) + 1;
        const key = name + '#' + counts[name] + '#' + (el.__dc.props.start || '');
        seen.add(key);
        let child = this.children.get(key);
        if (!child) { child = new Mount(el, name, el.__dc.props); this.children.set(key, child); }
        child.host = el;
        child.comp.props = el.__dc.props;
        child.render();
      });
      for (const [key, child] of this.children) if (!seen.has(key)) { child.destroy(); this.children.delete(key); }
      if (!this.mounted) { this.mounted = true; this.comp.componentDidMount && this.comp.componentDidMount(); }
      else if (this.comp.componentDidUpdate) this.comp.componentDidUpdate();
    }
    destroy() {
      this.children.forEach(c => c.destroy());
      this.comp.componentWillUnmount && this.comp.componentWillUnmount();
    }
  }

  function mount(host, name, props) {
    const m = new Mount(host, name, props);
    ROOTS.push(m);
    m.render();
    return m;
  }

  global.DCLogic = DCLogic;
  global.Engine = { register, mount, schedule };
})(window);
