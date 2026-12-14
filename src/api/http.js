// The real thing, for comparison. Not used by the lessons: no server here.
// Read it next to mockApi.js: the function names and arguments are the same, so
// a component can switch from the mock to fetch without changes.

export class HttpError extends Error {
  constructor(response, body) {
    super(`HTTP ${response.status}`);
    this.name = "HttpError";
    this.status = response.status;
    this.body = body;
  }
}

const baseUrl = import.meta.env.VITE_API_URL ?? "/api";

export async function request(path, { method = "GET", body, token, signal } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    signal, // AbortController signal: it cancels the request
    headers: {
      // Only send a body with a method that accepts one.
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  // fetch does not reject on 4xx/5xx: check response.ok yourself.
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new HttpError(response, payload);
  }

  if (response.status === 204) return null; // no content
  return response.json();
}

// The mock wrappers, written with the real client. Compare with mockApi.js.
export const api = {
  listPosts: ({ page = 1, limit = 5, search = "", signal } = {}) => {
    const query = new URLSearchParams({ page, limit, search });
    return request(`/posts?${query}`, { signal });
  },
  getPost: (id, { signal } = {}) => request(`/posts/${id}`, { signal }),
  createPost: (post, { signal, token } = {}) =>
    request("/posts", { method: "POST", body: post, signal, token }),
  updatePost: (id, patch, { signal, token } = {}) =>
    request(`/posts/${id}`, { method: "PATCH", body: patch, signal, token }),
  deletePost: (id, { signal, token } = {}) =>
    request(`/posts/${id}`, { method: "DELETE", signal, token }),
  login: (credentials, { signal } = {}) =>
    request("/login", { method: "POST", body: credentials, signal }),
  me: ({ signal, token } = {}) => request("/me", { signal, token }),
};
