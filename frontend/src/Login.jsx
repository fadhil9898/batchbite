import { useState } from "react";
import { login } from "./api";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();

    if (!username.trim() || !password){
        setError("Username dan password wajib diisi");
        return;
    }

    setError("");
    setLoading(true);
    
    try {
        const data = await login(username, password);

        localStorage.setItem("token", data.token);
        localStorage.setItem(
            "user",
            JSON.stringify({
                username : data.username,
                role : data.role,
            })
        );
        onLogin(data);
    } catch (err) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  }

  return (
     <form
      onSubmit={submit}
      style={{
        maxWidth: 320,
        margin: "80px auto",
        display: "grid",
        gap: 8,
      }}
    >
      <h2>BatchBite - Login</h2>

      <input
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <button type="submit" disabled={loading}>
        {loading ? "Memproses..." : "Masuk"}
      </button>

      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </form>
  );
}