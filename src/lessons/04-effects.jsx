// Lesson 04 — useEffect
//
// Read this file in the editor. The page is only the output.
// Keep the console open: the order of the logs is the lesson.
//
// An effect is for syncing React with something OUTSIDE React:
// the document, a timer, an event listener, localStorage, the network.
// It is not for computing values (render does that) and not for actions the
// user caused (event handlers do that).

import { useEffect, useState } from "react";
import { listUsers, searchUsers, failNextRequest } from "../api/mockApi.js";

// ---------------------------------------------------------------------------
// 1. When does an effect run? Three dependency arrays, three behaviors.
//    React runs the effect AFTER the DOM is updated.
// ---------------------------------------------------------------------------
function EffectTiming() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // No dependency array: after every render. Usually a mistake.
    console.log("A. every render, count =", count);
  });

  useEffect(() => {
    // Empty array: after the first render only (mount).
    console.log("B. mount only");
    return () => console.log("B cleanup: unmount only");
  }, []);

  useEffect(() => {
    // [count]: on mount and every time `count` changes.
    console.log("C. count changed or mount, count =", count);
    return () => console.log("C cleanup: before the next run of C");
  }, [count]);

  return (
    <div>
      <p>count: {count}</p>
      <button onClick={() => setCount(count + 1)}>change count</button>
      <pre>{`useEffect(fn);            // after every render
useEffect(fn, []);        // mount
useEffect(fn, [count]);   // mount + when count changes`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Sync with the document (an external system)
// ---------------------------------------------------------------------------
function DocumentTitle() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const previous = document.title;
    document.title = `Clicks: ${count}`;
    // Cleanup restores what this component changed.
    return () => {
      document.title = previous;
    };
  }, [count]);

  return (
    <p>
      Look at the browser tab. count: {count}{" "}
      <button onClick={() => setCount(count + 1)}>+1</button>
    </p>
  );
}

// ---------------------------------------------------------------------------
// 3. Timers: an interval without cleanup keeps running after unmount
// ---------------------------------------------------------------------------
function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return; // no timer when stopped, no cleanup needed

    const id = setInterval(() => {
      setSeconds((current) => current + 1); // updater: no stale `seconds`
    }, 1000);

    // Runs on unmount AND before the next run of this effect.
    return () => clearInterval(id);
  }, [running]);

  return (
    <div>
      <p>seconds: {seconds}</p>
      <button onClick={() => setRunning(!running)}>
        {running ? "stop" : "start"}
      </button>{" "}
      <button
        onClick={() => {
          setRunning(false);
          setSeconds(0);
        }}
      >
        reset
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Event listeners: always remove them in cleanup
// ---------------------------------------------------------------------------
function LastKey() {
  const [lastKey, setLastKey] = useState("");

  useEffect(() => {
    function onKeyDown(event) {
      setLastKey(event.key);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []); // setLastKey is stable, so no dependency is needed

  return (
    <p>
      last key: {lastKey || "(press a key, then unmount me)"}{" "}
    </p>
  );
}

function ListenerHost() {
  const [visible, setVisible] = useState(true);
  return (
    <div>
      <button onClick={() => setVisible(!visible)}>
        {visible ? "unmount listener" : "mount listener"}
      </button>{" "}
      {visible && <LastKey />}
      <p>After unmount, pressing a key must not log anything in the console.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Fetch on mount. AbortController cancels the request on unmount.
//    StrictMode mounts, unmounts and mounts again in development:
//    you see two requests, and the first one is aborted. That is correct.
// ---------------------------------------------------------------------------
function FetchOnMount() {
  // One state object for one request. status: loading | ready | error.
  const [data, setData] = useState({ status: "loading", users: null, error: null });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    listUsers({ signal: controller.signal })
      .then((rows) => {
        setData({ status: "ready", users: rows, error: null });
      })
      .catch((caught) => {
        if (caught.name === "AbortError") return; // expected on cleanup
        setData({ status: "error", users: null, error: caught.message });
      });

    // Unmount (or StrictMode remount) cancels the pending request.
    return () => controller.abort();
  }, [reloadCount]);

  // Note: no setState("loading") in the effect. The handler below does it.
  // setState synchronously inside an effect causes an extra "cascade" render,
  // and the react-hooks lint rule flags it.
  function reload() {
    failNextRequest(); // the next listUsers() call throws
    setData({ status: "loading", users: null, error: null });
    setReloadCount((current) => current + 1); // the effect runs again
  }

  return (
    <div>
      <p>status: {data.status}</p>
      {data.error && <p>error: {data.error}</p>}
      {data.users && <p>{data.users.length} users loaded</p>}
      <button onClick={reload}>reload, next request fails</button>{" "}
      <button onClick={() => setReloadCount((current) => current + 1)}>
        reload, success
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Race condition: type fast. Responses can arrive out of order.
//    "stale" mode keeps every response, so an old answer can overwrite a new one.
//    "abort" mode cancels the old request, so only the last answer lands.
// ---------------------------------------------------------------------------
function RaceCondition() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState("stale");
  // The result remembers which query it answers.
  const [result, setResult] = useState({ query: "", rows: [], status: "idle" });

  // Derived pending state: no setState in the effect body, no flash of wrong data.
  const status = result.query === query ? result.status : "loading";

  useEffect(() => {
    const controller = new AbortController();

    searchUsers(query, mode === "abort" ? { signal: controller.signal } : {})
      .then((users) => {
        setResult({ query, rows: users, status: "ready" });
        console.log(`[${mode}] answer for "${query}":`, users.length, "users");
      })
      .catch((caught) => {
        if (caught.name === "AbortError") {
          console.log(`[abort] cancelled the request for "${query}"`);
          return;
        }
        setResult({ query, rows: [], status: "error" });
      });

    return () => {
      // Only the abort mode cancels. Without it, the old promise still resolves.
      if (mode === "abort") controller.abort();
    };
  }, [query, mode]);

  const rows = result.rows;

  return (
    <div>
      <p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="type a, then ad, then ada quickly"
        />{" "}
        <label>
          <input
            type="radio"
            checked={mode === "stale"}
            onChange={() => setMode("stale")}
          />{" "}
          no cleanup (stale results)
        </label>{" "}
        <label>
          <input
            type="radio"
            checked={mode === "abort"}
            onChange={() => setMode("abort")}
          />{" "}
          abort on cleanup
        </label>
      </p>
      <p>
        status: {status} — {rows.length} result(s)
      </p>
      <ul>
        {rows.map((user) => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>
      <pre>{`// Alternative to AbortController: an ignore flag
useEffect(() => {
  let ignore = false;
  searchUsers(query).then((users) => {
    if (!ignore) setRows(users);
  });
  return () => { ignore = true; };
}, [query]);`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Persist to localStorage: read with a lazy initializer, write in an effect
// ---------------------------------------------------------------------------
function PersistedName() {
  const [name, setName] = useState(() => localStorage.getItem("lesson04-name") ?? "");

  useEffect(() => {
    localStorage.setItem("lesson04-name", name);
  }, [name]);

  return (
    <p>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="type, then reload the page"
      />
    </p>
  );
}

// ---------------------------------------------------------------------------
// 8. Do not use an effect for derived data
// ---------------------------------------------------------------------------
function NotAnEffect() {
  const [users, setUsers] = useState([
    { id: 1, name: "Ada", active: true },
    { id: 2, name: "Grace", active: false },
    { id: 3, name: "Linus", active: true },
  ]);

  // Wrong:
  //   const [active, setActive] = useState([]);
  //   useEffect(() => setActive(users.filter(u => u.active)), [users]);
  //   -> one extra render, and a window where the two lists disagree.
  //
  // Right:
  const active = users.filter((user) => user.active);

  return (
    <div>
      <p>
        {active.length} active of {users.length}{" "}
        <button
          onClick={() =>
            setUsers((current) =>
              current.map((user) => ({ ...user, active: !user.active }))
            )
          }
        >
          toggle all
        </button>
      </p>
      <ul>
        {active.map((user) => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. Dependency identity trap
//    A new object, array or function on every render is a new dependency.
// ---------------------------------------------------------------------------
function DepsIdentity() {
  const [query, setQuery] = useState("");

  // Wrong: the options object is new on every render, so the effect runs every
  // render. If it calls setState you get an endless loop.
  //   useEffect(() => { fetchIt({ q: query }); }, [{ q: query }]);
  //
  // Right: depend on primitives, or memoize the object (lesson 10).
  useEffect(() => {
    console.log("query changed:", query);
  }, [query]);

  return (
    <p>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="one log per keystroke"
      />
    </p>
  );
}

// ---------------------------------------------------------------------------
// 10. Not for user events
//    A click is handled in the click handler. An effect with a "didClick" flag
//    is a common beginner bug.
// ---------------------------------------------------------------------------
function NotForEvents() {
  const [saved, setSaved] = useState(0);

  // Wrong:
  //   const [clicked, setClicked] = useState(false);
  //   useEffect(() => { if (clicked) { save(); setClicked(false); } }, [clicked]);
  //
  // Right: do the work where the event happens.
  function save() {
    setSaved((current) => current + 1);
  }

  return (
    <p>
      saved {saved} time(s) <button onClick={save}>save</button>
    </p>
  );
}

// ---------------------------------------------------------------------------
// Effect checklist (comments only)
//   1. Is this really a sync with the outside world? If not, do not use an effect.
//   2. Does it return a cleanup that undoes everything?
//   3. Are the dependencies every reactive value read inside?
//   4. Can two runs overlap? Then abort or ignore the old one.
// ---------------------------------------------------------------------------

export default function EffectsLesson() {
  return (
    <div>
      <EffectTiming />
      <hr />
      <DocumentTitle />
      <hr />
      <Stopwatch />
      <hr />
      <ListenerHost />
      <hr />
      <FetchOnMount />
      <hr />
      <RaceCondition />
      <hr />
      <PersistedName />
      <hr />
      <NotAnEffect />
      <hr />
      <DepsIdentity />
      <hr />
      <NotForEvents />
    </div>
  );
}
