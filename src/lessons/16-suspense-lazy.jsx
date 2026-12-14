// Lesson 16 — lazy, Suspense, code splitting
//
// Read this file in the editor. The page is only the output.
// Open the Network panel: the lazy chunks arrive only when you ask for them.
//
// lazy(() => import(...))   one component, loaded on demand
// <Suspense fallback={...}> shows the fallback while a child "suspends"
// useTransition             keeps the old screen visible during a lazy load
// use(promise)              suspends on data, with the same fallback

import {
  Component,
  Suspense,
  lazy,
  startTransition,
  use,
  useState,
  useTransition,
} from "react";

// The delay is fake: real code would just be the import(). It makes the
// fallback visible on a fast local server.
function slow(modulePromise, ms = 900) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(modulePromise), ms);
  }).then(() => modulePromise);
}

// Default export: the normal lazy case.
const HeavyReport = lazy(() =>
  slow(import("../features/heavy-report.jsx"))
);

// Named export: map it to `default` for React.
const HeavySettings = lazy(() =>
  slow(
    import("../features/heavy-settings.jsx").then((module) => ({
      default: module.SettingsPanel,
    }))
  )
);

// A module that always fails to load, to show the error boundary path.
const BrokenPanel = lazy(
  () =>
    new Promise((resolve, reject) => {
      setTimeout(() => reject(new Error("chunk failed to load (404)")), 700);
    })
);

// ---------------------------------------------------------------------------
// 1. The basic pair: lazy + Suspense
// ---------------------------------------------------------------------------
function LazyBasic() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setOpen(!open)}>{open ? "hide" : "load"} the report</button>
      {open && (
        <Suspense fallback={<p>loading the report chunk...</p>}>
          <HeavyReport />
        </Suspense>
      )}
      <p>
        Close and open again: the chunk is cached, so no second loading. The same
        panel can be wrapped in an error boundary for the failure case.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. A tiny "router": one lazy component per route
// ---------------------------------------------------------------------------
const routes = {
  home: null, // the current screen, already loaded
  report: HeavyReport,
  settings: HeavySettings,
};

function RouteDemo() {
  const [route, setRoute] = useState("home");

  const Screen = routes[route];

  return (
    <div>
      <p>
        {Object.keys(routes).map((name) => (
          <button key={name} onClick={() => setRoute(name)} disabled={name === route}>
            {name}
          </button>
        ))}
      </p>
      {route === "home" ? (
        <p>home screen, in the main bundle</p>
      ) : (
        <Suspense fallback={<p>loading "{route}" chunk...</p>}>
          <Screen />
        </Suspense>
      )}
      <p>
        First visit to a route shows the fallback. Later visits are instant. A
        router does exactly this, plus the URL.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. startTransition: do not flash the fallback over an existing screen
//    In React 19 a transition can be async, and it marks stale UI.
// ---------------------------------------------------------------------------
function TransitionDemo() {
  const [route, setRoute] = useState("home");
  const [isPending, startTransition] = useTransition();
  const Screen = routes[route];

  function go(next) {
    startTransition(() => {
      setRoute(next); // the old screen stays until the new chunk is ready
    });
  }

  return (
    <div>
      <p>
        {Object.keys(routes).map((name) => (
          <button key={name} onClick={() => go(name)} disabled={name === route}>
            {name}
          </button>
        ))}{" "}
        {isPending ? "(loading in the background...)" : ""}
      </p>
      <Suspense fallback={<p>first load only: this fallback appears once</p>}>
        {route === "home" ? <p>home screen</p> : <Screen />}
      </Suspense>
      <pre>{`startTransition(() => setRoute("report"));
// the current screen stays, isPending becomes true,
// the new screen appears when its chunk is ready`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Preload on hover: the chunk is ready before the click
// ---------------------------------------------------------------------------
const preloadReport = () => import("../features/heavy-report.jsx");

function PreloadDemo() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        onMouseEnter={preloadReport}
        onFocus={preloadReport}
        onClick={() => setOpen(true)}
      >
        hover me, then click
      </button>
      {open && (
        <Suspense fallback={<p>loading...</p>}>
          <HeavyReport />
        </Suspense>
      )}
      <p>
        The same import() function, called early. No extra API: the browser and
        Vite cache the module. Real apps preload on hover, on idle, or after the
        first paint.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. An error boundary around a lazy component
//    A chunk that fails to load throws during render, so a boundary catches it.
// ---------------------------------------------------------------------------
class LoadBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div>
          <p>could not load this panel: {this.state.error.message}</p>
          <button onClick={() => window.location.reload()}>reload the page</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function BrokenChunkDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>load a broken chunk</button>
      {open && (
        <LoadBoundary>
          <Suspense fallback={<p>loading...</p>}>
            <BrokenPanel />
          </Suspense>
        </LoadBoundary>
      )}
      <p>
        A rejected import is a render error, so the boundary catches it. Without
        one, the whole app goes blank.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. use(promise): suspend on data with the same fallback
//    The promise must be cached per key, or every render starts a new request.
// ---------------------------------------------------------------------------
const promiseCache = new Map();

function loadNumber(key) {
  if (!promiseCache.has(key)) {
    promiseCache.set(
      key,
      new Promise((resolve) =>
        setTimeout(() => resolve(`value for "${key}" after 1 s`), 1000)
      )
    );
  }
  return promiseCache.get(key);
}

function NumberReader({ resourceKey }) {
  const value = use(loadNumber(resourceKey)); // suspends while pending
  return <p>{value}</p>;
}

function UsePromiseDemo() {
  const [resourceKey, setResourceKey] = useState("alpha");
  return (
    <div>
      <p>
        <button onClick={() => setResourceKey("alpha")}>alpha</button>{" "}
        <button onClick={() => setResourceKey("beta")}>beta</button>
      </p>
      <Suspense fallback={<p>reading...</p>}>
        <NumberReader resourceKey={resourceKey} />
      </Suspense>
      <p>
        Switch keys: a new promise per key, so the fallback appears once per key.
        Switch back: the cached promise resolves at once, no fallback.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. startTransition outside components
// ---------------------------------------------------------------------------
function GlobalTransition() {
  const [big, setBig] = useState(0);
  const [slowValue, setSlowValue] = useState(0);

  return (
    <div>
      <p>
        urgent: {big} | slow: {slowValue}{" "}
        <button
          onClick={() => {
            setBig((current) => current + 1);
            // Marked low priority from anywhere: third-party callbacks, stores.
            startTransition(() => setSlowValue((current) => current + 1));
          }}
        >
          update both
        </button>
      </p>
      <pre>{`import { startTransition } from "react";
startTransition(() => setFilter(value));`}</pre>
      <p>
        The urgent state renders first. The transition render can be interrupted
        by the next click.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Notes (comments only)
//    - Split at route and at big optional features (editors, charts, modals).
//      Do not split every small component: more chunks means more requests.
//    - The fallback must not jump the layout. Use a skeleton of the same size.
//    - Put Suspense close to the part that suspends: a page-wide fallback on a
//      small widget loses the rest of the screen.
//    - React.lazy needs a default export, or the .then() mapping shown above.
//    - Data "suspending" without a framework means you own the promise cache
//      (see the demo) and the invalidation. A data library or a framework's
//      loader does it for you.
//    - In React 19, a transition can be async: startTransition(async () => {}).
// ---------------------------------------------------------------------------

export default function SuspenseLazyLesson() {
  return (
    <div>
      <LazyBasic />
      <hr />
      <RouteDemo />
      <hr />
      <TransitionDemo />
      <hr />
      <PreloadDemo />
      <hr />
      <BrokenChunkDemo />
      <hr />
      <UsePromiseDemo />
      <hr />
      <GlobalTransition />
    </div>
  );
}
