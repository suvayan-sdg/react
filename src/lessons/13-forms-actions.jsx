// Lesson 13 — React 19 actions and the new hooks
//
// Read this file in the editor. The page is only the output.
// React 19 adds a way to treat "submit + async work + pending + error" as one
// feature, without a handler, a loading flag and an error state per form.
//
// The pieces:
//   <form action={fn}>       fn receives a FormData
//   useActionState           state returned by the action + isPending
//   useFormStatus            pending state of the enclosing form (react-dom)
//   useOptimistic            show the result before the server confirms it
//   useTransition            async work that keeps the UI responsive
//   useEffectEvent           a stable callback that always sees the latest props
//   use(promise)             read a promise during render, with <Suspense>

import {
  Suspense,
  use,
  useActionState,
  useEffect,
  useEffectEvent,
  useOptimistic,
  useState,
  useTransition,
} from "react";
import { useFormStatus } from "react-dom";
import { createUser, listUsers } from "../api/mockApi.js";

// ---------------------------------------------------------------------------
// 1. A form with an action function
//    React calls it with the FormData, tracks the pending state, and resets the
//    uncontrolled fields when the action finishes.
// ---------------------------------------------------------------------------
function SimpleActionForm() {
  const [message, setMessage] = useState(null);

  async function addUser(formData) {
    // The data comes from the form, not from state: no controlled inputs needed.
    const name = String(formData.get("name") ?? "");
    const email = String(formData.get("email") ?? "");

    try {
      const user = await createUser({ name, email });
      setMessage(`created ${user.name} (#${user.id})`);
    } catch (error) {
      // An error thrown here would reach the nearest error boundary.
      setMessage(`failed: ${error.message}`);
    }
  }

  return (
    <div>
      <form action={addUser}>
        <input name="name" placeholder="name" />
        <input name="email" placeholder="email" />
        <SubmitButton>create user</SubmitButton>
      </form>
      <p>{message ?? "submit the form"}</p>
      <p>
        The same thing with a normal handler needs: a submit handler,
        preventDefault, a loading flag, a try/catch, a reset call. The action
        removes all of that.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. useFormStatus reads the pending state of the closest parent <form>.
//    It must be called in a CHILD of the form, not in the form itself.
// ---------------------------------------------------------------------------
function SubmitButton({ children }) {
  const { pending, data, method } = useFormStatus();
  return (
    <button type="submit" disabled={pending}>
      {pending ? `sending (${method})...` : children}
      {data ? ` [${data.get("name") ?? ""}]` : null}
    </button>
  );
}

// ---------------------------------------------------------------------------
// 3. useActionState: the action returns the next state
//    Signature: action(previousState, formData) => nextState
// ---------------------------------------------------------------------------
const initialFormState = { ok: false, message: "", values: { name: "", email: "" } };

async function signupAction(previousState, formData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();

  if (!name) {
    // Return the state, do not throw: the UI needs the values and the message.
    return { ok: false, message: "Name is required", values: { name, email } };
  }
  if (!email.includes("@")) {
    return { ok: false, message: "Email needs an @", values: { name, email } };
  }

  try {
    const user = await createUser({ name, email });
    return { ok: true, message: `welcome ${user.name}`, values: { name: "", email: "" } };
  } catch (error) {
    return { ok: false, message: error.message, values: { name, email } };
  }
}

function ActionStateForm() {
  const [state, formAction, isPending] = useActionState(signupAction, initialFormState);

  return (
    <div>
      <form action={formAction}>
        <p>
          <input name="name" defaultValue={state.values.name} placeholder="name" />{" "}
          <input name="email" defaultValue={state.values.email} placeholder="email" />
        </p>
        <button type="submit" disabled={isPending}>
          {isPending ? "signing up..." : "sign up"}
        </button>
      </form>
      <p>
        {state.message || "no message yet"} {state.ok ? "(ok)" : ""}
      </p>
      <p>
        Note the pattern: the action is a plain async function. It returns data,
        and React puts that data in state for you. This is the same shape a
        server action uses.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. useOptimistic: show the change before the server answers
//    It only works inside a transition or a form action. On error the real
//    state comes back, and the optimistic item disappears.
// ---------------------------------------------------------------------------
function OptimisticChat() {
  const [messages, setMessages] = useState([
    { id: "m1", text: "hello" },
    { id: "m2", text: "hi" },
  ]);
  const [shouldFail, setShouldFail] = useState(false);
  const [error, setError] = useState(null);

  const [visibleMessages, addOptimisticMessage] = useOptimistic(
    messages,
    (current, text) => [...current, { id: `tmp-${current.length}`, text, sending: true }]
  );

  async function send(formData) {
    const text = String(formData.get("text") ?? "").trim();
    if (!text) return;

    setError(null);
    addOptimisticMessage(text); // shows at once, inside the action

    await new Promise((resolve) => setTimeout(resolve, 900)); // fake network

    if (shouldFail) {
      // No setMessages: when the action ends, React drops the optimistic item.
      setError("send failed, the message was removed");
      return;
    }
    setMessages((current) => [...current, { id: `m${current.length + 1}`, text }]);
  }

  return (
    <div>
      <form action={send}>
        <input name="text" placeholder="message" />
        <SubmitButton>send</SubmitButton>
      </form>
      <label>
        <input
          type="checkbox"
          checked={shouldFail}
          onChange={(event) => setShouldFail(event.target.checked)}
        />{" "}
        make the server fail
      </label>
      {error ? <p>{error}</p> : null}
      <ul>
        {visibleMessages.map((message) => (
          <li key={message.id}>
            {message.text} {message.sending ? "(sending...)" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. useTransition with async work: keep the old UI while new data loads
// ---------------------------------------------------------------------------
const allItems = Array.from({ length: 500 }, (_, index) => `row ${index + 1}`);

function AsyncTransition() {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(allItems.slice(0, 5));
  const [isPending, startTransition] = useTransition();

  function search(value) {
    setQuery(value);
    startTransition(async () => {
      // Async work inside a transition: React keeps the old list visible and
      // sets isPending until the function resolves.
      await new Promise((resolve) => setTimeout(resolve, 400));
      const text = value.trim().toLowerCase();
      setRows(text ? allItems.filter((row) => row.includes(text)).slice(0, 5) : allItems.slice(0, 5));
    });
  }

  return (
    <div>
      <p>
        <input value={query} onChange={(event) => search(event.target.value)} placeholder="type a number" />{" "}
        {isPending ? "searching..." : "done"}
      </p>
      <ul>
        {rows.map((row) => (
          <li key={row}>{row}</li>
        ))}
      </ul>
      <pre>{`const [isPending, startTransition] = useTransition();
startTransition(async () => {
  const data = await load();
  setRows(data);   // React commits this at the end, without a flash
});`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. useEffectEvent: read the latest props and state inside an effect
//    without adding them to the dependency array.
//    An Effect Event is NOT reactive. Call it only from effects.
// ---------------------------------------------------------------------------
function EffectEventDemo() {
  const [count, setCount] = useState(0);
  const [logs, setLogs] = useState([]);

  // Always sees the current count, but keeps the same identity.
  const onTick = useEffectEvent(() => {
    setLogs((current) => [...current.slice(-4), `tick with count ${count}`]);
  });

  useEffect(() => {
    const id = setInterval(onTick, 1500);
    return () => clearInterval(id);
  }, []); // no `count` dependency, no restart, no stale value

  return (
    <div>
      <p>
        count: {count} <button onClick={() => setCount(count + 1)}>+1</button>
      </p>
      <ul>
        {logs.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
      <p>
        Compare with lesson 07: the same job needed a ref. useEffectEvent is the
        built-in version.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. use(promise): read a promise during render, with a Suspense fallback
//    The promise must be stable. Create it once, outside render.
// ---------------------------------------------------------------------------
const usersPromise = listUsers();

function UsersFromPromise() {
  const users = use(usersPromise); // suspends until the promise resolves
  return (
    <ul>
      {users.map((user) => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}

function UsePromiseDemo() {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <button onClick={() => setVisible(!visible)}>{visible ? "hide" : "load"} users</button>
      {visible && (
        <Suspense fallback={<p>loading users...</p>}>
          <UsersFromPromise />
        </Suspense>
      )}
      <pre>{`const usersPromise = listUsers();   // module scope, one promise
function Users() {
  const users = use(usersPromise);   // suspends on the first render
  return <ul>...</ul>;
}
<Suspense fallback={<p>loading...</p>}><Users /></Suspense>`}</pre>
      <p>
        <code>use</code> can also read a context. For client data fetching, a
        cache that returns the same promise per key is required, or every render
        starts a new request. Lesson 16 does that with lazy and Suspense.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Notes (comments only)
//    - A form action must be a function. On the client it is a normal async
//      function; with a framework it can be a server function.
//    - useActionState: the action gets the previous state, so a validation
//      message can survive the round trip without extra state.
//    - Do not use useOptimistic for things you cannot roll back (payments).
//    - useFormStatus: the component must be inside the <form>, and the form
//      needs an action (not only onSubmit).
//    - Actions reset uncontrolled fields when they finish. Controlled fields
//      keep their state, so set them back yourself.
// ---------------------------------------------------------------------------

export default function FormsActionsLesson() {
  return (
    <div>
      <SimpleActionForm />
      <hr />
      <ActionStateForm />
      <hr />
      <OptimisticChat />
      <hr />
      <AsyncTransition />
      <hr />
      <EffectEventDemo />
      <hr />
      <UsePromiseDemo />
    </div>
  );
}
