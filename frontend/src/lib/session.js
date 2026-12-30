const TOKEN = "token";
const USER = "user";

export const isCustomer = (user) => user?.role === "PELANGGAN";

// data: respons login atau daftar dari API.
export function saveSession({ token, username, role, name }) {
  const user = { username, role, name };
  localStorage.setItem(TOKEN, token);
  localStorage.setItem(USER, JSON.stringify(user));
  return user;
}

export function clearSession() {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USER);
}

export function readSession() {
  const raw = localStorage.getItem(USER);
  if (!raw || !localStorage.getItem(TOKEN)) return null;

  try {
    return JSON.parse(raw);
  } catch {
    clearSession();
    return null;
  }
}
