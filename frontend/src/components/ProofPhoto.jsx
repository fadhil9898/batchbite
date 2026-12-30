import { useEffect, useState } from "react";
import { api } from "../api";
import Photo from "./Photo";

// Foto butuh token, jadi diambil lewat api() dan bukan langsung dari <img src>.
export default function ProofPhoto({ path, alt = "Foto bukti bayar" }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let objectUrl;
    let active = true;
    api(path, { blob: true }).then(
      (blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      },
      (err) => active && setError(err.message),
    );
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  if (error) return <p className="error">Foto tidak bisa dimuat. {error}</p>;
  if (!url) return <p className="muted">Memuat foto...</p>;
  return <Photo src={url} alt={alt} />;
}
