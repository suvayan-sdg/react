// Lesson 01 — JSX
// Run: npm run dev. The same content is in every lesson file: plain JSX only.
// Read the comments; the browser shows the result next to them.

import { Fragment, useState } from "react";

function Section({ title, note, children }) {
  return (
    <section>
      <h2>{title}</h2>
      {note ? <p>{note}</p> : null}
      {children}
      <hr />
    </section>
  );
}

// ---------------------------------------------------------------------------
// 1. JSX is not HTML. It is a JavaScript expression that returns an object.
//    <h1 className="title">Hello</h1>  ->  React.createElement("h1", {..}, "Hello")
// ---------------------------------------------------------------------------
const heading = <h1 className="title">Hello</h1>;

function JsxIsAnObject() {
  return (
    <Section
      title="1. JSX is an object, not a string"
      note="React never sees HTML text. It sees a small object that says what to build."
    >
      <pre>{`heading.type  -> ${heading.type}
heading.props -> ${JSON.stringify(heading.props)}
heading.key   -> ${String(heading.key)}
typeof heading -> ${typeof heading}`}</pre>
      <p>Because it is an object, JSX can be stored, passed, and returned like any value.</p>
      {heading}
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 2. Curly braces hold expressions, not statements.
//    An expression produces a value: 2 + 2, a ? b : c, items.map(...), user.name
//    A statement does not: if (...), for (...), const x = 1
// ---------------------------------------------------------------------------
const user = { name: "Ada", role: "engineer" };
const numbers = [1, 2, 3, 4];

function Expressions() {
  return (
    <Section
      title="2. Braces take expressions"
      note="Use a ternary or a variable when you feel like writing an if statement."
    >
      <p>Math: {2 + 2}</p>
      <p>Template string: {`${user.name} is an ${user.role}`}</p>
      <p>Array method: {numbers.map((n) => n * n).join(", ")}</p>
      <p>Ternary: {user.role === "engineer" ? "Engineer" : "Other"}</p>
      <pre>{`// Not allowed inside JSX: a statement
// { if (user) { return <p>hi</p> } }

// Allowed: an expression
{ user ? <p>hi</p> : null }`}</pre>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 3. Attributes
//    class -> className, for -> htmlFor, tabindex -> tabIndex
//    style takes an object with camelCase keys, so it needs two pairs of braces.
// ---------------------------------------------------------------------------
function Attributes() {
  return (
    <Section
      title="3. Attributes"
      note="HTML names differ where HTML words are reserved in JavaScript."
    >
      <p className="demo" id="attr-demo">
        This paragraph has className="demo" and id="attr-demo".
      </p>
      <label htmlFor="email">htmlFor points at the input id:</label>{" "}
      <input id="email" type="email" placeholder="you@example.com" />
      <p style={{ marginTop: 12, fontWeight: "bold" }}>
        style is an object, keys are camelCase: {`{ marginTop: 12 }`}
      </p>
      <button data-testid="save" aria-label="Save the form" disabled>
        disabled + data-* + aria-*
      </button>
      <p>
        Custom attributes: <code>data-testid</code> appears in the DOM.{" "}
        <code>aria-label</code> describes the button to a screen reader.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 4. Fragments. A component returns ONE value. Use a fragment to group siblings
//    without adding a real <div> to the DOM.
// ---------------------------------------------------------------------------
function Fragments() {
  return (
    <Section title="4. Fragments" note="<> ... </> adds no element to the page.">
      <>
        <p>These two paragraphs are siblings inside one fragment.</p>
        <p>Without the fragment, you would need a wrapper div.</p>
      </>
      <p>
        A keyed fragment is written{" "}
        <code>&lt;Fragment key=&#123;id&#125;&gt;</code> — not just{" "}
        <code>&lt;&gt;</code>.
      </p>
      <dl>
        {[
          { id: 1, term: "Fragment", def: "Groups children, no DOM node" },
          { id: 2, term: "Key", def: "Tells React which child is which" },
        ].map((row) => (
          <Fragment key={row.id}>
            <dt>{row.term}</dt>
            <dd>{row.def}</dd>
          </Fragment>
        ))}
      </dl>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 5. Conditional rendering. Three common forms, and one famous pitfall.
// ---------------------------------------------------------------------------
function Conditionals() {
  const [count, setCount] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <Section
      title="5. Conditional rendering"
      note="&& is short. A ternary is clearer when there are two branches."
    >
      <button onClick={() => setIsLoggedIn(!isLoggedIn)}>
        {isLoggedIn ? "Log out" : "Log in"}
      </button>
      {isLoggedIn ? <p>Welcome back.</p> : <p>Please log in.</p>}

      <p>Count is {count}.</p>
      <button onClick={() => setCount(count - 1)}>-</button>{" "}
      <button onClick={() => setCount(count + 1)}>+</button>

      <p>
        Pitfall below: <code>{"{count && <p>...</p>}"}</code> renders a bare{" "}
        <strong>0</strong> when the count is 0, because 0 is falsy but still
        printable.
      </p>
      <div>
        Wrong: {count && <span>You have messages.</span>} <br />
        <span>Right: </span>
        {count > 0 && <span>You have messages.</span>}
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 6. Lists. map() an array to JSX. Give each item a stable key.
//    React uses the key to match a row before and after a re-render.
// ---------------------------------------------------------------------------
const messages = [
  { id: "m1", from: "Ada", text: "Lesson is ready" },
  { id: "m2", from: "Grace", text: "Nice work" },
  { id: "m3", from: "Linus", text: "Ship it" },
];

function Lists() {
  return (
    <Section
      title="6. Lists and keys"
      note="The key must be stable and unique among siblings. It is not a prop."
    >
      <ul>
        {messages.map((message) => (
          <li key={message.id}>
            <strong>{message.from}</strong>: {message.text}
          </li>
        ))}
      </ul>
      <pre>{`messages.map((message) => (
  <li key={message.id}>{message.text}</li>
))`}</pre>
      <p>
        <code>key</code> is not passed to the component. If a component needs the
        value, pass it again as a normal prop. Do not use{" "}
        <code>Math.random()</code> as the key: a new value on each render
        remounts the row.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 7. Why keys matter — live demo.
//    Type in the boxes, then press Reverse. With index keys, React reuses the
//    DOM node at each position, so the typed text stays in place instead of
//    moving with its person.
// ---------------------------------------------------------------------------
const people = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Grace" },
  { id: 3, name: "Linus" },
];

function KeyPitfall() {
  const [rows, setRows] = useState(people);
  const [useIndexKey, setUseIndexKey] = useState(true);

  return (
    <Section
      title="7. Key pitfall, live"
      note="Type in the inputs, then press Reverse. Compare the two key modes."
    >
      <label>
        <input
          type="checkbox"
          checked={useIndexKey}
          onChange={(event) => setUseIndexKey(event.target.checked)}
        />{" "}
        Use array index as key (bad)
      </label>
      <p>
        First names:{" "}
        {rows.map((person) => (
          <span key={person.id}>
            <input defaultValue={person.name} />{" "}
          </span>
        ))}
      </p>

      <p>
        Now as a list with key = {useIndexKey ? "index" : "person.id"}:
      </p>
      {rows.map((person, index) => (
        <p key={useIndexKey ? index : person.id}>
          <input defaultValue={person.name} />
        </p>
      ))}

      <button onClick={() => setRows([...rows].reverse())}>Reverse</button>{" "}
      <button onClick={() => setRows(people)}>Reset</button>
      <p>
        With id keys the DOM node follows the row. With index keys the first DOM
        node stays first, and it now shows a different person.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 8. What renders nothing. This bites people in every project.
// ---------------------------------------------------------------------------
function RendersNothing() {
  return (
    <Section title="8. Falsy children" note="React prints some values and ignores others.">
      <p>null: {null}|</p>
      <p>undefined: {undefined}|</p>
      <p>false: {false}|</p>
      <p>true: {true}|</p>
      <p>empty string: {""}|</p>
      <p>zero: {0}|</p>
      <p>NaN: {NaN}|</p>
      <p>
        So a guard like <code>{"{items.length && ...}"}</code> fails when the list
        is empty.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 9. Text is escaped. JSX does not inject HTML.
// ---------------------------------------------------------------------------
const untrusted = '<img src=x onerror="alert(1)">';

function Escaping() {
  return (
    <Section
      title="9. JSX escapes text"
      note="You see the tag as text. That is XSS protection by default."
    >
      <p>From a user: {untrusted}</p>
      <p>
        To inject HTML you must ask for it with{" "}
        <code>dangerouslySetInnerHTML</code>. Avoid it. Sanitise the string if you
        truly need it.
      </p>
    </Section>
  );
}

export default function JsxLesson() {
  return (
    <div>
      <h1>01 · JSX</h1>
      <p>
        JSX is the syntax. It returns objects. Everything else in React is a
        consequence of those objects.
      </p>
      <JsxIsAnObject />
      <Expressions />
      <Attributes />
      <Fragments />
      <Conditionals />
      <Lists />
      <KeyPitfall />
      <RendersNothing />
      <Escaping />
    </div>
  );
}
