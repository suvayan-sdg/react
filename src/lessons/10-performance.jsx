// Lesson 10 — Performance
//
// Read this file in the editor. The page is only the output.
// Open the console: every component here logs its renders.
//
// Facts to start with:
//   - a render is not a DOM update. React renders, compares, then writes only
//     the differences.
//   - when a parent renders, every child renders too, unless React can skip it.
//   - memo, useMemo and useCallback only save render WORK. Measure before you add
//     them; they cost memory and code.

import { Profiler, memo, useCallback, useDeferredValue, useMemo, useState } from "react";

// ---------------------------------------------------------------------------
// 1. A parent render re-renders every child, even with the same props
// ---------------------------------------------------------------------------
function SlowChild({ label }) {
  console.log("render SlowChild", label);
  return <p>{label} (watch the console: I render on every parent render)</p>;
}

function NoMemo() {
  const [count, setCount] = useState(0);
  console.log("render NoMemo");
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>parent count {count}</button>
      <SlowChild label="plain child" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. memo: skip the render when the props are shallow-equal
//    Shallow means Object.is on each prop. A new object or arrow function is a
//    new prop every time, so memo alone does nothing there.
// ---------------------------------------------------------------------------
const MemoSlowChild = memo(function MemoSlowChild({ label, onSelect }) {
  console.log("render MemoSlowChild", label);
  return (
    <p>
      {label}{" "}
      <button onClick={onSelect}>select</button>
    </p>
  );
});

function WithMemo() {
  const [count, setCount] = useState(0);
  const [selected, setSelected] = useState(0);
  console.log("render WithMemo");

  return (
    <div>
      <button onClick={() => setCount(count + 1)}>parent count {count}</button>
      <p>selected: {selected}</p>

      {/* New arrow function on every render: memo compares props, sees a new
          onSelect, and renders anyway. */}
      <MemoSlowChild label="new arrow each render" onSelect={() => setSelected(1)} />

      {/* useCallback keeps the same function while deps do not change. */}
      <StableChild label="stable callback" onSelect={useCallback(() => setSelected(2), [])} />
    </div>
  );
}

const StableChild = memo(function StableChild({ label, onSelect }) {
  console.log("render StableChild", label);
  return (
    <p>
      {label}{" "}
      <button onClick={onSelect}>select</button>
    </p>
  );
});

// ---------------------------------------------------------------------------
// 3. useMemo: keep the result of a computation between renders
//    Two reasons to use it: the work is really expensive, or the identity of
//    the value matters (a prop to a memo child, a context value, effect deps).
// ---------------------------------------------------------------------------
function expensiveSum(limit) {
  let total = 0;
  for (let i = 0; i < limit; i += 1) total += Math.sqrt(i);
  return total;
}

// Do not time work inside render: performance.now() is impure, and React may
// render a component twice or throw a render away. Measure with <Profiler>.
function MemoizedValue({ tick, onTick }) {
  const value = useMemo(() => expensiveSum(1500000), []);
  return (
    <div>
      <p>memoized: sum {value.toFixed(2)}</p>
      <button onClick={onTick}>re-render ({tick})</button>
    </div>
  );
}

function UnmemoizedValue({ tick, onTick }) {
  const value = expensiveSum(1500000); // runs on every render
  return (
    <div>
      <p>not memoized: sum {value.toFixed(2)}</p>
      <button onClick={onTick}>re-render ({tick})</button>
    </div>
  );
}

function ExpensiveValue() {
  const [tick, setTick] = useState(0);
  const [memoized, setMemoized] = useState(true);
  const onTick = useCallback(() => setTick((current) => current + 1), []);

  // Two components instead of a conditional hook: hooks must never be conditional.
  return (
    <div>
      <Profiler
        id="expensive-value"
        onRender={(id, phase, actualDuration) =>
          console.log(`[Profiler] ${id} ${phase}: ${actualDuration.toFixed(1)} ms`)
        }
      >
        {memoized ? (
          <MemoizedValue tick={tick} onTick={onTick} />
        ) : (
          <UnmemoizedValue tick={tick} onTick={onTick} />
        )}
      </Profiler>
      <button onClick={() => setMemoized(!memoized)}>
        switch to {memoized ? "not memoized" : "memoized"}
      </button>
      <p>
        Press re-render and read the Profiler line in the console. With useMemo
        the commit is near 0 ms; without it the loop runs on every render.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. React.memo with your own comparison function
//    Return true to skip the render. Use it when a prop is an object that is
//    always new but equal by value.
// ---------------------------------------------------------------------------
const Row = memo(
  function Row({ user }) {
    console.log("render Row", user.name);
    return (
      <li>
        {user.name} ({user.role})
      </li>
    );
  },
  (previous, next) => previous.user.id === next.user.id && previous.user.role === next.user.role
);

function CustomCompare() {
  const [tick, setTick] = useState(0);
  const users = [
    { id: 1, name: "Ada", role: "admin" },
    { id: 2, name: "Grace", role: "editor" },
  ];

  return (
    <div>
      <button onClick={() => setTick(tick + 1)}>parent render {tick}</button>
      <ul>
        {users.map((user) => (
          // The object is new each render, but the compare function says "equal".
          <Row key={user.id} user={user} />
        ))}
      </ul>
      <p>
        The console stays quiet on each parent render, because the objects are
        equal by the fields the row really shows.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Composition instead of memo: pass the slow part as children
//    `children` is an element created by the outer component, so its identity
//    does not change when this component's own state changes.
// ---------------------------------------------------------------------------
function Panel({ children }) {
  const [open, setOpen] = useState(false);
  console.log("render Panel");
  return (
    <div>
      <button onClick={() => setOpen(!open)}>{open ? "hide" : "show"} panel</button>
      {open && <div>{children}</div>}
    </div>
  );
}

function ChildrenTrick() {
  console.log("render ChildrenTrick");
  return (
    <Panel>
      <SlowChild label="child of Panel" />
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 6. Keep typing smooth: useDeferredValue
//    The input updates at once. The expensive list uses the old value while
//    React prepares the new render.
// ---------------------------------------------------------------------------
const bigList = Array.from({ length: 2000 }, (_, index) => `item ${index + 1}`);

function DeferredSearch() {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const stale = query !== deferredQuery;

  const filtered = useMemo(
    () =>
      bigList.filter((item) =>
        item.toLowerCase().includes(deferredQuery.trim().toLowerCase())
      ),
    [deferredQuery]
  );

  return (
    <div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="type fast"
      />
      <p>
        {filtered.length} match(es) {stale ? "(updating, showing the old list)" : ""}
      </p>
      <ul>
        {filtered.slice(0, 5).map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Measure with the Profiler API. React DevTools has the same data.
// ---------------------------------------------------------------------------
function ProfilerDemo() {
  const [count, setCount] = useState(0);
  const [last, setLast] = useState(null);

  return (
    <div>
      <Profiler
        id="profiler-demo"
        onRender={(id, phase, actualDuration) => {
          // Called after React commits. Log only; no setState here.
          console.log(`[Profiler] ${id} ${phase} ${actualDuration.toFixed(1)} ms`);
        }}
      >
        <p>
          count: {count}
          {last ? ` — last commit: ${last.phase} in ${last.ms} ms` : ""}
          <button
            onClick={() => {
              setCount(count + 1);
              console.log("open the Profiler tab in React DevTools for the graph");
            }}
          >
            +1
          </button>
        </p>
        <button
          onClick={() => {
            const started = performance.now();
            expensiveSum(300000);
            const ms = performance.now() - started;
            setLast({ phase: "manual work", ms: ms.toFixed(1) });
          }}
        >
          time a manual block
        </button>
      </Profiler>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Checklist before any optimization (comments only)
//    1. Measure: React DevTools Profiler, or performance.now() around the work.
//    2. Fix the cause: state too high in the tree, a new object prop, a list
//       without keys, a huge list without virtualization.
//    3. Then try memo / useMemo / useCallback on the one component that shows up.
//    4. Do not memo a component whose props change on every render anyway.
//    5. A stable function matters only when someone compares it: a memo child,
//       an effect dependency, a context value.
// ---------------------------------------------------------------------------

export default function PerformanceLesson() {
  return (
    <div>
      <NoMemo />
      <hr />
      <WithMemo />
      <hr />
      <ExpensiveValue />
      <hr />
      <CustomCompare />
      <hr />
      <ChildrenTrick />
      <hr />
      <DeferredSearch />
      <hr />
      <ProfilerDemo />
    </div>
  );
}
