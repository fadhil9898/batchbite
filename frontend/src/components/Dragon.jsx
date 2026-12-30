import { useEffect, useRef } from "react";
import { reducedMotion } from "../lib/motion";
import { useTheme } from "../lib/theme";

// Ukuran gambar asli. PAD adalah ruang kiri dan kanan untuk ayunan badan dan kumis.
const PAD = 30;
const WIDTH = 400 + PAD * 2;
const HEIGHT = 880;

const NECK = { x: 270, y: 226 };
const HEAD_ANGLE = 14;
const HEAD_SCALE = 1.12;
const WHISKER = { x: 60, y: -4 };
const EYE = { x: 8, y: -11, radius: 8.5 };

const FRAME_MS = 1000 / 30; // Gerakannya pelan, jadi 30 gambar per detik sudah halus dan lebih hemat.
const MAX_PIXEL_RATIO = 1.5;
const STRIP = 2;
const BLINK_EVERY = 5.2;
const BLINK_LENGTH = 0.22;

const wave = (y, time) => 15 * Math.sin(y / 125 - time * 1.05);
const radians = (degrees) => (degrees * Math.PI) / 180;

// Membaca bentuk dan warna dari <g id="naga"> di Sky.jsx, sesuai tema yang sedang aktif.
function readShapes() {
  return [...document.querySelectorAll("#naga path, #naga circle")].map((element) => {
    const style = getComputedStyle(element);
    let path;
    if (element.tagName === "circle") {
      path = new Path2D();
      path.arc(element.cx.baseVal.value, element.cy.baseVal.value, element.r.baseVal.value, 0, Math.PI * 2);
    } else {
      path = new Path2D(element.getAttribute("d"));
    }
    return {
      path,
      fill: style.fill,
      stroke: style.stroke,
      lineWidth: parseFloat(style.strokeWidth),
      isHead: Boolean(element.closest(".kepala")),
      isWhisker: element.classList.contains("kumis"),
      isSkin: element.classList.contains("h"),
    };
  });
}

function paint(context, { path, fill, stroke, lineWidth }) {
  context.lineJoin = "round";
  context.lineCap = "round";
  context.lineWidth = lineWidth;
  if (fill !== "none") {
    context.fillStyle = fill;
    context.fill(path);
  }
  if (stroke !== "none") {
    context.strokeStyle = stroke;
    context.stroke(path);
  }
}

// Badan digambar sekali, lalu tiap gambar disusun ulang dari irisan tipis yang digeser mengikuti gelombang.
function drawBodyImage(shapes, canvas, scale) {
  const image = document.createElement("canvas");
  image.width = canvas.width;
  image.height = canvas.height;
  const context = image.getContext("2d");
  context.setTransform(scale, 0, 0, scale, PAD * scale, 0);
  shapes.filter((shape) => !shape.isHead).forEach((shape) => paint(context, shape));
  return image;
}

// 0 = mata terbuka, 1 = tertutup.
function eyelid(time) {
  const moment = time % BLINK_EVERY;
  return moment < BLINK_LENGTH ? Math.sin((moment / BLINK_LENGTH) * Math.PI) : 0;
}

function drawHead(context, shapes, scale, time) {
  const bob = 3 * Math.sin(time * 0.9);
  context.setTransform(scale, 0, 0, scale, (PAD + wave(NECK.y, time)) * scale, 0);
  context.translate(NECK.x, NECK.y + bob);
  context.rotate(radians(HEAD_ANGLE + 5 * Math.sin(time * 0.9 + 0.8)));
  context.scale(HEAD_SCALE, HEAD_SCALE);

  for (const shape of shapes) {
    if (!shape.isHead) continue;
    context.save();
    if (shape.isWhisker) {
      context.translate(WHISKER.x, WHISKER.y);
      context.rotate(radians(8 * Math.sin(time * 1.7)));
      context.translate(-WHISKER.x, -WHISKER.y);
    }
    paint(context, shape);
    context.restore();
  }

  const closed = eyelid(time);
  if (closed > 0) {
    const { x, y, radius } = EYE;
    context.beginPath();
    context.rect(x - radius, y - radius, radius * 2, radius * 2 * closed);
    context.clip();
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = shapes.find((shape) => shape.isSkin).fill;
    context.fill();
  }
}

function drawFrame(canvas, body, shapes, time) {
  const context = canvas.getContext("2d");
  const scale = canvas.height / HEIGHT;
  context.save();
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += STRIP) {
    context.drawImage(body, 0, y, canvas.width, STRIP, wave(y / scale, time) * scale, y, canvas.width, STRIP);
  }
  drawHead(context, shapes, scale, time);
  context.restore();
}

// phase membuat dua naga tidak bergerak serempak.
export default function Dragon({ className, phase = 0 }) {
  const canvasRef = useRef(null);
  const theme = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const darkMode = window.matchMedia("(prefers-color-scheme: dark)");
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let shapes;
    let body;
    let request;
    let last = 0;

    const draw = (now) => drawFrame(canvas, body, shapes, now / 1000 + phase);

    function animate(now) {
      request = requestAnimationFrame(animate);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      draw(now);
    }

    // Dijalankan ulang saat ukuran, tema, atau pilihan animasi perangkat berubah.
    function prepare() {
      cancelAnimationFrame(request);
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!height) return;
      canvas.height = height;
      canvas.width = Math.round((height * WIDTH) / HEIGHT);
      shapes = readShapes();
      body = drawBodyImage(shapes, canvas, height / HEIGHT);
      draw(performance.now());
      if (!reducedMotion()) request = requestAnimationFrame(animate);
    }

    const observer = new ResizeObserver(prepare);
    observer.observe(canvas);
    darkMode.addEventListener("change", prepare);
    lessMotion.addEventListener("change", prepare);
    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      darkMode.removeEventListener("change", prepare);
      lessMotion.removeEventListener("change", prepare);
    };
  }, [theme, phase]);

  return <canvas ref={canvasRef} className={`naga ${className}`} />;
}
