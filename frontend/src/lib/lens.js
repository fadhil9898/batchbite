// Kaca asli membelokkan gambar di belakangnya, terutama di tepi. Efek itu dibuat dengan
// filter SVG (feDisplacementMap) yang ukurannya mengikuti tiap panel. Hanya dipakai di Chrome
// untuk Mac: Safari dan Firefox tidak mendukungnya, dan di sebagian laptop Windows kacanya
// berkedip saat cursor lewat. Perangkat lain tetap mendapat kaca bening biasa.
const PANELS =
  ".card, .stat, .hero, .customer-header, .sidebar, .tabs, .topbar .brand, .topbar .theme-switch, .door > .theme-switch, .door-form, .account-bar, .pill";
const SVG = "http://www.w3.org/2000/svg";

// Panel yang sangat besar dilewati supaya tidak berat, terutama di HP.
const MAX_AREA = window.matchMedia("(pointer: coarse)").matches ? 450_000 : 1_300_000;

// Peta pembelokan: merah untuk arah mendatar, biru untuk arah tegak, abu-abu berarti lurus.
function lensMap(width, height, radius, rim) {
  const inner = Math.max(0, radius - rim / 2);
  const svg = `<svg xmlns="${SVG}" width="${width}" height="${height}">
    <defs>
      <linearGradient id="x" x1="1" x2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
      <linearGradient id="y" x1="0" x2="0" y1="1" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient>
      <filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${rim / 3}"/></filter>
    </defs>
    <rect width="100%" height="100%"/>
    <rect width="100%" height="100%" fill="url(#x)"/>
    <rect width="100%" height="100%" fill="url(#y)" style="mix-blend-mode:screen"/>
    <rect x="${rim}" y="${rim}" width="${width - rim * 2}" height="${height - rim * 2}" rx="${inner}" fill="#800080" filter="url(#b)"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function element(name, attributes) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

function makeFilter(id, width, height, radius) {
  const rim = Math.min(20, height / 4, width / 4);
  const filter = element("filter", {
    id,
    x: 0,
    y: 0,
    width,
    height,
    filterUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
  });
  filter.append(
    element("feImage", {
      href: lensMap(width, height, radius, rim),
      x: 0,
      y: 0,
      width,
      height,
      preserveAspectRatio: "none",
      result: "peta",
    }),
    element("feDisplacementMap", {
      in: "SourceGraphic",
      in2: "peta",
      scale: rim * 1.7,
      xChannelSelector: "R",
      yChannelSelector: "B",
    }),
  );
  return filter;
}

export function startLenses() {
  const chromeOnMac = /Chrome\//.test(navigator.userAgent) && navigator.platform.startsWith("Mac");
  const plain = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
  if (!chromeOnMac || plain) return;

  const svg = element("svg", { width: 0, height: 0, "aria-hidden": true, style: "position:absolute" });
  document.body.append(svg);

  const lensOf = new Map(); // panel -> id filter
  const waiting = new Set();
  let scheduled = false;

  function apply(panel) {
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const radius = Math.min(parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0, height / 2);
    const fits = width > 0 && height > 0 && width * height <= MAX_AREA;
    const id = fits ? `lensa-${width}-${height}-${Math.round(radius)}` : "";
    if (lensOf.get(panel) === id) return;

    if (id && !document.getElementById(id)) svg.append(makeFilter(id, width, height, radius));
    if (id) panel.style.setProperty("--lens", `url(#${id})`);
    else panel.style.removeProperty("--lens");
    lensOf.set(panel, id);
  }

  function update() {
    scheduled = false;
    waiting.forEach((panel) => panel.isConnected && apply(panel));
    waiting.clear();
    const used = new Set(lensOf.values());
    [...svg.children].forEach((filter) => used.has(filter.id) || filter.remove());
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }

  const sizes = new ResizeObserver((entries) => {
    entries.forEach((entry) => waiting.add(entry.target));
    schedule();
  });

  function scan() {
    for (const panel of lensOf.keys()) {
      if (panel.isConnected) continue;
      sizes.unobserve(panel);
      lensOf.delete(panel);
    }
    document.querySelectorAll(PANELS).forEach((panel) => {
      if (lensOf.has(panel)) return;
      lensOf.set(panel, "");
      sizes.observe(panel);
    });
    schedule();
  }

  new MutationObserver(scan).observe(document.getElementById("root"), { childList: true, subtree: true });
  scan();
}
