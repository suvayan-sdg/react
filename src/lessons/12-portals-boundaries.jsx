// Lesson 12 — Portals, error boundaries, reset by key
//
// Read this file in the editor. The page is only the output.
// These are the "escape hatches" of the component model:
//   portal          -> render JSX somewhere else in the DOM
//   error boundary  -> catch a render error and show a fallback
//   key             -> throw away a component's state on purpose

import { Component, createContext, useContext, useEffect, useRef, useState } from "react";
// createPortal lives in react-dom, not in react.
import { createPortal } from "react-dom";

// ---------------------------------------------------------------------------
// 1. A portal container. The DOM node goes to document.body, the React tree
//    stays where the portal is written, so props and context still work.
// ---------------------------------------------------------------------------
function Portal({ children }) {
  const [container] = useState(() => document.createElement("div"));

  useEffect(() => {
    document.body.appendChild(container);
    return () => {
      document.body.removeChild(container);
    };
  }, [container]);

  return createPortal(children, container);
}

// ---------------------------------------------------------------------------
// 2. A modal with a portal, Escape to close, and focus on open
//    The modal element is a child of <body>, so no parent overflow or stacking
//    context can cut it off. A click on the overlay closes it.
// ---------------------------------------------------------------------------
function Modal({ open, onClose, title, children }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus(); // focus moves into the dialog

    // The page must not scroll under the modal.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <Portal>
      <div onClick={onClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onClick={(event) => event.stopPropagation()}
        >
          <h3>{title}</h3>
          <p>{children}</p>
          <button ref={closeRef} onClick={onClose}>
            close
          </button>
        </div>
      </div>
    </Portal>
  );
}

function ModalDemo() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setOpen(true)}>open modal</button>
      <p>
        Open it, press Escape, then use the Elements panel: the dialog is a child
        of <code>&lt;body&gt;</code>, not of this div.
      </p>
      <Modal open={open} onClose={() => setOpen(false)} title="Portal dialog">
        This content lives in document.body, and React still passes props and
        context to it.
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Context crosses the portal
//    A portal is not a new React tree: context still reaches the modal content.
// ---------------------------------------------------------------------------
const ThemeContext = createContext("light");

function PortalWithContext() {
  const [theme, setTheme] = useState("light");
  const [open, setOpen] = useState(false);

  return (
    <ThemeContext value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        theme: {theme}
      </button>{" "}
      <button onClick={() => setOpen(true)}>open themed modal</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Themed by context">
        <ThemeReader />
      </Modal>
    </ThemeContext>
  );
}

function ThemeReader() {
  const theme = useContext(ThemeContext);
  return <span>the modal reads theme "{theme}" from the provider</span>;
}

// ---------------------------------------------------------------------------
// 4. Toasts: a list of portal messages
//    The whole notification area is one portal; items are normal list children.
// ---------------------------------------------------------------------------
function ToastHost({ toasts, onDismiss }) {
  return (
    <Portal>
      <ul>
        {toasts.map((toast) => (
          <li key={toast.id}>
            {toast.text} <button onClick={() => onDismiss(toast.id)}>dismiss</button>
          </li>
        ))}
      </ul>
    </Portal>
  );
}

function ToastDemo() {
  const [toasts, setToasts] = useState([]);

  function add() {
    const id = Date.now();
    setToasts((current) => [...current, { id, text: `saved at ${new Date().toLocaleTimeString()}` }]);
  }

  function dismiss(id) {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  return (
    <div>
      <button onClick={add}>show a toast (it appears at the end of body)</button>
      <ToastHost toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. An error boundary must be a class component
//    It catches errors in RENDER, in lifecycle methods and in constructors of
//    its children. It does NOT catch errors in event handlers, timers or
//    promises: use try/catch there.
// ---------------------------------------------------------------------------
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    // Runs during render, must be pure. Return the state change.
    return { error };
  }

  componentDidCatch(error, info) {
    // Side effects belong here: logging, reporting.
    console.log("componentDidCatch:", error.message, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div>
          <p>this part crashed: {this.state.error.message}</p>
          <button onClick={() => this.setState({ error: null })}>try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Boom({ fail }) {
  if (fail) {
    throw new Error("Boom: the demo throws on purpose");
  }
  return <p>all good</p>;
}

function BoundaryDemo() {
  const [fail, setFail] = useState(false);
  const [instance, setInstance] = useState(0);

  return (
    <div>
      <button onClick={() => setFail(!fail)}>fail: {String(fail)}</button>
      <button
        onClick={() => {
          // Remount the boundary with a new key: a clean slate.
          setFail(false);
          setInstance(instance + 1);
        }}
      >
        reset the boundary (new key)
      </button>
      <ErrorBoundary key={instance}>
        <Boom fail={fail} />
      </ErrorBoundary>
      <p>
        Without a boundary, a render error unmounts the whole app. Wrap the risky
        area, not the whole page, so the rest keeps working.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Event handler errors are not errors of the render
// ---------------------------------------------------------------------------
function HandlerErrors() {
  const [message, setMessage] = useState("no error");

  function run() {
    try {
      JSON.parse("{not json");
    } catch (error) {
      // A boundary cannot see this. You handle it here.
      setMessage(error.message);
    }
  }

  return (
    <div>
      <button onClick={run}>throw inside a handler</button>
      <p>handled: {message}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Reset by key: one component, a new state per record
// ---------------------------------------------------------------------------
function NoteEditor({ note }) {
  const [text, setText] = useState(note.text);
  return (
    <p>
      editing "{note.title}": <input value={text} onChange={(event) => setText(event.target.value)} />
      {" "}
      <small>(unsaved: {String(text !== note.text)})</small>
    </p>
  );
}

function KeyResetDemo() {
  const notes = [
    { id: 1, title: "note 1", text: "first text" },
    { id: 2, title: "note 2", text: "second text" },
  ];
  const [noteId, setNoteId] = useState(1);
  const note = notes.find((item) => item.id === noteId);

  return (
    <div>
      {notes.map((item) => (
        <button key={item.id} onClick={() => setNoteId(item.id)} disabled={item.id === noteId}>
          {item.title}
        </button>
      ))}
      <NoteEditor key={note.id} note={note} />
      <p>Type in the input, then switch notes: the key change resets the editor.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Notes (comments only)
//    - React 19 also takes root options for errors that no boundary catches:
//        createRoot(container, { onUncaughtError, onCaughtError })
//      That is for the app shell (logging), not for the UI.
//    - A portal keeps the React tree, so context, refs and event bubbling work.
//      Events bubble through the REACT tree, not the DOM tree.
//    - Portals are also useful for tooltips and dropdowns that must escape a
//      scroll container.
//    - Do not use a portal to move big parts of the page. Layout stays in JSX.
// ---------------------------------------------------------------------------

export default function PortalsBoundariesLesson() {
  return (
    <div>
      <ModalDemo />
      <hr />
      <PortalWithContext />
      <hr />
      <ToastDemo />
      <hr />
      <BoundaryDemo />
      <hr />
      <HandlerErrors />
      <hr />
      <KeyResetDemo />
    </div>
  );
}
