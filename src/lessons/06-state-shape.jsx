// Lesson 06 — State shape and lifting state
//
// Read this file in the editor. The page is only the output.
// Most "React bugs" are state bugs: too much state, two copies of one truth,
// or state in the wrong component.

import { useState } from "react";

// ---------------------------------------------------------------------------
// 1. Lifting state up: one owner, two readers
//    The two children must not each keep the value. The parent owns it.
// ---------------------------------------------------------------------------
function ColorPicker({ color, onChange }) {
  return (
    <p>
      {["red", "green", "blue"].map((name) => (
        <button key={name} onClick={() => onChange(name)} disabled={name === color}>
          {name}
        </button>
      ))}
    </p>
  );
}

function ColorPreview({ color }) {
  return (
    <p>
      chosen color: <strong>{color}</strong> (no CSS in this course, so no paint)
    </p>
  );
}

function LiftState() {
  const [color, setColor] = useState("red"); // the owner

  return (
    <div>
      <ColorPicker color={color} onChange={setColor} />
      <ColorPreview color={color} />
      <pre>{`// both children read one value and one setter:
<ColorPicker color={color} onChange={setColor} />
<ColorPreview color={color} />`}</pre>
      <p>
        Wrong: a <code>color</code> state inside each child, synced with effects.
        They drift apart as soon as one of them misses an update.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Store the smallest truth, derive the rest
//    Celsius is the state. Fahrenheit is a function of it.
// ---------------------------------------------------------------------------
function Temperature() {
  const [celsius, setCelsius] = useState("20");

  const asNumber = Number(celsius);
  const fahrenheit =
    celsius.trim() === "" || Number.isNaN(asNumber)
      ? ""
      : String(Math.round(((asNumber * 9) / 5 + 32) * 10) / 10);

  return (
    <div>
      <p>
        <input
          value={celsius}
          onChange={(event) => setCelsius(event.target.value)}
          placeholder="C"
        />{" "}
        °C ={" "}
        <input
          value={fahrenheit}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (event.target.value.trim() === "" || Number.isNaN(next)) {
              setCelsius("");
              return;
            }
            // Convert back, and keep the same single source of truth.
            setCelsius(String(Math.round(((next - 32) * 5) / 9 * 10) / 10));
          }}
          placeholder="F"
        />{" "}
        °F
      </p>
      <pre>{`const fahrenheit = Math.round(((Number(celsius) * 9) / 5 + 32) * 10) / 10;`}</pre>
      <p>
        Note the round trip: typing 71 °F stores 21.7 °C, which shows 71.1 °F.
        One truth means one place to lose precision. Two states would only hide
        the disagreement.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Store the id, not a copy of the object
//    A copy in state does not see later edits to the list.
// ---------------------------------------------------------------------------
const seedUsers = [
  { id: 1, name: "Ada", role: "admin" },
  { id: 2, name: "Grace", role: "editor" },
  { id: 3, name: "Linus", role: "viewer" },
];

function SelectedId() {
  const [users, setUsers] = useState(seedUsers);
  const [selectedId, setSelectedId] = useState(null);
  const [storedCopy, setStoredCopy] = useState(null);
  const [mode, setMode] = useState("id");

  // Derived: always the current object from the current list.
  const selectedById = users.find((user) => user.id === selectedId) ?? null;
  const selected = mode === "id" ? selectedById : storedCopy;

  function select(user) {
    setSelectedId(user.id);
    setStoredCopy(user); // the bad version: a snapshot of the object
  }

  function rename() {
    setUsers((current) =>
      current.map((user) =>
        user.id === selectedId
          ? { ...user, name: user.name.includes("Changed") ? user.name : `${user.name} Changed` }
          : user
      )
    );
  }

  return (
    <div>
      <p>
        <label>
          <input
            type="radio"
            checked={mode === "id"}
            onChange={() => setMode("id")}
          />{" "}
          store the id (right)
        </label>{" "}
        <label>
          <input
            type="radio"
            checked={mode === "copy"}
            onChange={() => setMode("copy")}
          />{" "}
          store the object (wrong)
        </label>
      </p>
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            {user.name} ({user.role}) <button onClick={() => select(user)}>select</button>
          </li>
        ))}
      </ul>
      <p>
        selected: {selected ? `${selected.name} (${selected.role})` : "none"}{" "}
        <button onClick={rename} disabled={!selected}>
          rename in the list
        </button>
      </p>
      <p>
        In "copy" mode the panel keeps the old name. In "id" mode the panel reads
        the list, so it shows the new name.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. A prop is not a state initializer for later changes
//    useState(initialName) reads the prop on MOUNT only.
//    key={user.id} throws the child away and builds a new one.
// ---------------------------------------------------------------------------
function NameEditor({ initialName }) {
  const [name, setName] = useState(initialName);
  return (
    <p>
      <input value={name} onChange={(event) => setName(event.target.value)} />{" "}
      <small>(started from "{initialName}")</small>
    </p>
  );
}

function PropsToState() {
  const [userId, setUserId] = useState(1);
  const [users] = useState(seedUsers);
  const active = users.find((user) => user.id === userId);

  return (
    <div>
      <p>
        {users.map((user) => (
          <button key={user.id} onClick={() => setUserId(user.id)} disabled={user.id === userId}>
            load {user.id}
          </button>
        ))}
      </p>
      <p>without key: the old value stays (bug)</p>
      <NameEditor initialName={active.name} />
      <p>with key: each user gets a fresh component</p>
      <NameEditor key={active.id} initialName={active.name} />
      <pre>{`<NameEditor key={user.id} initialName={user.name} />`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. One status string, not four booleans
//    Booleans allow states that cannot exist: loading AND error AND success.
// ---------------------------------------------------------------------------
function StatusFlags() {
  const [status, setStatus] = useState("idle"); // idle | loading | error | success
  const [error, setError] = useState(null);

  function load(shouldFail) {
    setStatus("loading");
    setError(null);
    setTimeout(() => {
      if (shouldFail) {
        setError("network down");
        setStatus("error");
      } else {
        setStatus("success");
      }
    }, 600);
  }

  // Derived views for the JSX. The state stays one value.
  const isLoading = status === "loading";
  const isError = status === "error";
  const isSuccess = status === "success";

  return (
    <div>
      <button onClick={() => load(false)} disabled={isLoading}>
        load ok
      </button>{" "}
      <button onClick={() => load(true)} disabled={isLoading}>
        load with error
      </button>
      <p>
        status: {status}
        {isLoading && " (spinner would go here)"}
        {isError && ` — ${error}`}
        {isSuccess && " — data is ready"}
      </p>
      <pre>{`// Wrong: 2 x 2 x 2 combinations, most of them impossible
const [isLoading, setIsLoading] = useState(false);
const [isError, setIsError] = useState(false);
const [isSuccess, setIsSuccess] = useState(false);

// Right: one value from a small set
const [status, setStatus] = useState("idle");`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Keep update logic in named helpers
//    The JSX gets short, and the immutability rules live in one place.
//    (A reducer is the same idea, moved out of the component: lesson 09.)
// ---------------------------------------------------------------------------
let itemSeq = 3;

function UpdateHelpers() {
  const [items, setItems] = useState([
    { id: 1, text: "first" },
    { id: 2, text: "second" },
  ]);

  const addItem = (text) =>
    setItems((current) => [...current, { id: itemSeq++, text }]);

  const renameItem = (id, text) =>
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, text } : item))
    );

  const removeItem = (id) =>
    setItems((current) => current.filter((item) => item.id !== id));

  const move = (id, direction) =>
    setItems((current) => {
      const index = current.findIndex((item) => item.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  return (
    <div>
      <button onClick={() => addItem(`item ${itemSeq}`)}>add</button>
      <ul>
        {items.map((item, index) => (
          <li key={item.id}>
            <input value={item.text} onChange={(event) => renameItem(item.id, event.target.value)} />{" "}
            <button onClick={() => move(item.id, -1)} disabled={index === 0}>
              up
            </button>{" "}
            <button onClick={() => move(item.id, 1)} disabled={index === items.length - 1}>
              down
            </button>{" "}
            <button onClick={() => removeItem(item.id)}>remove</button>
          </li>
        ))}
      </ul>
      <p>ids: {items.map((item) => item.id).join(", ")}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Where should the state live?
//    1. Does another component read it?  -> lift to the closest common parent.
//    2. Does nobody else read it?        -> keep it local.
//    3. Can you compute it?              -> do not store it.
//    4. Is it a copy of a prop?          -> use the prop, or key the child.
//    5. Is it in the URL? (filters, ids) -> the URL is the owner (router lesson).
// ---------------------------------------------------------------------------

export default function StateShapeLesson() {
  return (
    <div>
      <LiftState />
      <hr />
      <Temperature />
      <hr />
      <SelectedId />
      <hr />
      <PropsToState />
      <hr />
      <StatusFlags />
      <hr />
      <UpdateHelpers />
    </div>
  );
}
