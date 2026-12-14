// Fake backend. No server, no network. Same shape as fetch:
//   - async functions that return promises
//   - real latency (so loading states are visible)
//   - real errors (so error states are visible)
//   - AbortSignal support (so cleanup can cancel)
//
// Later you can replace the body of each function with a fetch() call and the
// React components do not change.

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

let nextUserId = 100;
let failNext = false;

// Force the next request to fail. Use it to see your error UI.
export function failNextRequest() {
  failNext = true;
}

// A promise that takes time and can be cancelled.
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

async function respond(data, { signal, latency = 700 } = {}) {
  await wait(latency, signal);
  if (failNext) {
    failNext = false;
    throw new Error("Mock API 500: the server is broken");
  }
  // Copy the data: callers must not be able to change the "database".
  return JSON.parse(JSON.stringify(data));
}

// ---------------------------------------------------------------- endpoints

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
  const latency = 200 + Math.random() * 1300;
  return respond(rows, { signal, latency });
}

export function createUser({ name, email }, { signal } = {}) {
  if (!name?.trim()) {
    return respond(null, { signal, latency: 300 }).then(() => {
      throw new Error("Mock API 400: name is required");
    });
  }
  const user = { id: nextUserId++, name: name.trim(), email, role: "viewer" };
  users.push(user);
  return respond(user, { signal });
}

export function deleteUser(id, { signal } = {}) {
  const index = users.findIndex((user) => user.id === id);
  if (index >= 0) users.splice(index, 1);
  return respond({ ok: index >= 0 }, { signal, latency: 400 });
}
