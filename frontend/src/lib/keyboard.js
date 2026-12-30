// Di sebagian browser HP, keyboard yang muncul ikut memendekkan halaman sehingga tata letak
// berubah saat orang baru mau mengisi. Selama keyboard terbuka, tinggi semula disimpan di
// --layar supaya layar masuk dan gambar latar tetap seperti sebelumnya.
const TYPING = "input, textarea";

export function keepLayoutWhileTyping() {
  if (!window.matchMedia("(pointer: coarse)").matches) return;

  const root = document.documentElement;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let frozen = false;

  window.addEventListener("resize", () => {
    const shorter = window.innerWidth === width && window.innerHeight < height;
    const field = document.activeElement?.matches(TYPING) ? document.activeElement : null;

    if (shorter && (frozen || field)) {
      frozen = true;
      root.style.setProperty("--layar", `${height}px`);
      root.classList.add("mengetik");
      field?.scrollIntoView({ block: "nearest" });
      return;
    }

    frozen = false;
    width = window.innerWidth;
    height = window.innerHeight;
    root.style.removeProperty("--layar");
    root.classList.remove("mengetik");
  });
}
