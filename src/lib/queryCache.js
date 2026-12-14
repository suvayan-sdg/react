// A small query cache. Not a library, a study piece: it shows what a data
// library does for you.
//
// What it adds over "useEffect + fetch in every component":
//   - one shared cache, keyed by a string
//   - one request for the same key, even with 5 components asking at once
//   - cached data is reused on mount while it is fresh (staleTime)
//   - invalidate(key) marks data old, and the mounted components refetch
//   - the store lives outside React, and useSyncExternalStore subscribes to it
//
// What it does NOT do: retries, refetch on focus, pagination helpers,
// mutations, garbage collection, server rendering. A real library does.

import { useCallback, useEffect, useSyncExternalStore } from "react";

const cache = new Map();

export const cacheStats = {
  requests: 0,
  size: () => cache.size,
};

function createEntry(key) {
  const entry = {
    key,
    status: "idle", // idle | loading | error | success
    data: undefined,
    error: null,
    updatedAt: 0,
    promise: null,
    listeners: new Set(),
    snapshot: null,
  };
  entry.snapshot = makeSnapshot(entry);
  cache.set(key, entry);
  return entry;
}

function makeSnapshot(entry) {
  return {
    status: entry.status,
    data: entry.data,
    error: entry.error,
    updatedAt: entry.updatedAt,
  };
}

function notify(entry) {
  // A new snapshot object: useSyncExternalStore needs a value that changes
  // when the data changes, and stays identical when it does not.
  entry.snapshot = makeSnapshot(entry);
  for (const listener of entry.listeners) listener();
}

function run(entry, fetcher) {
  entry.status = "loading";
  entry.error = null;
  notify(entry);

  cacheStats.requests += 1;
  entry.promise = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      entry.status = "success";
      entry.data = data;
      entry.updatedAt = Date.now();
    })
    .catch((error) => {
      if (error.name === "AbortError") {
        entry.status = "idle"; // cancelled is not an error
        return;
      }
      entry.status = "error";
      entry.error = error;
    })
    .finally(() => {
      entry.promise = null;
      notify(entry);
    });
}

// Mark keys as old. Mounted components refetch on the next render pass.
export function invalidate(keyOrKeys) {
  const keys = Array.isArray(keyOrKeys) ? keyOrKeys : [keyOrKeys];
  keys.forEach((key) => {
    const entry = cache.get(key);
    if (!entry) return;
    entry.status = "idle";
    entry.updatedAt = 0;
    notify(entry);
  });
}

// Drop data completely (next mount fetches again).
export function removeQuery(key) {
  cache.delete(key);
}

export function readQuery(key) {
  return cache.get(key)?.snapshot ?? null;
}

export function useQuery(key, fetcher, { staleTime = 30_000, enabled = true } = {}) {
  const entry = enabled ? cache.get(key) ?? createEntry(key) : null;

  const subscribe = useCallback(
    (onStoreChange) => {
      if (!entry) return () => {};
      entry.listeners.add(onStoreChange);
      return () => entry.listeners.delete(onStoreChange);
    },
    [entry]
  );

  const getSnapshot = useCallback(() => entry?.snapshot ?? null, [entry]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!entry || entry.promise) return;

    const fresh =
      entry.status === "success" && Date.now() - entry.updatedAt < staleTime;
    if (fresh) return;
    if (entry.status === "error") return; // do not loop on a failed request

    run(entry, fetcher);
  }, [entry, fetcher, staleTime, snapshot?.status]);

  const refetch = useCallback(() => {
    if (entry && !entry.promise) run(entry, fetcher);
  }, [entry, fetcher]);

  return {
    status: snapshot?.status ?? "idle",
    data: snapshot?.data,
    error: snapshot?.error,
    isPending: snapshot?.status === "loading",
    updatedAt: snapshot?.updatedAt ?? 0,
    refetch,
  };
}
