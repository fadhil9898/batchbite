import { useState } from "react";
import { login } from "./api";
import sketch from "./assets/sketsa-naga.svg";
import BackButton from "./components/BackButton";
import { Brand } from "./components/Layout";
import ThemeSwitch from "./components/ThemeSwitch";
import { Field } from "./components/ui";
import { isCustomer, saveSession } from "./lib/session";

export default function Login({ notice, onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(notice);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (loading) return;

    if (!username.trim() || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const data = await login(username.trim(), password);
      if (isCustomer(data)) {
        setError("Akun pelanggan tidak bisa masuk ke panel ini. Pakai tautan Masuk sebagai pelanggan di bawah.");
        setLoading(false);
        return;
      }
      onLogin(saveSession(data));
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="door">
      <div className="door-picture">
        <div className="row">
          <BackButton href="#pesan" />
          <Brand />
        </div>
        <div className="stack">
          <h1>Satu dapur. Satu dashboard.</h1>
          <p>Pesanan, produksi, dan stok cireng di satu tempat.</p>
        </div>
        <img className="door-art" src={sketch} alt="Sketsa naga keluar dari wajan sambil menggigit cireng" />
      </div>
      <div className="door-form">
        <h2>Masuk ke BatchBite</h2>
        <ThemeSwitch />
        <form className="stack" onSubmit={submit} noValidate>
          <Field
            label="Email"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary" disabled={loading} aria-busy={loading}>
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>
        <p className="muted">
          Mau pesan cireng? <a href="#pesan">Buka halaman pelanggan</a> atau{" "}
          <a href="#masuk-pelanggan">Masuk sebagai pelanggan</a>
        </p>
      </div>
    </div>
  );
}
