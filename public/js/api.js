export const state = { user: null, page: "Dashboard" };

const handlers = { unauthorized: () => {}, passwordChange: () => {} };
export function setHandlers(h) {
  Object.assign(handlers, h);
}

export async function api(url, options = {}) {
  const hasBody = options.body !== undefined;
  const res = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: { ...(hasBody ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) }
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && state.user) handlers.unauthorized();
    if (res.status === 403 && data.code === "PASSWORD_CHANGE_REQUIRED") handlers.passwordChange();
    const detail = Array.isArray(data.errors) && data.errors.length ? data.errors.map((e) => e.message).join(" ") : "";
    const error = new Error(detail || data.message || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}

/** Builds a query string, skipping empty values. */
export function qs(params) {
  const entries = Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== null);
  return new URLSearchParams(entries).toString();
}

export const json = (method, body) => ({ method, body: JSON.stringify(body ?? {}) });
