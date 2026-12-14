// Fake backend. No server, no network. Same shape as fetch:
//   - async functions that return promises
//   - real latency (so loading states are visible)
//   - real errors with a status (so error UI has something to show)
//   - AbortSignal support (so cleanup can cancel)
//
// To move to a real API, replace the body of each function with fetch().
// src/api/http.js shows that version, and the components do not change.

// ---------------------------------------------------------------- data

const users = [
  { id: 1, name: "Ada Lovelace", email: "ada@example.com", role: "admin" },
  { id: 2, name: "Grace Hopper", email: "grace@example.com", role: "editor" },
  { id: 3, name: "Linus Torvalds", email: "linus@example.com", role: "viewer" },
  { id: 4, name: "Margaret Hamilton", email: "margaret@example.com", role: "editor" },
  { id: 5, name: "Guido van Rossum", email: "guido@example.com", role: "viewer" },
  { id: 6, name: "Barbara Liskov", email: "barbara@example.com", role: "admin" },
  { id: 7, name: "Alan Kay", email: "alan@example.com", role: "viewer" },
  { id: 8, name: "Radia Perlman", email: "radia@example.com", role: "editor" },
];

const tags = ["react", "api", "design", "perf", "testing"];

const posts = Array.from({ length: 24 }, (_, index) => ({
  id: index + 1,
  title: `Post ${index + 1}: about ${tags[index % tags.length]}`,
  body: `Body of post ${index + 1}.`,
  authorId: (index % users.length) + 1,
  tags: [tags[index % tags.length]],
  published: index % 3 !== 0,
}));

let nextUserId = 100;
let nextPostId = posts.length + 1;
const sessions = new Map(); // token -> userId

// ---------------------------------------------------------------- controls

let failNext = false;
let latency = 700;

// Force the next request to fail. Use it to see your error UI.
export function failNextRequest() {
  failNext = true;
}

// Slow the fake server down or speed it up, for loading-state work.
export function setLatency(ms) {
  latency = ms;
}

// Statistics make the fake server feel real: watch how many calls React makes.
export const stats = { requests: 0 };

// ---------------------------------------------------------------- plumbing

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function respond(data, { signal, latencyMs = latency, status = 200 } = {}) {
  stats.requests += 1;
  await wait(latencyMs, signal);

  if (failNext) {
    failNext = false;
    throw new ApiError(500, "Mock API 500: the server is broken");
  }
  if (status >= 400) {
    throw new ApiError(status, `Mock API ${status}: request rejected`);
  }

  // Copy the data: callers must not be able to change the "database".
  return data === undefined ? undefined : JSON.parse(JSON.stringify(data));
}

// ---------------------------------------------------------------- users

export function listUsers({ signal } = {}) {
  return respond(users, { signal });
}

export function getUser(id, { signal } = {}) {
  return respond(users.find((user) => user.id === id) ?? null, { signal });
}

// Random latency on purpose: fast answers can arrive after slow ones.
export function searchUsers(query, { signal } = {}) {
  const text = query.trim().toLowerCase();
  const rows = text
    ? users.filter((user) => user.name.toLowerCase().includes(text))
    : users;
  return respond(rows, { signal, latencyMs: 200 + Math.random() * 1300 });
}

export function createUser({ name, email }, { signal } = {}) {
  if (!name?.trim()) {
    return respond(null, { signal, latencyMs: 300, status: 400 });
  }
  const user = { id: nextUserId++, name: name.trim(), email, role: "viewer" };
  users.push(user);
  return respond(user, { signal });
}

export function deleteUser(id, { signal } = {}) {
  const index = users.findIndex((user) => user.id === id);
  if (index >= 0) users.splice(index, 1);
  return respond({ ok: index >= 0 }, { signal, latencyMs: 400 });
}

// ---------------------------------------------------------------- posts
// Paginated list. The response has a shape you will meet in real APIs:
// { items, page, limit, total, hasMore }

export function listPosts({ page = 1, limit = 5, search = "", publishedOnly = false, signal } = {}) {
  let rows = posts;
  if (publishedOnly) rows = rows.filter((post) => post.published);
  if (search.trim()) {
    const text = search.trim().toLowerCase();
    rows = rows.filter(
      (post) =>
        post.title.toLowerCase().includes(text) || post.body.toLowerCase().includes(text)
    );
  }

  const total = rows.length;
  const start = (page - 1) * limit;
  const items = rows.slice(start, start + limit).map((post) => ({
    ...post,
    author: users.find((user) => user.id === post.authorId)?.name ?? "unknown",
  }));

  return respond(
    { items, page, limit, total, hasMore: start + items.length < total },
    { signal }
  );
}

export function getPost(id, { signal } = {}) {
  const post = posts.find((item) => item.id === id);
  if (!post) return respond(null, { signal, latencyMs: 300, status: 404 });
  return respond(post, { signal });
}

export function createPost({ title, body = "", tags: postTags = [] }, { signal } = {}) {
  if (!title?.trim()) return respond(null, { signal, latencyMs: 300, status: 400 });

  const post = {
    id: nextPostId++,
    title: title.trim(),
    body,
    authorId: 1,
    tags: postTags,
    published: false,
  };
  posts.unshift(post); // newest first
  return respond(post, { signal });
}

export function updatePost(id, patch, { signal } = {}) {
  const post = posts.find((item) => item.id === id);
  if (!post) return respond(null, { signal, latencyMs: 300, status: 404 });
  Object.assign(post, patch, { id: post.id }); // the mock edits in place
  return respond(post, { signal, latencyMs: 400 });
}

export function deletePost(id, { signal } = {}) {
  const index = posts.findIndex((post) => post.id === id);
  if (index >= 0) posts.splice(index, 1);
  return respond({ ok: index >= 0 }, { signal, latencyMs: 400 });
}

// ---------------------------------------------------------------- auth
// Login returns a token. Every protected call takes the token.
// The credentials are fake: any password with 4 or more characters works.

export async function login({ email, password }, { signal } = {}) {
  const user = users.find((item) => item.email === email.trim().toLowerCase());
  if (!user) throw new ApiError(401, "Mock API 401: unknown email");

  await wait(500, signal);
  if ((password ?? "").length < 4) throw new ApiError(401, "Mock API 401: wrong password");

  const token = `token-${user.id}-${Date.now()}`;
  sessions.set(token, user.id);
  return { token, user: { ...user } };
}

export async function me(token, { signal } = {}) {
  await wait(300, signal);
  const userId = sessions.get(token);
  const user = users.find((item) => item.id === userId);
  if (!user) throw new ApiError(401, "Mock API 401: not signed in");
  return { ...user };
}

export function logout(token) {
  sessions.delete(token);
  return Promise.resolve({ ok: true });
}
