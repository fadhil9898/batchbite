import { useState } from "react";

// Ketuk untuk memperbesar.
export default function Photo({ src, alt }) {
  const [zoomed, setZoomed] = useState(false);
  return (
    <button
      type="button"
      className={`photo ${zoomed ? "zoomed" : ""}`}
      aria-pressed={zoomed}
      onClick={() => setZoomed(!zoomed)}
    >
      <img src={src} alt={alt} />
    </button>
  );
}
