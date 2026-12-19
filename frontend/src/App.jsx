import { useEffect, useState } from "react";

export default function App() {
  const [msg, setMsg] = useState("memuat...");

  useEffect(() => {
    fetch("http://localhost:8080/api/ping")
      .then(r => r.text())
      .then(setMsg)
      .catch(() => setMsg("gagal"));
  }, []);

  return <h1>BatchBite: {msg}</h1>;
}