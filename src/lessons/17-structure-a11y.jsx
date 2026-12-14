// Lesson 17 — Structure, component API design, accessibility
//
// Read this file in the editor. The page is only the output.
// These are the parts that separate "works on my machine" from "ships":
// where files go, how a component API feels, and whether a keyboard user can
// use it.

import { useEffect, useId, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// 1. Component API: variants, not a pile of booleans
//    Bad:  <Button primary big rounded loading disabled />
//          -> 32 combinations, and nobody agrees what primary + big means.
//    Good: explicit, small, composable props.
// ---------------------------------------------------------------------------
function Button({ variant = "secondary", size = "md", isBusy = false, children, ...rest }) {
  return (
    <button
      type="button"
      data-variant={variant} // real apps use className here
      data-size={size}
      disabled={isBusy || rest.disabled}
      aria-busy={isBusy}
      {...rest}
    >
      {isBusy ? "working..." : children}
    </button>
  );
}

function ComponentApi() {
  return (
    <div>
      <Button>default</Button>{" "}
      <Button variant="primary" size="lg">
        primary large
      </Button>{" "}
      <Button isBusy>save</Button>{" "}
      <Button variant="danger" disabled>
        disabled
      </Button>
      <pre>{`// instead of <Button primary big />:
<Button variant="primary" size="lg" />
<Button variant="danger" isBusy />

// and compose instead of adding props:
<Card>
  <CardHeader>title</CardHeader>
  <CardBody>content</CardBody>
</Card>`}</pre>
      <p>
        A component API is a design decision. Small set of variants, names that
        match the design system, and props that map to a real choice.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. A div is not a button
//    A div with onClick has: no keyboard focus, no Enter/Space, no role, no
//    disabled state. Use the element that already does the job.
// ---------------------------------------------------------------------------
function ClickTargets() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>
        click count: {count}{" "}
        <button onClick={() => setCount(count + 1)}>real button (tab to it, press Enter)</button>
      </p>
      <div
        onClick={() => setCount(count + 1)}
        // If you really need a div, you must add all of this:
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setCount(count + 1);
          }
        }}
      >
        div with role=button, tabIndex and onKeyDown (still worse: no disabled state)
      </div>
      <p>
        Rule: semantic element first. ARIA only when no element fits. No ARIA is
        better than bad ARIA.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Forms: every input needs a label, errors need a connection
//    useId gives a stable id that is unique in the document (good for SSR too).
// ---------------------------------------------------------------------------
function AccessibleForm() {
  const emailId = useId();
  const errorId = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  function submit(event) {
    event.preventDefault();
    if (!email.includes("@")) {
      setError("Enter a full email, like you@example.com");
      setSent(false);
      return;
    }
    setError(null);
    setSent(true);
  }

  return (
    <div>
      <form onSubmit={submit} noValidate>
        <p>
          <label htmlFor={emailId}>Email address</label>{" "}
          <input
            id={emailId}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? errorId : undefined}
          />
        </p>
        {/* The error is a live region: a screen reader reads it when it appears. */}
        <p id={errorId} role="alert">
          {error}
        </p>
        <button type="submit">send</button>
      </form>
      {sent && (
        <p role="status">
          sent to {email} — this message is in a live region too, so it is read
          out without moving focus
        </p>
      )}
      <pre>{`<label htmlFor={id}>Email address</label>
<input id={id} aria-invalid={hasError} aria-describedby={errorId} />
<p id={errorId} role="alert">{message}</p>`}</pre>
      <p>
        Do not use placeholder as a label: it disappears, and it is not read as a
        name in every situation.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Async results need a live region
//    A list that changes on its own is invisible to a screen reader.
// ---------------------------------------------------------------------------
function LiveSearch() {
  const [query, setQuery] = useState("");
  const results = ["Ada", "Grace", "Linus", "Margaret"].filter((name) =>
    name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div>
      <label>
        search people{" "}
        <input value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {/* polite: announced when the user is not busy. Use it for results. */}
      <p role="status" aria-live="polite">
        {results.length} result(s)
      </p>
      <ul>
        {results.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <p>
        <code>aria-live="polite"</code> for results, <code>assertive</code> only
        for urgent errors. Announce the count, not every row.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Focus after a re-render
//    When you add a row, move focus to it. A new element does not get focus by
//    itself, and a keyboard user is left behind.
// ---------------------------------------------------------------------------
function FocusAfterAdd() {
  const [items, setItems] = useState(["first note"]);
  const listRef = useRef(null);
  const lastAddedRef = useRef(null);
  // A flag, not the node: "did the user add a row?" has to survive the render.
  const shouldFocusLast = useRef(false);

  useEffect(() => {
    if (!shouldFocusLast.current) return; // a delete must not steal focus
    shouldFocusLast.current = false;
    // The effect runs after the new row is in the DOM.
    lastAddedRef.current?.focus();
  }, [items]);

  function add() {
    shouldFocusLast.current = true;
    setItems((current) => [...current, `note ${current.length + 1}`]);
  }

  return (
    <div>
      <button onClick={add}>add a note</button>
      <ul ref={listRef}>
        {items.map((item, index) => (
          <li key={item}>
            <button
              ref={index === items.length - 1 ? lastAddedRef : undefined}
              onClick={() => setItems((current) => current.filter((value) => value !== item))}
            >
              {item} (press to delete, focus goes to the new note)
            </button>
          </li>
        ))}
      </ul>
      <p>
        Deleting a row also needs a focus plan: focus the previous row, or the
        list heading. Do not drop focus to the body.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Landmarks and headings
//    header / nav / main / section with a heading / footer. One h1 per page.
//    A component tree should read like a document outline.
// ---------------------------------------------------------------------------
function Landmarks() {
  return (
    <article>
      <header>
        <h3>Page header (h3 here only because the course page owns the h1)</h3>
        <nav aria-label="Demo navigation">
          <ul>
            <li>
              <a href="#structure">Structure</a>
            </li>
            <li>
              <a href="#a11y">Accessibility</a>
            </li>
          </ul>
        </nav>
      </header>
      <section aria-labelledby="structure">
        <h4 id="structure">Structure</h4>
        <p>
          A screen reader jumps between landmarks. Nav needs a label when there
          are two of them.
        </p>
      </section>
      <section aria-labelledby="a11y">
        <h4 id="a11y">Accessibility</h4>
        <pre>{`header
  nav aria-label="Main"
main
  h1 (one per page)
  section aria-labelledby="..."
footer`}</pre>
      </section>
    </article>
  );
}

// ---------------------------------------------------------------------------
// 7. File structure that survives a year (comments only)
//
//   src/
//     main.jsx                 app entry, providers, router
//     App.jsx                  shell and routes
//     api/                     one module per backend, plus http.js
//     lib/                     framework-free helpers (queryCache, format...)
//     features/
//       posts/
//         PostsPage.jsx        the screen
//         PostList.jsx         a part of the screen
//         usePosts.js          the logic of the screen
//       auth/
//     components/              shared, generic UI (Button, Modal, Table)
//     hooks/                   shared hooks (useToggle, useLocalStorage)
//     context/                 providers and their hooks
//
//   Rules: a feature owns its files. Shared code moves to components/ or lib/
//   only when a second feature needs it. No src/utils.js garbage drawer.
//   Avoid an index.js barrel per folder: it fights code splitting and creates
//   import cycles. Import the file you need.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 8. Professional checklist for a screen (comments only)
//    [ ] loading, error, empty and success states
//    [ ] one request per screen, not one per component
//    [ ] form: labels, errors, disabled submit, focus on the first error
//    [ ] keyboard only: can you finish the task with Tab and Enter?
//    [ ] headings in order, one h1, landmarks, images with alt (or alt="")
//    [ ] no state for derived values, no duplicated server data
//    [ ] clear boundaries: rest of the app still works when one panel fails
//    [ ] the URL holds what must be shareable (filters, ids)
//    [ ] no console errors in development, StrictMode on
//    [ ] tests for the reducer and the important hook, one test per critical flow
// ---------------------------------------------------------------------------

export default function StructureA11yLesson() {
  return (
    <div>
      <ComponentApi />
      <hr />
      <ClickTargets />
      <hr />
      <AccessibleForm />
      <hr />
      <LiveSearch />
      <hr />
      <FocusAfterAdd />
      <hr />
      <Landmarks />
    </div>
  );
}
