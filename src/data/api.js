const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const tokenKey = "e-pharmacy-access-token";
const event = "e-pharmacy-api-session";
export const getToken = () => sessionStorage.getItem(tokenKey);
export function setToken(token) {
  if (token) sessionStorage.setItem(tokenKey, token);
  else sessionStorage.removeItem(tokenKey);
  window.dispatchEvent(new Event(event));
}
export async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 401 && path !== "/user/login") setToken(null);
  if (response.status === 204) return null;
  const text = await response.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(
      response.status >= 500
        ? "The service is temporarily unavailable. Please try again shortly."
        : "Unable to connect to the pharmacy service. Please try again later.",
    );
  }
  if (!response.ok) {
    throw new Error(payload?.message || "Unable to complete the request.");
  }
  return payload;
}
export function observeApiAuth(onChange, onError) {
  let active = true,
    version = 0;
  async function update() {
    const current = ++version;
    if (!getToken()) {
      if (active) onChange(null);
      return;
    }
    try {
      const { user } = await api("/user/user-info");
      if (active && current === version) onChange(user);
    } catch (error) {
      if (active && current === version) onError(error);
    }
  }
  void update();
  window.addEventListener(event, update);
  return () => {
    active = false;
    window.removeEventListener(event, update);
  };
}
export async function allRecords(collection) {
  const first = await api("/" + collection + "?limit=100");
  const items = [...first.items];
  for (let page = 2; page <= first.totalPages; page++)
    items.push(
      ...(await api("/" + collection + "?limit=100&page=" + page)).items,
    );
  return items;
}
