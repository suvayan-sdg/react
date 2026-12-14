// Lesson 07 — useRef
//
// Read this file in the editor. The page is only the output.
// A ref is a box ({ current }) that keeps a value between renders.
// Two uses:
//   1. point at a DOM node (focus, scroll, measure, play)
//   2. keep a mutable value that must NOT cause a render (timer id, previous value)
// Rule: read and write ref.current in handlers and effects, not during render.

import { useEffect, useImperativeHandle, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// 1. DOM ref: focus, select, scroll, measure
// ---------------------------------------------------------------------------
function DomRefs() {
  const inputRef = useRef(null);
  const paragraphRef = useRef(null);
  const [size, setSize] = useState(null);

  function focusAndSelect() {
    const node = inputRef.current;
    if (!node) return;
    node.focus();
    node.select();
  }

  function measure() {
    const node = paragraphRef.current;
    if (!node) return;
    // Reading layout is an imperative job. React does not do it for you.
    setSize({ width: Math.round(node.clientWidth), height: Math.round(node.clientHeight) });
  }

  function scrollToInput() {
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div>
      <p>
        <input ref={inputRef} defaultValue="select all of this text" />{" "}
        <button onClick={focusAndSelect}>focus + select</button>{" "}
        <button onClick={scrollToInput}>scroll to it</button>
      </p>
      <p ref={paragraphRef}>
        This paragraph has a ref. Measure it with the button below. The width
        comes from the real DOM node, after layout.
      </p>
      <p>
        <button onClick={measure}>measure</button>{" "}
        {size ? `width: ${size.width}px, height: ${size.height}px` : "not measured yet"}
      </p>
      <pre>{`const inputRef = useRef(null);
<input ref={inputRef} />
inputRef.current.focus();   // only after mount: in a handler or an effect`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. A ref change does NOT render. State does.
// ---------------------------------------------------------------------------
function RefVsState() {
  const [count, setCount] = useState(0);
  const refCount = useRef(0);
  const [readout, setReadout] = useState("(not read yet)");

  function bumpRef() {
    refCount.current += 1;
    // No setState on purpose: the screen keeps the old text.
    console.log("ref count after the click:", refCount.current);
  }

  return (
    <div>
      <p>state count: {count}</p>
      <p>last value read from the ref: {readout}</p>
      <button onClick={() => setCount(count + 1)}>state +1 (renders)</button>{" "}
      <button onClick={bumpRef}>ref +1 (no render)</button>{" "}
      <button onClick={() => setReadout(String(refCount.current))}>
        read the ref now
      </button>
      <p>
        Press "ref +1" three times: the screen stays the same, the console
        changes. Then press "read the ref now" to see the real value.
      </p>
      <p>
        Use a ref when the value is not part of the UI. If the UI must change,
        use state. Never read <code>ref.current</code> during render.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Ref as an instance value: timer id, previous value, latest callback
// ---------------------------------------------------------------------------
function PreviousValue() {
  const [count, setCount] = useState(0);
  const previousRef = useRef(null);

  function next() {
    // Handler: reading and writing a ref is allowed here.
    console.log("previous count:", previousRef.current, "-> next count:", count + 1);
    previousRef.current = count;
    setCount(count + 1);
  }

  return (
    <p>
      now: {count} <button onClick={next}>+1 (check the console)</button>
    </p>
  );
  // A ref is for logic, not for the UI. To SHOW the previous value, keep it in
  // state and set it in the same handler:
  //   setPrevious(count);
  //   setCount(count + 1);
  // An effect that copies count into state would render twice (lint flags it).
}

// A callback can change on every render without restarting the interval.
function LatestCallback({ onTick }) {
  const [ticks, setTicks] = useState(0);
  const callbackRef = useRef(onTick); // starts with the current prop

  useEffect(() => {
    callbackRef.current = onTick; // keep the box fresh, no effect deps
  });

  useEffect(() => {
    const id = setInterval(() => {
      callbackRef.current(); // never a stale closure
      setTicks((current) => current + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []); // setInterval is created once

  return <p>ticks: {ticks}</p>;
}

function LatestCallbackDemo() {
  const [label, setLabel] = useState("A");
  return (
    <div>
      <p>
        <button onClick={() => setLabel(label === "A" ? "B" : "A")}>
          change the callback prop to {label === "A" ? "B" : "A"}
        </button>
      </p>
      <LatestCallback
        onTick={() => console.log("tick with the latest label:", label)}
      />
      <p>
        The interval never restarts, and the log always shows the current label.
        React 19 has <code>useEffectEvent</code> for exactly this (lesson 13).
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. React 19: a component takes `ref` as a normal prop. No forwardRef.
//    React 18 and older needed forwardRef. You will still meet it in old code.
// ---------------------------------------------------------------------------
function PlainInput({ ref, ...rest }) {
  return <input ref={ref} {...rest} />;
}

function RefProp() {
  const inputRef = useRef(null);
  return (
    <p>
      <PlainInput ref={inputRef} placeholder="ref passed as a prop" />{" "}
      <button onClick={() => inputRef.current?.focus()}>focus</button>
      <pre>{`// React 19
function PlainInput({ ref, ...rest }) {
  return <input ref={ref} {...rest} />;
}

// React 18 and older
const PlainInput = forwardRef((props, ref) => <input ref={ref} {...props} />);`}</pre>
    </p>
  );
}

// ---------------------------------------------------------------------------
// 5. Ref callback: React calls it with the node on mount.
//    React 19 also honors the cleanup function you return.
// ---------------------------------------------------------------------------
function CallbackRef() {
  const [visible, setVisible] = useState(true);

  return (
    <div>
      <button onClick={() => setVisible(!visible)}>
        {visible ? "unmount" : "mount"} the input (watch the console)
      </button>
      {visible && (
        <p>
          <input
            ref={(node) => {
              console.log("ref callback, node:", node ? "input" : "null");
              // Optional cleanup: runs before the node goes away.
              return () => console.log("ref cleanup");
            }}
          />
        </p>
      )}
      <p>
        A callback ref runs on every mount. An object ref (<code>useRef</code>)
        is set once.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. useImperativeHandle: the parent gets a small API, not the whole DOM node
// ---------------------------------------------------------------------------
function FancyInput({ ref }) {
  const inputRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => inputRef.current?.focus(),
      clear: () => {
        if (inputRef.current) inputRef.current.value = "";
      },
      read: () => inputRef.current?.value ?? "",
    }),
    []
  );

  return <input ref={inputRef} placeholder="parent controls me" />;
}

function ImperativeHandleDemo() {
  const fancyRef = useRef(null);
  const [read, setRead] = useState("");

  return (
    <div>
      <p>
        <FancyInput ref={fancyRef} />{" "}
        <button onClick={() => fancyRef.current?.focus()}>focus</button>{" "}
        <button onClick={() => fancyRef.current?.clear()}>clear</button>{" "}
        <button onClick={() => setRead(fancyRef.current?.read())}>read</button>
      </p>
      <p>parent read: {read || "(nothing read yet)"}</p>
      <p>
        Prefer props and state. Use this when the parent truly needs to drive an
        imperative thing: focus, scroll, play.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Uncontrolled input with a ref. The DOM keeps the value.
//    Use it for file inputs and for simple forms; read the value on submit.
// ---------------------------------------------------------------------------
function Uncontrolled() {
  const inputRef = useRef(null);
  const [submitted, setSubmitted] = useState(null);

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(inputRef.current?.value ?? "");
        }}
      >
        <input ref={inputRef} defaultValue="type here" />
        <button type="submit">send</button>
      </form>
      <pre>{submitted === null ? "no submit yet" : `sent: "${submitted}"`}</pre>
      <p>
        Controlled means the value lives in state. Uncontrolled means the DOM
        owns it. Pick one per field. Do not mix (value + ref reads).
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Common mistakes (comments only)
//    - reading ref.current during render: it can be null on the first render
//    - <div ref={condition ? a : null}> : the ref stays null while the condition
//      is false, so always guard with ?. or if (!node) return
//    - ref on a function component without a `ref` prop (React 19 or forwardRef)
//    - a ref for data that the UI shows: use state instead
//    - ref in a dependency array: a ref is stable, so it never triggers the effect
// ---------------------------------------------------------------------------

export default function RefsLesson() {
  return (
    <div>
      <DomRefs />
      <hr />
      <RefVsState />
      <hr />
      <PreviousValue />
      <hr />
      <LatestCallbackDemo />
      <hr />
      <RefProp />
      <hr />
      <CallbackRef />
      <hr />
      <ImperativeHandleDemo />
      <hr />
      <Uncontrolled />
    </div>
  );
}
