// Lesson 02 — Components and props
// A component is a function that returns JSX. Props are its arguments.
// Props go down only. State stays where it is created. That rule holds for the
// rest of the course.

import { useState } from "react";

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
// 1. The smallest real component. Note the uppercase first letter: <Greeting />
//    is a component, <greeting /> would be an unknown HTML tag.
// ---------------------------------------------------------------------------
function Greeting({ name = "friend", excited = false }) {
  return (
    <p>
      Hello, {name}
      {excited ? "!!!" : "."}
    </p>
  );
}

function SmallestComponent() {
  return (
    <Section
      title="1. A component and its props"
      note="Props arrive as one object. Destructure them in the parameter list."
    >
      <Greeting />
      <Greeting name="Ada" />
      <Greeting name="Grace" excited />
      <pre>{`function Greeting({ name = "friend", excited = false }) {
  return <p>Hello {name}</p>
}

<Greeting name="Ada" excited />   // props = { name: "Ada", excited: true }`}</pre>
      <p>
        Default values live in the destructuring. That is the modern way. It is
        better than <code>Greeting.defaultProps</code>, which is deprecated.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 2. Props are read-only. A component must not change its own props.
//    The object is owned by the parent.
// ---------------------------------------------------------------------------
function UserCard({ user, onRename }) {
  // user.name = "Hacker";  // <- never do this. It changes the parent's data.
  return (
    <article>
      <h3>
        {user.name} <small>({user.role})</small>
      </h3>
      <p>Email: {user.email ?? "not set"}</p>
      <button onClick={() => onRename(user.id)}>Rename (ask the parent)</button>
    </article>
  );
}

function PropsAreReadOnly() {
  const [users, setUsers] = useState([
    { id: 1, name: "Ada Lovelace", role: "admin", email: "ada@example.com" },
    { id: 2, name: "Grace Hopper", role: "editor" },
  ]);

  function rename(id) {
    // Change data in the owner, with a NEW array and NEW object.
    setUsers((current) =>
      current.map((user) =>
        user.id === id
          ? { ...user, name: user.name.includes("Changed") ? user.name : user.name + " (Changed)" }
          : user
      )
    );
  }

  return (
    <Section
      title="2. Props are read-only"
      note="The child asks. The parent, which owns the state, does the change."
    >
      {users.map((user) => (
        <UserCard key={user.id} user={user} onRename={rename} />
      ))}
      <p>
        Note the pattern: data comes down as a prop, an event handler goes up as a
        prop. That is one-way data flow.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 3. children — the JSX you put between the tags arrives as a prop.
// ---------------------------------------------------------------------------
function Card({ title, children }) {
  return (
    <div>
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  );
}

function ChildrenProp() {
  return (
    <Section
      title="3. children"
      note="A wrapper component does not need to know what it wraps."
    >
      <Card title="Profile">
        <p>This paragraph is a child of Card.</p>
        <button>Edit</button>
      </Card>
      <Card title="Settings">
        <ul>
          <li>Email alerts: on</li>
          <li>Theme: plain (no CSS here)</li>
        </ul>
      </Card>
      <pre>{`<Card title="Profile">
  <p>This paragraph is a child of Card.</p>
</Card>

// Card receives props = { title, children: <p>...</p> }`}</pre>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 4. Any prop can hold JSX. That is a "slot". The caller decides the shape.
// ---------------------------------------------------------------------------
function Button({ children, icon, onClick, disabled = false }) {
  return (
    <button onClick={onClick} disabled={disabled}>
      {icon ? <span>{icon} </span> : null}
      {children}
    </button>
  );
}

function Slots() {
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);

  return (
    <Section
      title="4. JSX as a prop (slots)"
      note="icon is a prop that holds an element, not a string."
    >
      <Button icon="★" onClick={() => setLog([...log, "Saved"])}>
        Save
      </Button>{" "}
      <Button icon="🗑" onClick={() => setLog([...log, "Deleted"])}>
        Delete
      </Button>{" "}
      <Button disabled={busy} onClick={() => setBusy(true)}>
        {busy ? "Working..." : "Start job"}
      </Button>
      <p>Log: {log.length === 0 ? "empty" : log.join(" → ")}</p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 5. Prop drilling: passing a value through components that do not use it.
//    This works. It gets ugly at 4-5 levels, which is why context exists later.
// ---------------------------------------------------------------------------
function DrillingGrandchild({ theme, user }) {
  return (
    <p>
      Grandchild reads theme="<strong>{theme}</strong>" and user="
      <strong>{user}</strong>".
    </p>
  );
}

function DrillingChild({ theme, user }) {
  // This component only passes props down. It uses neither value itself.
  return <DrillingGrandchild theme={theme} user={user} />;
}

function PropDrilling() {
  const [theme, setTheme] = useState("light");
  return (
    <Section
      title="5. Prop drilling"
      note="The middle component is a courier. Acceptable, but a smell when it grows."
    >
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        Toggle theme (now: {theme})
      </button>
      <DrillingChild theme={theme} user="Ada" />
      <pre>{`Parent (theme state)
  └─ Child (passes theme through)
       └─ Grandchild (uses theme)`}</pre>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 6. A component must be pure: same props + same state = same output.
//    Rendering must not change outside values.
// ---------------------------------------------------------------------------
function Counter() {
  const [clicks, setClicks] = useState(0);
  return (
    <p>
      A correct counter starts at 0 and changes only in an event handler. Clicks:{" "}
      <strong>{clicks}</strong>{" "}
      <button onClick={() => setClicks(clicks + 1)}>click</button>
    </p>
  );
}

function PureVsImpure({ count }) {
  // Derived value, computed in render. Correct: no state, no effect.
  const doubled = count * 2;
  return (
    <p>
      Pure component: count {count} gives doubled {doubled}, always.
    </p>
  );
}

function Purity() {
  const [count, setCount] = useState(1);
  return (
    <Section
      title="6. Pure components"
      note="Derive values in render. Do not store them in state and do not mutate outer values."
    >
      <PureVsImpure count={count} />
      <button onClick={() => setCount(count + 1)}>count + 1</button>
      <Counter />
      <pre>{`// Bad: a side effect during render
let renders = 0;
function Impure({ label }) {
  renders = renders + 1;      // React may render twice, or not at all
  return <p>{label} {renders}</p>;
}

// Bad: a second copy of derived state
const [doubled, setDoubled] = useState(0);
setDoubled(count * 2);        // inside an effect: one truth, two copies

// Good
const doubled = count * 2;    // computed during render`}</pre>
      <p>
        StrictMode renders each component twice in development, on purpose. It
        finds side effects exactly like the first bad example.
      </p>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// 7. Spread props and a component tree built from data.
// ---------------------------------------------------------------------------
const products = [
  { id: "p1", name: "Keyboard", price: 90, inStock: true },
  { id: "p2", name: "Mouse", price: 40, inStock: false },
  { id: "p3", name: "Monitor", price: 250, inStock: true },
];

function ProductRow({ name, price, inStock }) {
  return (
    <li>
      {name} — {inStock ? `$${price}` : "out of stock"}
    </li>
  );
}

function Product({ product }) {
  return <ProductRow {...product} />; // spread: each key becomes a prop
}

function FromData() {
  // Derived, not stored.
  const total = products
    .filter((product) => product.inStock)
    .reduce((sum, product) => sum + product.price, 0);

  return (
    <Section
      title="7. Trees from data, and spread props"
      note="Components map to a data shape. Give each row a stable key."
    >
      <ul>
        {products.map((product) => (
          <Product key={product.id} product={product} />
        ))}
      </ul>
      <p>Total in stock: ${total}</p>
      <pre>{`<ProductRow {...product} />
// same as
<ProductRow name={product.name} price={product.price} inStock={product.inStock} />`}</pre>
    </Section>
  );
}

export default function ComponentsAndPropsLesson() {
  return (
    <div>
      <h1>02 · Components and props</h1>
      <p>
        Components are functions. Props are their arguments. Props are read-only.
        Data goes down, events go up.
      </p>
      <SmallestComponent />
      <PropsAreReadOnly />
      <ChildrenProp />
      <Slots />
      <PropDrilling />
      <Purity />
      <FromData />
    </div>
  );
}
