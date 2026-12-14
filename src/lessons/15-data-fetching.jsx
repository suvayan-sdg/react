// Lesson 15 — Data fetching
//
// Read this file in the editor, then read src/lib/queryCache.js.
// The page is only the output.
//
// The problem with a fetch inside useEffect in every component:
//   1. two components that need the same data make two requests
//   2. unmount + mount again makes a third
//   3. every write leaves old data on screen unless you remember to refetch
//   4. loading and error state are written by hand each time
// A cache fixes 1-3. A library (TanStack Query, SWR) fixes them and adds more.

import { useCallback, useEffect, useState } from "react";
import { createPost, getUser, listPosts } from "../api/mockApi.js";
import { cacheStats, invalidate, readQuery, useQuery } from "../lib/queryCache.js";

const POSTS_KEY = "posts:page1";

// ---------------------------------------------------------------------------
// 1. Two components, one key, one request
// ---------------------------------------------------------------------------
function PostList() {
  // The fetcher must be stable: useCallback with real dependencies.
  const fetcher = useCallback(() => listPosts({ page: 1, limit: 5 }), []);
  const { status, data, error, isPending, refetch } = useQuery(POSTS_KEY, fetcher, {
    staleTime: 10_000,
  });

  return (
    <div>
      <p>
        PostList — {status} {isPending ? "(first load)" : ""}{" "}
        <button onClick={refetch} disabled={isPending}>
          refetch
        </button>
      </p>
      {error ? <p>{error.message}</p> : null}
      <ul>
        {(data?.items ?? []).map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
    </div>
  );
}

function PostCounter() {
  // Same key: this component shares the same entry, no second request.
  const fetcher = useCallback(() => listPosts({ page: 1, limit: 5 }), []);
  const { status, data } = useQuery(POSTS_KEY, fetcher, { staleTime: 10_000 });

  return (
    <p>
      PostCounter — {status}, total from the cache: {data?.total ?? "?"}
    </p>
  );
}

function SharedDemo() {
  return (
    <div>
      <PostList />
      <PostCounter />
      <p>cache requests: {cacheStats.requests} (both components, one call)</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Leave the screen and come back: fresh cache means no request
// ---------------------------------------------------------------------------
function CachedScreen() {
  const fetcher = useCallback(() => getUser(2), []);
  const { status, data } = useQuery("user:2", fetcher, { staleTime: 15_000 });
  return (
    <p>
      user screen — {status} {data ? `: ${data.name} (${data.role})` : ""}
    </p>
  );
}

function CacheAcrossMounts() {
  const [visible, setVisible] = useState(true);

  return (
    <div>
      <button onClick={() => setVisible(!visible)}>
        {visible ? "leave the screen" : "go back"}
      </button>
      <p>requests so far: {cacheStats.requests}</p>
      {visible ? <CachedScreen /> : <p>(screen unmounted)</p>}
      <p>
        Leave and come back: no new request while the data is younger than
        staleTime. Change 15_000 to 0 and it fetches every time.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. A write invalidates a read
//    The mutation does not return the new list. It says "this key is old".
// ---------------------------------------------------------------------------
function CreatePostAndInvalidate() {
  const fetcher = useCallback(() => listPosts({ page: 1, limit: 5 }), []);
  const { status, data } = useQuery(POSTS_KEY, fetcher, { staleTime: 10_000 });
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      await createPost({ title, body: "made with the cache lesson" });
      setTitle("");
      invalidate(POSTS_KEY); // mounted readers refetch
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={submit}>
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="new post title" />{" "}
        <button type="submit" disabled={busy}>
          create
        </button>
      </form>
      <p>list status: {status}</p>
      <ul>
        {(data?.items ?? []).map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. The plain version, for comparison. Same request count? No cache, so no.
// ---------------------------------------------------------------------------
function PlainFetch() {
  const [state, setState] = useState({ status: "loading", data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    listPosts({ page: 1, limit: 3, signal: controller.signal })
      .then((data) => setState({ status: "ready", data, error: null }))
      .catch((error) => {
        if (error.name === "AbortError") return;
        setState({ status: "error", data: null, error });
      });
    return () => controller.abort();
  }, []);

  return (
    <p>
      plain fetch: {state.status}
      {state.data ? `, ${state.data.items.length} rows` : ""}
      {state.error ? `, ${state.error.message}` : ""}
    </p>
  );
}

// ---------------------------------------------------------------------------
// 5. Old data on screen while the new data loads
//    Keep the previous result and show it with a "stale" mark. A blank screen
//    on every keystroke is worse than slightly old data.
// ---------------------------------------------------------------------------
function useSearchPosts(query, previousKey) {
  const fetcher = useCallback(
    () => listPosts({ page: 1, limit: 5, search: query }),
    [query]
  );
  const result = useQuery(`posts:search:${query}`, fetcher, { staleTime: 5_000 });

  // The cache still holds the previous answer. Read it: no state copy, no effect.
  const cachedPrevious = readQuery(previousKey)?.data ?? null;

  return { ...result, shown: result.data ?? cachedPrevious };
}

function StaleWhileLoading() {
  const [query, setQuery] = useState("post");
  // The key the user just left, captured in the change handler.
  const [previousKey, setPreviousKey] = useState("posts:search:post");
  const { shown, isPending, status } = useSearchPosts(query, previousKey);

  return (
    <div>
      <input
        value={query}
        onChange={(event) => {
          setPreviousKey(`posts:search:${query}`);
          setQuery(event.target.value);
        }}
        placeholder="search"
      />
      <p>
        {status} {isPending ? "(showing the previous cached result)" : ""}
      </p>
      <ul>
        {(shown?.items ?? []).map((post) => (
          <li key={post.id}>{post.title}</li>
        ))}
      </ul>
      <p>
        This is how a good search feels: the list never flashes empty. Data
        libraries call this keepPreviousData / placeholderData.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Notes (comments only)
//    - A cache key must contain everything the response depends on:
//      page, filters, search, user id. A missing part gives wrong data.
//    - staleTime short = fresher, more requests. Long = faster, older data.
//    - For production, use TanStack Query or SWR. They add retries, refetch on
//      window focus, mutations with rollback, infinite queries, devtools and
//      garbage collection. This file is the explanation, not the replacement.
//    - Fetch in a route-level loader or a server component when the framework
//      offers it: no client waterfall, data ready on first paint.
//    - Never fetch in render. Never store the same server data in two places.
// ---------------------------------------------------------------------------

export default function DataFetchingLesson() {
  return (
    <div>
      <SharedDemo />
      <hr />
      <CacheAcrossMounts />
      <hr />
      <CreatePostAndInvalidate />
      <hr />
      <PlainFetch />
      <hr />
      <StaleWhileLoading />
    </div>
  );
}
