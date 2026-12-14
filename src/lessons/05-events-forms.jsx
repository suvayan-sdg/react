// Lesson 05 — Events and forms
//
// Read this file in the editor. The page is only the output.
// React uses normal DOM events. The handler gets a React event object that
// wraps the native one (same fields, plus preventDefault/stopPropagation).
// React onChange fires on every input, like the native `input` event.

import { useState } from "react";

// ---------------------------------------------------------------------------
// 1. The event object: target vs currentTarget
//    target       = the deepest element you clicked
//    currentTarget = the element that owns the handler
// ---------------------------------------------------------------------------
function EventObject() {
  const [log, setLog] = useState("");

  function handleClick(event) {
    const tag = (element) => `<${element.tagName.toLowerCase()}>`;
    setLog(
      `type: ${event.type} | target: ${tag(event.target)} | currentTarget: ${tag(
        event.currentTarget
      )}`
    );
  }

  return (
    <div>
      <button onClick={handleClick}>
        click the word <strong>inside</strong> the button
      </button>
      <pre>{log || "click the button"}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Four ways to attach a handler. All are valid; know the difference.
// ---------------------------------------------------------------------------
function HandlerStyles() {
  const [last, setLast] = useState("none");

  function withEvent(event) {
    setLast(`named handler, event type: ${event.type}`);
  }

  function withArgument(id, event) {
    setLast(`argument handler, id: ${id}, event type: ${event.type}`);
  }

  const items = [
    { id: "a", label: "item A" },
    { id: "b", label: "item B" },
  ];

  return (
    <div>
      <p>last: {last}</p>

      {/* 1. Reference: React calls it with the event. Best for simple cases. */}
      <button onClick={withEvent}>reference</button>{" "}

      {/* 2. Arrow closure: needs a value from this render. New function per render. */}
      <button onClick={(clickEvent) => withArgument("x", clickEvent)}>
        arrow closure
      </button>{" "}

      {/* 3. bind: same, but the function identity is also new per render. */}
      <button onClick={withArgument.bind(null, "y")}>bind</button>{" "}

      {/* 4. Inline body: short side effects only. */}
      <button onClick={() => setLast("inline arrow")}>inline</button>

      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.label}{" "}
            <button onClick={() => setLast(`clicked ${item.id}`)}>pick</button>
          </li>
        ))}
      </ul>

      <pre>{`onClick={handleClick}                    // React passes the event
onClick={() => remove(item.id)}          // arrow, captures item.id
onClick={remove.bind(null, item.id)}     // bind, same result
onClick={() => setOpen(true)}            // inline body`}</pre>
      <p>
        Do not call the function while rendering: <code>onClick=&#123;remove(id)&#125;</code>{" "}
        runs it during render and stores the return value.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Forms: the browser reloads the page on submit unless you preventDefault
// ---------------------------------------------------------------------------
function SubmitBasics() {
  const [log, setLog] = useState([]);
  const [text, setText] = useState("");

  function handleSubmit(event) {
    event.preventDefault(); // stop the full page reload
    setLog((current) => [...current, `submitted "${text}"`]);
    setText("");
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input value={text} onChange={(event) => setText(event.target.value)} />
        {/* type="submit" (the default inside a form) submits the form */}
        <button type="submit">submit</button>
        {/* type="button" does NOT submit. Without type it would submit too. */}
        <button type="button" onClick={() => setLog((current) => [...current, "other button"])}>
          other action
        </button>
      </form>
      <ul>
        {log.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
      <p>
        Enter inside the input submits the form too. That is good: keep it
        working, and handle everything in <code>onSubmit</code>.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Controlled form with ONE state object and ONE change handler
//    `name` on each field picks the key. This is the pattern to use at work.
// ---------------------------------------------------------------------------
const emptyDraft = { name: "", email: "", role: "viewer", bio: "", newsletter: true };

function OneObjectForm() {
  const [values, setValues] = useState(emptyDraft);
  const [saved, setSaved] = useState(null);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setValues((current) => ({
      ...current,
      // checkbox reports checked (boolean), everything else reports value (string)
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSaved({ ...values });
    setValues(emptyDraft);
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <p>
          <input name="name" value={values.name} onChange={handleChange} placeholder="name" />{" "}
          <input name="email" value={values.email} onChange={handleChange} placeholder="email" />{" "}
          <select name="role" value={values.role} onChange={handleChange}>
            <option value="viewer">viewer</option>
            <option value="editor">editor</option>
            <option value="admin">admin</option>
          </select>
        </p>
        <p>
          <textarea name="bio" value={values.bio} onChange={handleChange} rows={2} cols={30} placeholder="bio" />
        </p>
        <p>
          <label>
            <input
              type="checkbox"
              name="newsletter"
              checked={values.newsletter}
              onChange={handleChange}
            />{" "}
            newsletter
          </label>
        </p>
        <button type="submit">save</button>
      </form>
      <pre>{saved ? JSON.stringify(saved, null, 2) : "submit to see the values"}</pre>
      <pre>{`function handleChange(event) {
  const { name, value, type, checked } = event.target;
  setValues((current) => ({
    ...current,
    [name]: type === "checkbox" ? checked : value,
  }));
}`}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. Radio group, checkbox array, number, and the empty-string trap
// ---------------------------------------------------------------------------
const hobbies = ["code", "music", "sport", "reading"];

function OtherInputs() {
  const [plan, setPlan] = useState("free"); // radio: one string
  const [picked, setPicked] = useState(["code"]); // checkbox group: an array
  const [age, setAge] = useState(""); // number input still gives a string

  function toggleHobby(value) {
    setPicked((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  }

  return (
    <div>
      <p>
        plan:{" "}
        {["free", "pro", "team"].map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="plan"
              value={option}
              checked={plan === option}
              onChange={(event) => setPlan(event.target.value)}
            />{" "}
            {option}{" "}
          </label>
        ))}
      </p>

      <p>
        hobbies:{" "}
        {hobbies.map((hobby) => (
          <label key={hobby}>
            <input
              type="checkbox"
              checked={picked.includes(hobby)}
              onChange={() => toggleHobby(hobby)}
            />{" "}
            {hobby}{" "}
          </label>
        ))}
      </p>

      <p>
        <input
          type="number"
          value={age}
          onChange={(event) => setAge(event.target.value)}
          placeholder="age"
        />{" "}
        stored as: {JSON.stringify(age)}{" "}
        <button
          onClick={() => {
            // Number("") is 0, so an empty field becomes 0 if you are not careful.
            const parsed = age === "" ? null : Number(age);
            console.log("parsed age:", parsed);
          }}
        >
          parse (check the console)
        </button>
      </p>
      <p>
        plan = {plan}, picked = {picked.join(", ") || "none"}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Validation: one validate() function, errors derived on submit
// ---------------------------------------------------------------------------
const emptySignup = { name: "", email: "", age: "" };

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = "Name is required";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) errors.email = "That email looks wrong";
  if (values.age === "") errors.age = "Age is required";
  else if (Number(values.age) < 18) errors.age = "You must be 18 or older";
  return errors;
}

function ValidatedForm() {
  const [values, setValues] = useState(emptySignup);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(null);

  const errors = validate(values); // derived, not stored

  function showError(field) {
    // Do not shout at the user before they typed anything.
    return (touched[field] || submitted) && errors[field];
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleBlur(event) {
    setTouched((current) => ({ ...current, [event.target.name]: true }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      // Move the user to the first problem.
      const first = Object.keys(errors)[0];
      event.currentTarget.elements[first]?.focus();
      return;
    }
    setDone({ ...values });
    setValues(emptySignup);
    setTouched({});
    setSubmitted(false);
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate>
        <p>
          <input
            name="name"
            value={values.name}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="name"
          />{" "}
          {showError("name") && <span>{"<-"} {errors.name}</span>}
        </p>
        <p>
          <input
            name="email"
            value={values.email}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="email"
          />{" "}
          {showError("email") && <span>{"<-"} {errors.email}</span>}
        </p>
        <p>
          <input
            name="age"
            value={values.age}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="age"
          />{" "}
          {showError("age") && <span>{"<-"} {errors.age}</span>}
        </p>
        <button type="submit" disabled={Object.keys(errors).length > 0 && submitted}>
          sign up
        </button>
      </form>
      <pre>{done ? `signed up: ${JSON.stringify(done)}` : "not submitted"}</pre>
      <p>
        Errors are computed on every render from the values. Nothing is stored
        twice. The submit button is disabled only after a failed submit, so the
        user still gets the messages.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Uncontrolled form with FormData. No state per field, no onChange.
//    Use it for simple forms, and for file inputs (files cannot be controlled).
// ---------------------------------------------------------------------------
function FormDataForm() {
  const [result, setResult] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setResult(data);
    form.reset(); // uncontrolled fields keep their DOM value, so reset them
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input name="title" placeholder="title" defaultValue="Untitled" />
        <input name="file" type="file" />
        <button type="submit">upload</button>
      </form>
      <pre>{result ? JSON.stringify(result, null, 2) : "submit to read the fields"}</pre>
      <p>
        FormData cannot read a file's content into state, so file inputs stay
        uncontrolled and you read <code>file</code> from the form data.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. stopPropagation: a click inside a clickable parent
// ---------------------------------------------------------------------------
function NestedClicks() {
  const [log, setLog] = useState([]);

  return (
    <div
      onClick={() => setLog((current) => [...current, "row clicked"])}
    >
      <p>row (click anywhere here)</p>
      <button
        onClick={(event) => {
          event.stopPropagation(); // stop the event from reaching the row
          setLog((current) => [...current, "button clicked (stopped)"]);
        }}
      >
        button: stopPropagation
      </button>{" "}
      <button onClick={() => setLog((current) => [...current, "button clicked (bubbles)"])}>
        button: bubbles
      </button>
      <p>log: {log.join(" | ") || "empty"}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 9. Common mistakes (comments only)
//    - value="x" without onChange  -> the input becomes read-only, React warns.
//    - onChange={setName}          -> the handler gets the event, not the text.
//      Use onChange={(event) => setName(event.target.value)}.
//    - defaultValue plus value     -> pick one. value = controlled.
//    - `checked` on a radio without a `name` group: the browser cannot group them.
//    - In an async handler, state values are the ones from the render that
//      created the handler. Read from the event, or use an updater.
//    - event.persist() is not needed any more (React 17+ has no event pooling).
// ---------------------------------------------------------------------------

export default function EventsAndFormsLesson() {
  return (
    <div>
      <EventObject />
      <hr />
      <HandlerStyles />
      <hr />
      <SubmitBasics />
      <hr />
      <OneObjectForm />
      <hr />
      <OtherInputs />
      <hr />
      <ValidatedForm />
      <hr />
      <FormDataForm />
      <hr />
      <NestedClicks />
    </div>
  );
}
