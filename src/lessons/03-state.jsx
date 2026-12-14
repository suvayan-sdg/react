// Lesson 03 — useState in depth
//
// Read this file in the editor. The page is only the output.
// Open the browser console while you press the buttons.
// Key idea: a state value is a snapshot of ONE render. It never changes in place.

import { useState } from "react";

// What counts as a state:
//   - data that the component itself owns and shows
//   - data that must survive a re-render
// What does NOT belong in state:
//   - values you can compute from props or other state (derive them)
//   - values that never change (use a module constant)
//   - DOM input values you never read (leave them uncontrolled)

// ---------------------------------------------------------------------------
// 1. Snapshot: setState asks for a render, it does not change the variable
// ---------------------------------------------------------------------------
function Snapshot() {
  const [count, setCount] = useState(0);

  function plusThreeWrong() {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
    // All three lines read the same `count` (this render's value, 0).
    // React queues 0+1, 0+1, 0+1. Result: 1.
  }

  function plusThreeRight() {
    setCount((current) => current + 1);
    setCount((current) => current + 1);
    setCount((current) => current + 1);
    // Updater functions run in order, each one gets the pending value. Result: +3.
  }

  return (
    <div>
      <p>count: {count}</p>
      <button onClick={plusThreeWrong}>+3 the wrong way (gives +1)</button>{" "}
      <button onClick={plusThreeRight}>+3 the right way</button>{" "}
      <button
        onClick={() => {
          setCount(count + 1);
          console.log("after setCount(count + 1), count is:", count); // old value
          console.log("the value you asked for:", count + 1);
        }}
      >
        proof: setCount does not change count
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Batching: React groups the setState calls of one event into one render
// ---------------------------------------------------------------------------
function Batching() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);

  // Watch the console: one press of the first button logs one render.
  console.log("render with a =", a, "and b =", b);

  return (
    <div>
      <p>
        a = {a}, b = {b}
      </p>
      <button
        onClick={() => {
          setA(a + 1);
          setB(b + 1);
        }}
      >
        two setState calls, one render
      </button>{" "}
      <button
        onClick={() => {
          setA(a + 1);
          // Outside the event handler React does not batch with the first call:
          // this timeout uses the `b` of THIS render, which may be stale.
          setTimeout(() => setB(b + 1), 0);
        }}
      >
        one now, one in a timeout
      </button>{" "}
      <button
        onClick={() => {
          // The safe version of the timeout example:
          setTimeout(() => setB((current) => current + 1), 0);
        }}
      >
        timeout with an updater
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Objects in state: make a new object, do not edit the old one
//    React compares references. The same reference means "nothing changed".
// ---------------------------------------------------------------------------
function ObjectState() {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    address: { city: "" },
  });

  // Wrong (React sees the same object and skips the render):
  //   profile.name = value;
  //   setProfile(profile);
  //
  // Wrong (works most of the time, but loses updates when two changes happen
  // in one event, because `profile` is stale):
  //   setProfile({ ...profile, name: value });
  //
  // Right: functional update, copy every level you change.

  const setName = (name) =>
    setProfile((current) => ({ ...current, name }));

  const setEmail = (email) =>
    setProfile((current) => ({ ...current, email }));

  const setCity = (city) =>
    setProfile((current) => ({
      ...current,
      address: { ...current.address, city }, // one copy per nested level
    }));

  const reset = () =>
    setProfile({ name: "", email: "", address: { city: "" } });

  return (
    <div>
      <p>
        <input
          value={profile.name}
          onChange={(event) => setName(event.target.value)}
          placeholder="name"
        />{" "}
        <input
          value={profile.email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="email"
        />{" "}
        <input
          value={profile.address.city}
          onChange={(event) => setCity(event.target.value)}
          placeholder="city"
        />
      </p>
      <pre>{JSON.stringify(profile, null, 2)}</pre>
      <button onClick={setName.bind(null, "Ada")}>
        setName("Ada") in one event
      </button>{" "}
      <button
        onClick={() => {
          // Two updates in one event: both read the same `profile` if you do not
          // use the updater form. With updaters, both changes survive.
          setName("Grace");
          setCity("Arlington");
        }}
      >
        two updates in one event
      </button>{" "}
      <button onClick={reset}>reset</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Arrays in state: every change returns a NEW array
// ---------------------------------------------------------------------------
let todoSeq = 3;

function ArrayState() {
  const [todos, setTodos] = useState([
    { id: 1, text: "read the docs", done: false },
    { id: 2, text: "write the demo", done: true },
  ]);
  const [draft, setDraft] = useState("");

  // Wrong, all of these: they edit the same array, so React skips the render.
  //   todos.push(item); setTodos(todos);
  //   todos.splice(index, 1); setTodos(todos);
  //   todos.sort(); setTodos(todos);

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    setTodos((current) => [...current, { id: todoSeq++, text, done: false }]);
    setDraft("");
  };

  const toggle = (id) =>
    setTodos((current) =>
      current.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done } : todo
      )
    );

  const remove = (id) =>
    setTodos((current) => current.filter((todo) => todo.id !== id));

  const removeDone = () =>
    setTodos((current) => current.filter((todo) => !todo.done));

  const sortByText = () =>
    setTodos((current) => [...current].sort((x, y) => x.text.localeCompare(y.text)));

  return (
    <div>
      <p>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="new todo"
        />{" "}
        <button onClick={add}>add</button>{" "}
        <button onClick={sortByText}>sort (copy first)</button>{" "}
        <button onClick={removeDone}>remove done</button>
      </p>
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>
            <label>
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => toggle(todo.id)}
              />{" "}
              {todo.done ? <s>{todo.text}</s> : todo.text}
            </label>{" "}
            <button onClick={() => remove(todo.id)}>x</button>
          </li>
        ))}
      </ul>
      <p>
        left: {todos.filter((todo) => !todo.done).length} / total: {todos.length}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Lazy initial state: pass a function, not a call
// ---------------------------------------------------------------------------
let buildCount = 0;

function buildExpensiveRows() {
  buildCount += 1;
  console.log("buildExpensiveRows ran", buildCount, "time(s)");
  return Array.from({ length: 5 }, (_, index) => `row ${index + 1}`);
}

function LazyInit() {
  // Wrong: the function runs on EVERY render, then React throws the value away.
  // const [rows] = useState(buildExpensiveRows());
  //
  // Right: React calls it only for the first render of this component.
  const [rows] = useState(buildExpensiveRows);
  const [tick, setTick] = useState(0);

  return (
    <div>
      <p>
        rows: {rows.join(", ")} — tick: {tick}
      </p>
      <button onClick={() => setTick(tick + 1)}>
        re-render (check the console: 1 build only)
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. useState with a function value
// ---------------------------------------------------------------------------
function FunctionValue() {
  // useState(fn) treats fn as the initializer. It never stores fn.
  const [value] = useState(() => "initializer");

  // To store a function, wrap it:
  const [callback] = useState(() => () => "stored function");
  const [other, setOther] = useState(() => () => "second function");

  return (
    <div>
      <p>value: {value}</p>
      <p>callback(): {callback()}</p>
      <p>
        other(): {other()}{" "}
        <button onClick={() => setOther(() => () => "second function (new)")}>
          set to the same output
        </button>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Do not store derived values
// ---------------------------------------------------------------------------
function Derived() {
  const [items, setItems] = useState([
    { id: 1, price: 90, qty: 1 },
    { id: 2, price: 40, qty: 2 },
  ]);

  // Wrong: a second copy of the truth, kept in sync by hand or by an effect.
  //   const [total, setTotal] = useState(0);
  //   useEffect(() => setTotal(items.reduce(...)), [items]);
  //
  // Right: compute it during render. It is always correct and costs nothing.
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div>
      <p>
        {count} item(s), total ${total}
      </p>
      <button
        onClick={() =>
          setItems((current) =>
            current.map((item) =>
              item.id === 1 ? { ...item, qty: item.qty + 1 } : item
            )
          )
        }
      >
        qty + 1 on item 1
      </button>
      <pre>{`const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Same value, no re-render (Object.is comparison)
// ---------------------------------------------------------------------------
function SameValue() {
  const [color, setColor] = useState("red");
  const [copy, setCopy] = useState({ ok: true });

  console.log("SameValue render, color =", color);

  return (
    <div>
      <p>color: {color}</p>
      <button onClick={() => setColor("red")}>
        setColor("red") — same value, no render
      </button>{" "}
      <button onClick={() => setColor("blue")}>setColor("blue")</button>{" "}
      <button onClick={() => setCopy({ ok: true })}>
        setCopy(new object) — new reference, render
      </button>
      <p>copy.ok: {String(copy.ok)}</p>
      <p>
        Note: this is why "same content, new object" re-renders. React compares
        references with <code>Object.is</code>, not the content.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. State dies with the component. Remounting resets it.
//    (The key trick that resets a child is lesson 12.)
// ---------------------------------------------------------------------------
function Counter() {
  const [count, setCount] = useState(0);
  return (
    <p>
      counter: {count} <button onClick={() => setCount(count + 1)}>+1</button>
    </p>
  );
}

function Remount() {
  const [visible, setVisible] = useState(true);

  return (
    <div>
      <button onClick={() => setVisible(!visible)}>
        {visible ? "unmount" : "mount"} the counter
      </button>
      {visible ? <Counter /> : <p>counter is gone, its state is gone</p>}
      <p>
        Compare with lesson 12: <code>key</code> on a component throws away its
        state without unmounting the parent.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 10. State placement checklist (comments only)
//    - Minimum state: if you can compute it, do not store it.
//    - One owner: the closest common parent of the components that read it.
//    - Group values that always change together (name + email of one form).
//    - Keep unrelated values apart (modal open, search text, list data).
//    - Do not mirror props in state. Use the prop, or lift the state up.
// ---------------------------------------------------------------------------

export default function UseStateLesson() {
  return (
    <div>
      <Snapshot />
      <hr />
      <Batching />
      <hr />
      <ObjectState />
      <hr />
      <ArrayState />
      <hr />
      <LazyInit />
      <hr />
      <FunctionValue />
      <hr />
      <Derived />
      <hr />
      <SameValue />
      <hr />
      <Remount />
    </div>
  );
}
