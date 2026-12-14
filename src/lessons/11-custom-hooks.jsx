// Lesson 11 — Custom hooks
//
// Read this file in the editor. The page is only the output.
// A custom hook is a function that starts with "use" and calls other hooks.
// It moves logic out of a component. It does NOT share state: each call gets
// its own state. Sharing state needs context or lifting state up.
//
// Rules of hooks:
//   1. call them at the top level of a component or another hook
//   2. never inside a condition, a loop, or after an early return
//   3. the name must start with "use" so the linter can check rule 1

import { useCallback, useEffect, useRef, useState } from "react";
import { listUsers, searchUsers } from "../api/mockApi.js";

// ===========================================================================
// HOOK 1: useToggle
// ===========================================================================
function useToggle(initialValue = false) {
  const [value, setValue] = useState(initialValue);
  const toggle = useCallback(() => setValue((current) => !current), []);
  const setFalse = useCallback(() => setValue(false), []);
  return { value, toggle, setFalse };
}

function ToggleDemo() {
  const dialog = useToggle();
  const menu = useToggle();

  // Two calls, two independent states.
  return (
    <div>
      <button onClick={dialog.toggle}>dialog: {dialog.value ? "open" : "closed"}</button>
      {dialog.value && (
        <p>
          [dialog content] <button onClick={dialog.setFalse}>close</button>
        </p>
      )}
      <button onClick={menu.toggle}>menu: {menu.value ? "open" : "closed"}</button>
      {menu.value && <p>[menu items]</p>}
      <pre>{`const dialog = useToggle();
const menu = useToggle();   // separate state, not shared`}</pre>
    </div>
  );
}

// ===========================================================================
// HOOK 2: useLocalStorage
// ===========================================================================
function useLocalStorage(key, initialValue) {
  // Lazy init: read once, not on every render.
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue; // bad JSON, private mode, quota
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The value still works in memory. Only persistence failed.
    }
  }, [key, value]);

  return [value, setValue];
}

function LocalStorageDemo() {
  const [name, setName] = useLocalStorage("lesson11-name", "");
  const [visits, setVisits] = useLocalStorage("lesson11-visits", 0);

  return (
    <div>
      <p>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="type, then reload the page"
        />
      </p>
      <p>
        visits in storage: {visits}{" "}
        <button onClick={() => setVisits(visits + 1)}>+1</button>
      </p>
      <pre>{`const [name, setName] = useLocalStorage("name", "");`}</pre>
    </div>
  );
}

// ===========================================================================
// HOOK 3: useFetch
// The request function must be stable, so the caller gives us a useCallback.
// ===========================================================================
function useFetch(request) {
  const [state, setState] = useState({ status: "loading", data: null, error: null });
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    request(controller.signal)
      .then((data) => setState({ status: "success", data, error: null }))
      .catch((error) => {
        if (error.name === "AbortError") return; // cleanup, not a real error
        setState({ status: "error", data: null, error: error.message });
      });

    return () => controller.abort();
  }, [request, reloadToken]);

  const reload = useCallback(() => {
    setState({ status: "loading", data: null, error: null });
    setReloadToken((current) => current + 1);
  }, []);

  return { ...state, reload };
}

function FetchHookDemo() {
  // useCallback: the same function while the deps do not change. Without it the
  // effect would run again on every render of this component.
  const request = useCallback((signal) => listUsers({ signal }), []);
  const { status, data, error, reload } = useFetch(request);

  return (
    <div>
      <p>
        status: {status} {error ? `— ${error}` : ""}
      </p>
      {data && (
        <ul>
          {data.map((user) => (
            <li key={user.id}>{user.name}</li>
          ))}
        </ul>
      )}
      <button onClick={reload} disabled={status === "loading"}>
        reload
      </button>
    </div>
  );
}

// ===========================================================================
// HOOK 4: useDebouncedValue
// ===========================================================================
function useDebouncedValue(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    // A new keystroke cancels the pending timer: only the last value arrives.
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

function DebounceDemo() {
  const [text, setText] = useState("");
  const debounced = useDebouncedValue(text, 600);

  return (
    <div>
      <p>
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="type fast" />
      </p>
      <p>
        immediate: "{text}" — debounced: "{debounced}"
      </p>
      <p>After you stop typing for 600 ms, the two values match.</p>
    </div>
  );
}

// ===========================================================================
// HOOK 5: useForm
// One hook for values, errors, touched and submit. Validation is a parameter.
// ===========================================================================
function useForm({ initialValues, validate = () => ({}) }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const errors = validate(values); // derived on every render
  const isValid = Object.keys(errors).length === 0;

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleBlur(event) {
    setTouched((current) => ({ ...current, [event.target.name]: true }));
  }

  // Returns a submit handler, so the caller keeps control of the valid case.
  function handleSubmit(onValid) {
    return (event) => {
      event.preventDefault();
      setSubmitted(true);
      if (isValid) onValid(values);
    };
  }

  function reset() {
    setValues(initialValues);
    setTouched({});
    setSubmitted(false);
  }

  // Show an error only after the field was touched or the form was submitted.
  function errorFor(field) {
    return (touched[field] || submitted) && errors[field] ? errors[field] : null;
  }

  return {
    values,
    errors,
    touched,
    submitted,
    isValid,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
    errorFor,
  };
}

function FormHookDemo() {
  const form = useForm({
    initialValues: { email: "", password: "" },
    validate: (values) => {
      const errors = {};
      if (!values.email.includes("@")) errors.email = "Email needs an @";
      if (values.password.length < 8) errors.password = "At least 8 characters";
      return errors;
    },
  });

  const [account, setAccount] = useState(null);

  return (
    <div>
      <form onSubmit={form.handleSubmit((values) => setAccount(values))} noValidate>
        <p>
          <input
            name="email"
            value={form.values.email}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            placeholder="email"
          />{" "}
          {form.errorFor("email") && <span>{"<-"} {form.errorFor("email")}</span>}
        </p>
        <p>
          <input
            name="password"
            type="password"
            value={form.values.password}
            onChange={form.handleChange}
            onBlur={form.handleBlur}
            placeholder="password"
          />{" "}
          {form.errorFor("password") && <span>{"<-"} {form.errorFor("password")}</span>}
        </p>
        <button type="submit">create account</button>
      </form>
      <pre>{account ? JSON.stringify(account) : "no account yet"}</pre>
      <p>
        valid: {String(form.isValid)} | submitted: {String(form.submitted)}
      </p>
    </div>
  );
}

// ===========================================================================
// HOOK 6: useInterval
// The callback is stored in a ref, so a new function does not restart the timer.
// ===========================================================================
function useInterval(callback, delay) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }); // no deps: refresh after every render

  useEffect(() => {
    if (delay === null) return; // null = paused
    const id = setInterval(() => callbackRef.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

function IntervalDemo() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [growth, setGrowth] = useState(1);

  useInterval(() => setSeconds((current) => current + 1), running ? 1000 : null);

  return (
    <div>
      <p>
        seconds: {seconds}{" "}
        <button onClick={() => setRunning(!running)}>{running ? "pause" : "start"}</button>{" "}
        <button onClick={() => setSeconds(0)}>reset</button>
      </p>
      <p>
        speed multiplier (a changing prop for the interval): {growth}{" "}
        <button onClick={() => setGrowth(growth + 1)}>change</button>
      </p>
      <p>
        Press "change": the interval keeps its rhythm, because the timer effect
        depends on the delay only, not on the callback.
      </p>
    </div>
  );
}

// ===========================================================================
// HOOK 7: composition. One hook uses two others.
// ===========================================================================
function useUserSearch(query) {
  const debouncedQuery = useDebouncedValue(query, 500);

  // Stable until the query changes: a new request function per query is correct.
  const request = useCallback(
    (signal) => searchUsers(debouncedQuery, { signal }),
    [debouncedQuery]
  );

  const { status, data, error } = useFetch(request);
  return { status, users: data, error, debouncedQuery };
}

function ComposedDemo() {
  const [query, setQuery] = useState("");
  const { status, users, debouncedQuery } = useUserSearch(query);

  return (
    <div>
      <p>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="search users" />
      </p>
      <p>
        searching for "{debouncedQuery}" — {status}
      </p>
      <ul>
        {(users ?? []).map((user) => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>
      <pre>{`// the search hook is just two other hooks, composed:
const debounced = useDebouncedValue(query, 500);
const request = useCallback((signal) => searchUsers(debounced, { signal }), [debounced]);
const { status, data } = useFetch(request);`}</pre>
    </div>
  );
}

// ===========================================================================
// Notes (comments only)
//   - A hook returns a tuple [value, setter] when the order is obvious, and an
//     object when there are more than two values: { value, toggle, setFalse }.
//   - Do not hide a whole component in a hook. Hooks hold logic, not JSX.
//   - Two components that call the same hook get separate state. To share it,
//     lift the state, or put the hook's state in a provider.
//   - The linter (eslint-plugin-react-hooks) is the authority on the rules.
//     Never silence it in production code.
//   - Test a hook with renderHook from @testing-library/react (lesson 18).
// ===========================================================================

export default function CustomHooksLesson() {
  return (
    <div>
      <ToggleDemo />
      <hr />
      <LocalStorageDemo />
      <hr />
      <FetchHookDemo />
      <hr />
      <DebounceDemo />
      <hr />
      <FormHookDemo />
      <hr />
      <IntervalDemo />
      <hr />
      <ComposedDemo />
    </div>
  );
}
