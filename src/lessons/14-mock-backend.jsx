// Lesson 14 — The mock backend
//
// Read this file in the editor. The page is only the output.
// Open src/api/mockApi.js next to this file. It is a fake server:
// in-memory data, latency, HTTP-like errors, AbortSignal, auth tokens.
//
// Why a mock backend:
//   - the UI work (loading, error, empty, retry) is the same with a real API
//   - no server to run, no CORS, no keys
//   - the component code stays the same when the real API arrives
//
// Read src/api/http.js too: the same endpoints written with fetch().

import { useEffect, useState } from "react";
import {
  ApiError,
  createPost,
  deletePost,
  failNextRequest,
  getPost,
  getUser,
  listPosts,
  listUsers,
  login,
  logout,
  me,
  searchUsers,
  setLatency,
  stats,
} from "../api/mockApi.js";

// ---------------------------------------------------------------------------
// 1. A playground: call each endpoint by hand and show the raw result.
//    This is the fastest way to learn an API before you build UI for it.
// ---------------------------------------------------------------------------
function Playground() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  // A handler, so performance.now() is allowed here (never in render).
  async function run(label, call) {
    setBusy(true);
    const started = performance.now();
    try {
      const data = await call();
      setResult({ label, data, ms: Math.round(performance.now() - started) });
    } catch (error) {
      setResult({
        label,
        error: `${error.name} ${error.status ?? ""} — ${error.message}`,
        ms: Math.round(performance.now() - started),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p>
        <button onClick={() => run("listUsers", () => listUsers())}>GET /users</button>{" "}
        <button onClick={() => run("getUser(2)", () => getUserSafe(2))}>GET /users/2</button>{" "}
        <button onClick={() => run("getUser(999)", () => getUserSafe(999))}>
          GET /users/999
        </button>{" "}
        <button onClick={() => run("searchUsers('ada')", () => searchUsers("ada"))}>
          GET /users?search=ada
        </button>
      </p>
      <p>
        <button onClick={() => run("listPosts p2", () => listPosts({ page: 2, limit: 3 }))}>
          GET /posts?page=2
        </button>{" "}
        <button onClick={() => run("getPost(3)", () => getPost(3))}>GET /posts/3</button>{" "}
        <button onClick={() => run("getPost(999)", () => getPost(999))}>GET /posts/999</button>{" "}
        <button
          onClick={() =>
            run("createPost", () => createPost({ title: "hello", body: "from the playground" }))
          }
        >
          POST /posts
        </button>{" "}
        <button
          onClick={() =>
            run("createPost invalid", () => createPost({ title: "   " }))
          }
        >
          POST /posts (invalid)
        </button>
      </p>
      <p>
        <button
          onClick={() => {
            failNextRequest(); // the next call throws a 500
            run("fails on purpose", () => listUsers());
          }}
        >
          GET /users (force a 500)
        </button>{" "}
        <button
          onClick={() => {
            setLatency(2000);
            run("slow call", () => listUsers());
            setTimeout(() => setLatency(700), 2200);
          }}
        >
          GET /users (2 s latency)
        </button>{" "}
        <button onClick={() => run("deletePost(1)", () => deletePost(1))}>
          DELETE /posts/1
        </button>
      </p>
      <p>
        {busy ? "working..." : "idle"} — requests so far: {stats.requests}
      </p>
      <pre>{result ? JSON.stringify(result, null, 2) : "call an endpoint"}</pre>
    </div>
  );
}

// getUser returns null for a missing id. Wrap it so the playground shows a 404.
async function getUserSafe(id) {
  const user = await getUser(id);
  if (user === null) throw new ApiError(404, "Mock API 404: user not found");
  return user;
}

// ---------------------------------------------------------------------------
// 2. A real list screen: page, search, filter, loading, error, empty
//    Status is derived from "which request does this data answer".
// ---------------------------------------------------------------------------
const emptyPage = { key: "", status: "loading", data: null, error: null };

function PostsBrowser() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [publishedOnly, setPublishedOnly] = useState(false);
  const [version, setVersion] = useState(0); // bump to refetch after a write
  const [result, setResult] = useState(emptyPage);

  const queryKey = JSON.stringify({ page, search, publishedOnly, version });

  useEffect(() => {
    const controller = new AbortController();

    listPosts({ page, limit: 4, search, publishedOnly, signal: controller.signal })
      .then((data) => setResult({ key: queryKey, status: "ready", data, error: null }))
      .catch((error) => {
        if (error.name === "AbortError") return; // a newer query replaced this one
        setResult({ key: queryKey, status: "error", data: null, error: error.message });
      });

    return () => controller.abort();
  }, [queryKey, page, search, publishedOnly, version]);

  // Pending is derived: the data in state answers a different query.
  const pending = result.key !== queryKey;
  const data = result.data;
  const error = result.key === queryKey ? result.error : null;

  async function addPost() {
    await createPost({ title: `New post ${Date.now() % 1000}`, body: "created in the UI" });
    setPage(1);
    setVersion((current) => current + 1);
  }

  async function removePost(id) {
    await deletePost(id);
    setVersion((current) => current + 1);
  }

  return (
    <div>
      <p>
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="search posts"
        />{" "}
        <label>
          <input
            type="checkbox"
            checked={publishedOnly}
            onChange={(event) => {
              setPublishedOnly(event.target.checked);
              setPage(1);
            }}
          />{" "}
          published only
        </label>{" "}
        <button onClick={addPost}>create post</button>{" "}
        {pending ? "loading..." : `${data?.total ?? 0} post(s)`}
      </p>

      {error ? <p>{error} <button onClick={() => setVersion((value) => value + 1)}>retry</button></p> : null}

      {!error && !pending && data && data.items.length === 0 ? (
        <p>no posts match. Empty state matters as much as the loading state.</p>
      ) : null}

      <ul>
        {(data?.items ?? []).map((post) => (
          <li key={post.id}>
            {post.title} — by {post.author} {post.published ? "" : "(draft)"}{" "}
            <button onClick={() => removePost(post.id)}>delete</button>
          </li>
        ))}
      </ul>

      <p>
        <button onClick={() => setPage(page - 1)} disabled={page === 1 || pending}>
          previous
        </button>{" "}
        page {page} <button onClick={() => setPage(page + 1)} disabled={!data?.hasMore || pending}>
          next
        </button>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Auth: login gives a token, the token goes to every protected call
//    401 is an expected answer, not a crash.
// ---------------------------------------------------------------------------
function AuthDemo() {
  const [session, setSession] = useState(null); // { token, user }
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleLogin(formData) {
    setBusy(true);
    setError(null);
    try {
      const next = await login({
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
      });
      setSession(next);
    } catch (caught) {
      setSession(null);
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  }

  async function loadProfile() {
    setError(null);
    try {
      setProfile(await me(session.token)); // 401 when the token is unknown
    } catch (caught) {
      setProfile(null);
      setError(caught.message);
    }
  }

  async function handleLogout() {
    await logout(session.token);
    setSession(null);
    setProfile(null);
  }

  return (
    <div>
      <form action={handleLogin}>
        <input name="email" defaultValue="ada@example.com" placeholder="email" />{" "}
        <input name="password" defaultValue="secret" type="password" placeholder="password" />{" "}
        <button type="submit" disabled={busy}>
          {busy ? "signing in..." : "sign in"}
        </button>
      </form>
      {error ? <p>{error}</p> : null}
      {session ? (
        <p>
          token: {session.token.slice(0, 18)}... <button onClick={loadProfile}>GET /me</button>{" "}
          <button onClick={handleLogout}>log out</button>
          {profile ? ` — profile: ${profile.name} (${profile.role})` : ""}
        </p>
      ) : (
        <p>
          not signed in. Try a wrong email, or a password shorter than 4
          characters: the API answers 401.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Retry: safe for GET, careful for POST
//    Retry only what can succeed on a second try: network errors and 5xx.
//    4xx means the request is wrong, and a retry cannot fix it.
// ---------------------------------------------------------------------------
async function withRetry(call, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await call();
    } catch (error) {
      lastError = error;
      const retryable = !(error instanceof ApiError) || error.status >= 500;
      if (error.name === "AbortError" || !retryable) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300 * attempt)); // backoff
    }
  }
  throw lastError;
}

function RetryDemo() {
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setLog([]);
    // Fail the first two calls, then let the third one pass.
    failNextRequest();
    failNextRequest();
    try {
      const users = await withRetry(() => listUsers(), 3);
      setLog((current) => [...current, `ok after retries: ${users.length} users`]);
    } catch (error) {
      setLog((current) => [...current, `gave up: ${error.message}`]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button onClick={run} disabled={busy}>
        {busy ? "retrying..." : "call with 2 forced failures"}
      </button>
      <pre>{log.join("\n") || "nothing yet"}</pre>
      <p>
        Read the mock again: the two forced failures are consumed by the two
        retries, and the third call succeeds. In production, add a cap and a
        total time budget.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Notes (comments only)
//    - A mock API must be honest: latency, errors, empty results, slow results.
//      A mock that always answers in 0 ms with the full list teaches nothing.
//    - Keep one place for endpoints (mockApi.js), so the swap to fetch is one
//      file, not fifty components (see http.js).
//    - Errors are data: give them status and message, show both.
//    - AbortSignal everywhere. A cancelled request is not an error to show.
//    - Test with the latency at 2000 ms. If the UI feels broken, it is.
// ---------------------------------------------------------------------------

export default function MockBackendLesson() {
  return (
    <div>
      <Playground />
      <hr />
      <PostsBrowser />
      <hr />
      <AuthDemo />
      <hr />
      <RetryDemo />
    </div>
  );
}
