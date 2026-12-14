// Lesson 08 — Context
//
// Read this file in the editor. The page is only the output.
// Context passes a value down the tree without props at every level.
// It is not a state manager: the provider still owns real state, and every
// consumer re-renders when the context value changes.

import { createContext, useContext, useMemo, useState } from "react";

// ---------------------------------------------------------------------------
// 1. The problem: prop drilling through components that do not use the value
// ---------------------------------------------------------------------------
function DrilledChild({ theme }) {
  return <DrilledGrandchild theme={theme} />; // courier, uses nothing
}
function DrilledGrandchild({ theme }) {
  return <p>"theme" arrived through two props: {theme}</p>;
}

// ---------------------------------------------------------------------------
// 2. The same tree with context
//    createContext(defaultValue) makes the box.
//    <ThemeContext value={...}> fills the box for its subtree.
//    React 19 shorthand: <ThemeContext value={...}>. Older: <ThemeContext.Provider>.
// ---------------------------------------------------------------------------
const ThemeContext = createContext(null);

function ThemedButton() {
  const { theme, toggleTheme } = useContext(ThemeContext);
  return (
    <button onClick={toggleTheme}>
      theme from context: {theme} (click to toggle)
    </button>
  );
}

function Toolbar() {
  // Uses no theme value. It does not re-render just because the theme changed
  // inside the provider; only the consumers re-render.
  return (
    <p>
      toolbar, no theme here: <ThemedButton />
    </p>
  );
}

function ContextProviderDemo() {
  const [theme, setTheme] = useState("light");

  // The value is a new object on every render of this component. That is fine
  // until you care about re-renders: see part 5.
  const value = { theme, toggleTheme: () => setTheme(theme === "light" ? "dark" : "light") };

  return (
    <ThemeContext value={value}>
      <p>provider state: {theme}</p>
      <Toolbar />
      <DrilledChild theme={theme} />
    </ThemeContext>
  );
}

// ---------------------------------------------------------------------------
// 3. Wrap useContext in a custom hook
//    One place for the null check, one name for the whole app.
// ---------------------------------------------------------------------------
const AuthContext = createContext(null);

function useAuth() {
  const value = useContext(AuthContext);
  if (value === null) {
    // The default value can hide a missing provider. Fail loudly instead.
    throw new Error("useAuth must be used inside <AuthContext value={...}>");
  }
  return value;
}

function Header() {
  const { user, login, logout } = useAuth();
  return (
    <p>
      {user ? (
        <>
          hello {user.name} <button onClick={logout}>log out</button>
        </>
      ) : (
        <button onClick={() => login({ name: "Ada" })}>log in</button>
      )}
    </p>
  );
}

function AuthDemo() {
  const [user, setUser] = useState(null);
  const value = {
    user,
    login: (nextUser) => setUser(nextUser),
    logout: () => setUser(null),
  };

  return (
    <AuthContext value={value}>
      <Header />
    </AuthContext>
  );
  // Outside the provider, useAuth() throws. That is the point of the check.
}

// ---------------------------------------------------------------------------
// 4. Several contexts in one app: keep them small and separate
// ---------------------------------------------------------------------------
const CartStateContext = createContext(null);
const CartActionsContext = createContext(null);

function CartProvider({ children }) {
  const [items, setItems] = useState([{ id: 1, text: "keyboard" }]);

  // Actions are stable if they only use the updater form. That means a
  // component that reads ONLY the actions does not re-render when items change.
  const actions = useMemo(
    () => ({
      add: (text) =>
        setItems((current) => [...current, { id: Date.now(), text }]),
      remove: (id) =>
        setItems((current) => current.filter((item) => item.id !== id)),
    }),
    []
  );

  return (
    <CartStateContext value={items}>
      <CartActionsContext value={actions}>{children}</CartActionsContext>
    </CartStateContext>
  );
}

function CartBadge() {
  const items = useContext(CartStateContext);
  console.log("CartBadge render, items:", items.length);
  return <p>cart: {items.length} item(s)</p>;
}

function CartButtons() {
  const { add, remove } = useContext(CartActionsContext);
  console.log("CartButtons render"); // stays quiet when items change
  return (
    <p>
      <button onClick={() => add(`item ${Math.random().toFixed(2)}`)}>add</button>{" "}
      <button onClick={() => remove(1)}>remove item 1</button>
    </p>
  );
}

function CartDemo() {
  return (
    <CartProvider>
      <CartBadge />
      <CartButtons />
    </CartProvider>
  );
}

// ---------------------------------------------------------------------------
// 5. Value identity: a new object re-renders every consumer
//    useMemo keeps the same object while its inputs do not change.
// ---------------------------------------------------------------------------
function SlowConsumerDemo() {
  const [count, setCount] = useState(0);
  const [memoized, setMemoized] = useState(true);

  // With useMemo the object is stable while `count` is stable. Here the object
  // also contains the setter, so it only changes when `memoized` changes.
  const memoValue = useMemo(() => ({ note: "memoized value" }), []);

  return (
    <div>
      <p>
        <button onClick={() => setCount(count + 1)}>parent render {count}</button>{" "}
        <button onClick={() => setMemoized(!memoized)}>
          toggle memo: {String(memoized)}
        </button>
      </p>
      <Consumer value={memoized ? memoValue : { note: "new value object" }} />
      <pre>{`// New object each render: every consumer re-renders.
<Context value={{ user, theme }}>

// Stable object: consumers re-render only when a real value changes.
const value = useMemo(() => ({ user, theme }), [user, theme]);
<Context value={value}>`}</pre>
    </div>
  );
}

const NoteContext = createContext(null);

function Consumer({ value }) {
  return (
    <NoteContext value={value}>
      <ConsumerChild />
    </NoteContext>
  );
}

function ConsumerChild() {
  const value = useContext(NoteContext);
  console.log("ConsumerChild render with value:", value.note);
  return <p>consumer read: {value.note}</p>;
}

// ---------------------------------------------------------------------------
// 6. A provider with loading/error state: the usual "app data" pattern
// ---------------------------------------------------------------------------
const SettingsContext = createContext(null);

function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({ lang: "en", density: "cozy" });

  const value = useMemo(
    () => ({
      settings,
      setLanguage: (lang) => setSettings((current) => ({ ...current, lang })),
      setDensity: (density) => setSettings((current) => ({ ...current, density })),
    }),
    [settings]
  );

  return <SettingsContext value={value}>{children}</SettingsContext>;
}

function SettingsPanel() {
  const { settings, setLanguage, setDensity } = useContext(SettingsContext);
  return (
    <p>
      lang: {settings.lang}{" "}
      <button onClick={() => setLanguage(settings.lang === "en" ? "de" : "en")}>
        switch language
      </button>{" "}
      density: {settings.density}{" "}
      <button onClick={() => setDensity(settings.density === "cozy" ? "compact" : "cozy")}>
        switch density
      </button>
    </p>
  );
}

// ---------------------------------------------------------------------------
// 7. When NOT to use context (comments only)
//    - A value used by one or two levels: props are simpler and clearer.
//    - Every component reading every field of one big object: split the context,
//      or the whole app re-renders on every change.
//    - Server data: a cache library (or your own hook) is a better fit; context
//      only carries it.
//    - High-frequency updates (mouse position, typing): context is not a
//      pub/sub bus. Use an external store.
// ---------------------------------------------------------------------------

export default function ContextLesson() {
  return (
    <div>
      <ContextProviderDemo />
      <hr />
      <AuthDemo />
      <hr />
      <CartDemo />
      <hr />
      <SlowConsumerDemo />
      <hr />
      <SettingsProvider>
        <SettingsPanel />
      </SettingsProvider>
    </div>
  );
}
