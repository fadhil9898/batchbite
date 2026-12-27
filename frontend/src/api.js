const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export const getToken = () => localStorage.getItem("token"); 

export async function login(username, password) {
    const res = await fetch(BASE + "/api/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, password })
    });

    if (!res.ok) {
        throw new Error("Username atau password salah");
    }

    return res.json();
}

export async function api(pats, options = {}) {
    const res = await fetch(BASE + pats, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(getToken()
                ? { "Authorization": `Bearer ${getToken()}` }
                : {}),
            ...options.headers
        }
    });
    if (res.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.reload();
    }

    return res;
}