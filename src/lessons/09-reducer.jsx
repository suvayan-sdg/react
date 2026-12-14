// Lesson 09 — useReducer
//
// Read this file in the editor. The page is only the output.
// useReducer replaces "many setters" with "many actions, one function".
// The reducer is a pure function: (state, action) => next state.
// No React inside it, so it is easy to test.

import { createContext, useContext, useReducer, useState } from "react";

// ---------------------------------------------------------------------------
// 1. The smallest reducer: actions are objects with a `type`
// ---------------------------------------------------------------------------
function counterReducer(state, action) {
  switch (action.type) {
    case "increment":
      return { count: state.count + 1 };
    case "decrement":
      return { count: state.count - 1 };
    case "add":
      return { count: state.count + action.amount }; // data travels in the action
    case "reset":
      return { count: 0 };
    default:
      // Never throw for an unknown action in a reducer used by a UI, but do log.
      console.warn("unknown action:", action.type);
      return state; // unknown action = no change
  }
}

function BasicReducer() {
  const [state, dispatch] = useReducer(counterReducer, { count: 0 });

  // dispatch never changes between renders (stable identity).
  return (
    <div>
      <p>count: {state.count}</p>
      <button onClick={() => dispatch({ type: "decrement" })}>-1</button>{" "}
      <button onClick={() => dispatch({ type: "increment" })}>+1</button>{" "}
      <button onClick={() => dispatch({ type: "add", amount: 10 })}>+10</button>{" "}
      <button onClick={() => dispatch({ type: "reset" })}>reset</button>
      <pre>{`const [state, dispatch] = useReducer(counterReducer, { count: 0 });
// state = { count: 0 }
// dispatch({ type: "add", amount: 10 })  -> the reducer returns the next state`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. The same todo app as lesson 03, now with a reducer.
//    Compare: the component only dispatches; all the update rules live above.
// ---------------------------------------------------------------------------
const initialTodos = [
  { id: 1, text: "read the docs", done: false },
  { id: 2, text: "write the demo", done: true },
];
let todoSeq = 3;

function todosReducer(state, action) {
  switch (action.type) {
    case "added":
      return [...state, { id: action.id, text: action.text, done: false }];

    case "toggled":
      return state.map((todo) =>
        todo.id === action.id ? { ...todo, done: !todo.done } : todo
      );

    case "renamed":
      return state.map((todo) =>
        todo.id === action.id ? { ...todo, text: action.text } : todo
      );

    case "removed":
      return state.filter((todo) => todo.id !== action.id);

    case "doneCleared":
      return state.filter((todo) => !todo.done);

    default:
      return state;
  }
}

function TodoReducer() {
  const [todos, dispatch] = useReducer(todosReducer, initialTodos);
  const [draft, setDraft] = useState("");

  function add() {
    const text = draft.trim();
    if (!text) return;
    // An id belongs to the caller, not to the reducer: the reducer stays pure.
    dispatch({ type: "added", id: todoSeq++, text });
    setDraft("");
  }

  return (
    <div>
      <p>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="new todo"
        />{" "}
        <button onClick={add}>add</button>{" "}
        <button onClick={() => dispatch({ type: "doneCleared" })}>clear done</button>
      </p>
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>
            <input
              type="checkbox"
              checked={todo.done}
              onChange={() => dispatch({ type: "toggled", id: todo.id })}
            />{" "}
            <input
              value={todo.text}
              onChange={(event) =>
                dispatch({ type: "renamed", id: todo.id, text: event.target.value })
              }
            />{" "}
            <button onClick={() => dispatch({ type: "removed", id: todo.id })}>
              x
            </button>
          </li>
        ))}
      </ul>
      <p>remaining: {todos.filter((todo) => !todo.done).length}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. A reducer as a state machine
//    One status field, and only the transitions you allow.
// ---------------------------------------------------------------------------
const initialRequest = { status: "idle", data: null, error: null };

function requestReducer(state, action) {
  switch (action.type) {
    case "started":
      // From any state, a new request starts with a clean object.
      return { status: "loading", data: null, error: null };

    case "succeeded":
      if (state.status !== "loading") return state; // ignore late answers
      return { status: "success", data: action.data, error: null };

    case "failed":
      if (state.status !== "loading") return state;
      return { status: "error", data: null, error: action.error };

    case "reset":
      return initialRequest;

    default:
      return state;
  }
}

function RequestMachine() {
  const [state, dispatch] = useReducer(requestReducer, initialRequest);

  function load(shouldFail) {
    dispatch({ type: "started" });
    setTimeout(() => {
      if (shouldFail) {
        dispatch({ type: "failed", error: "server said no" });
      } else {
        dispatch({ type: "succeeded", data: ["a", "b", "c"] });
      }
    }, 800);
  }

  const allowed = {
    canStart: true,
    canReset: state.status !== "idle",
  };

  return (
    <div>
      <p>
        status: {state.status}
        {state.error ? ` — ${state.error}` : ""}
        {state.data ? ` — ${state.data.length} row(s)` : ""}
      </p>
      <button onClick={() => load(false)} disabled={!allowed.canStart || state.status === "loading"}>
        load
      </button>{" "}
      <button onClick={() => load(true)} disabled={state.status === "loading"}>
        load (fails)
      </button>{" "}
      <button onClick={() => dispatch({ type: "reset" })} disabled={!allowed.canReset}>
        reset
      </button>
      <pre>{`case "succeeded":
  if (state.status !== "loading") return state; // late answer: drop it
  return { status: "success", data: action.data, error: null };`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. A reducer is pure, so you can test it with no React at all.
//    Press the button: plain JavaScript checks the transitions.
// ---------------------------------------------------------------------------
const reducerTests = [
  {
    name: "increment adds one",
    state: { count: 0 },
    action: { type: "increment" },
    expect: { count: 1 },
  },
  {
    name: "decrement subtracts one",
    state: { count: 0 },
    action: { type: "decrement" },
    expect: { count: -1 },
  },
  {
    name: "add uses the amount",
    state: { count: 5 },
    action: { type: "add", amount: 10 },
    expect: { count: 15 },
  },
  {
    name: "unknown action returns the same state",
    state: { count: 5 },
    action: { type: "nope" },
    expect: { count: 5 },
  },
];

function SelfTest() {
  const [results, setResults] = useState([]);

  function run() {
    setResults(
      reducerTests.map((test) => {
        const got = counterReducer(test.state, test.action);
        return {
          name: test.name,
          ok: JSON.stringify(got) === JSON.stringify(test.expect),
          got: JSON.stringify(got),
          want: JSON.stringify(test.expect),
        };
      })
    );
  }

  return (
    <div>
      <button onClick={run}>run the reducer tests</button>
      <ul>
        {results.map((result) => (
          <li key={result.name}>
            {result.ok ? "pass" : "FAIL"} — {result.name}{" "}
            {result.ok ? "" : `(got ${result.got}, want ${result.want})`}
          </li>
        ))}
      </ul>
      <p>
        No render, no state, no mock. That is why teams put complex rules in
        reducers.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. useReducer + context: state down, dispatch down, no setter props
// ---------------------------------------------------------------------------
const CartStateContext = createContext(null);
const CartDispatchContext = createContext(null);

const cartInitial = [
  { id: 1, text: "keyboard", qty: 1 },
  { id: 2, text: "mouse", qty: 2 },
];

function cartReducer(state, action) {
  switch (action.type) {
    case "added":
      return [...state, { id: action.id, text: action.text, qty: 1 }];
    case "qtyChanged":
      return state.map((item) =>
        item.id === action.id
          ? { ...item, qty: Math.max(1, item.qty + action.delta) }
          : item
      );
    case "removed":
      return state.filter((item) => item.id !== action.id);
    case "cleared":
      return [];
    default:
      return state;
  }
}

function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, cartInitial);
  // dispatch is stable, so it never causes an extra render on its own.
  return (
    <CartStateContext value={items}>
      <CartDispatchContext value={dispatch}>{children}</CartDispatchContext>
    </CartStateContext>
  );
}

function CartSummary() {
  const items = useContext(CartStateContext);
  const dispatch = useContext(CartDispatchContext);
  const total = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div>
      <p>{total} item(s) in the cart</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.text} x{item.qty}{" "}
            <button onClick={() => dispatch({ type: "qtyChanged", id: item.id, delta: 1 })}>
              +
            </button>{" "}
            <button onClick={() => dispatch({ type: "qtyChanged", id: item.id, delta: -1 })}>
              -
            </button>{" "}
            <button onClick={() => dispatch({ type: "removed", id: item.id })}>x</button>
          </li>
        ))}
      </ul>
      <button onClick={() => dispatch({ type: "added", id: Date.now(), text: "new item" })}>
        add item
      </button>{" "}
      <button onClick={() => dispatch({ type: "cleared" })}>clear</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Lazy init: useReducer(reducer, arg, init)
// ---------------------------------------------------------------------------
function buildInitialBoard(size) {
  console.log("buildInitialBoard runs once");
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => (row + col) % 2)
  );
}

function boardReducer(state, action) {
  switch (action.type) {
    case "flipped": {
      const next = state.map((row) => [...row]);
      next[action.row][action.col] = next[action.row][action.col] ? 0 : 1;
      return next;
    }
    default:
      return state;
  }
}

function LazyBoard() {
  const [board, dispatch] = useReducer(boardReducer, 3, buildInitialBoard);

  return (
    <div>
      {board.map((row, rowIndex) => (
        <p key={rowIndex}>
          {row.map((cell, colIndex) => (
            <button
              key={colIndex}
              onClick={() => dispatch({ type: "flipped", row: rowIndex, col: colIndex })}
            >
              {cell ? "#" : "."}
            </button>
          ))}
        </p>
      ))}
      <pre>{`useReducer(boardReducer, 3, buildInitialBoard);
//                         ^ the 3rd argument receives the 2nd one`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Rules and smells (comments only)
//    - The reducer must be pure: no fetch, no Date.now(), no Math.random(),
//      no mutation of state. Pass generated values in the action.
//    - useReducer vs useState:
//        useState     -> a few independent values, simple updates
//        useReducer   -> several fields change together, next state depends on
//                        the old one, many transition rules, tests matter
//    - Actions are plain objects. TypeScript gives them a discriminated union
//      for free: { type: "added", text: string } | { type: "removed", id: number }
//    - Do not dispatch during render. Dispatch in handlers and effects.
//    - A reducer that never returns a new object will not re-render.
// ---------------------------------------------------------------------------

export default function ReducerLesson() {
  return (
    <div>
      <BasicReducer />
      <hr />
      <TodoReducer />
      <hr />
      <RequestMachine />
      <hr />
      <SelfTest />
      <hr />
      <CartProvider>
        <CartSummary />
      </CartProvider>
      <hr />
      <LazyBoard />
    </div>
  );
}
