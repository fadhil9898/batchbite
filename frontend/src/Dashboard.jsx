import { useEffect, useState } from "react";
import { api } from "./api";

export default function Dashboard({ user, onLogout }) {
    const [check, setCheck] = useState("memeriksa token...");
     useEffect(() => {
    api("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Token tidak valid");
        }

        return res.json();
      })
      .then((data) => {
        setCheck("Token valid: " + data.username);
      })
      .catch(() => {
        setCheck("Gagal memverifikasi token");
      });
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h2>Dashboard BatchBite</h2>

      <p>
        Halo, {user.username} ({user.role})
      </p>

      <p>{check}</p>

      <button onClick={onLogout}>
        Keluar
      </button>
    </div>
  );
}