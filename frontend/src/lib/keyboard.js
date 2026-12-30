// Di sebagian browser HP, keyboard yang muncul ikut memendekkan halaman. Selama itu terjadi,
// tinggi semula disimpan di --layar supaya gambar latar dan layar masuk tidak ikut mengecil.
// Bentuk form login sendiri diatur di index.css dan tidak bergantung pada file ini.
const PHONE_WIDTH = 600;
const KEYBOARD_HEIGHT = 150; // bilah alamat browser lebih pendek dari ini

export function keepLayoutWhileTyping() {
  const root = document.documentElement;
  const touch = window.matchMedia("(pointer: coarse)");
  let width = window.innerWidth;
  let height = window.innerHeight;

  window.addEventListener("resize", () => {
    const phone = touch.matches || window.innerWidth <= PHONE_WIDTH;

    if (!phone || window.innerWidth !== width) {
      width = window.innerWidth;
      height = window.innerHeight;
    }
    height = Math.max(height, window.innerHeight);

    const open = height - window.innerHeight > KEYBOARD_HEIGHT;
    root.classList.toggle("mengetik", open);
    if (open) root.style.setProperty("--layar", `${height}px`);
    else root.style.removeProperty("--layar");

    const field = document.activeElement;
    if (open && field?.matches("input, textarea")) field.scrollIntoView({ block: "nearest" });
  });
}
