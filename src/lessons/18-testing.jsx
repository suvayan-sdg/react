// Lesson 18 — Testing
//
// Read this file, then read the real test files:
//   src/features/todos/todosReducer.test.js   pure logic
//   src/features/todos/TodoApp.test.jsx       component, used like a user
//   src/hooks/useToggle.test.jsx              hook, with renderHook
//
// Commands:
//   npm test                  all tests, once
//   npm run test:watch        re-run on change
//   npx vitest run src/hooks/useToggle.test.jsx     one file
//
// Tools: vitest (runner), @testing-library/react (render + queries),
// @testing-library/user-event (real typing and clicking), jsdom (a DOM in Node).
//
// The live part at the bottom runs the same checks as the unit test file, in
// the browser, so you can see the shape of a test without leaving the page.

import { useState } from "react";
import {
  FILTERS,
  initialTodoState,
  selectRemaining,
  selectVisible,
  todosReducer,
} from "../features/todos/todosReducer.js";

// ---------------------------------------------------------------------------
// 1. What to test, in order of value per minute
//    a. pure functions: reducers, selectors, formatters, validation
//       fast, stable, no DOM. Most of your logic should be down here.
//    b. hooks with real logic: debounce, fetch, form state. renderHook.
//    c. components: the user flow of a screen, through roles and labels.
//       "I can add a todo, tick it, filter it, delete it."
//    d. a few end-to-end tests for money paths: login, checkout, signup.
//
//    Not worth testing: that useState works, that a div has a class, that the
//    library you installed works. Do not test the implementation.
//    Test the contract: the input, the output, the visible behavior.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 2. A unit test, in the same shape as the real file
// ---------------------------------------------------------------------------
const unitTestSnippet = `import { describe, expect, it } from "vitest";
import { todosReducer } from "./todosReducer.js";

describe("todosReducer", () => {
  it("adds a todo", () => {
    const next = todosReducer(
      { items: [], filter: "all" },
      { type: "added", id: 1, text: "learn" }
    );

    expect(next.items).toEqual([{ id: 1, text: "learn", done: false }]);
  });

  it("returns the same state for an empty text", () => {
    const state = { items: [], filter: "all" };
    expect(todosReducer(state, { type: "added", id: 2, text: "  " })).toBe(state);
  });
});`;

// ---------------------------------------------------------------------------
// 3. A component test
//    Query by role and label, act like a user, assert what is on screen.
// ---------------------------------------------------------------------------
const componentTestSnippet = `import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import TodoApp from "./TodoApp.jsx";

it("adds a todo typed by the user", async () => {
  const user = userEvent.setup();
  render(<TodoApp />);

  await user.type(screen.getByLabelText("New todo"), "learn testing");
  await user.click(screen.getByRole("button", { name: "Add" }));

  expect(screen.getByText("learn testing")).toBeTruthy();
  expect(screen.getByText("1 remaining")).toBeTruthy();
});`;

// ---------------------------------------------------------------------------
// 4. A hook test with renderHook
// ---------------------------------------------------------------------------
const hookTestSnippet = `import { act, renderHook } from "@testing-library/react";

it("flips on each toggle", () => {
  const { result } = renderHook(() => useToggle());

  act(() => result.current.toggle());
  expect(result.current.value).toBe(true);
});`;

// ---------------------------------------------------------------------------
// 5. Mocking a module
//    Mock the network, not React. The mock API is a module like any other.
// ---------------------------------------------------------------------------
const mockingSnippet = `import { vi } from "vitest";
import { listUsers } from "../api/mockApi.js";

// Replace one export for one test file.
vi.mock("../api/mockApi.js", () => ({
  listUsers: vi.fn(),
}));

it("shows the users from the API", async () => {
  listUsers.mockResolvedValue([{ id: 1, name: "Ada" }]);

  render(<UserList />);

  expect(await screen.findByText("Ada")).toBeTruthy();
});`;

// ---------------------------------------------------------------------------
// 6. Query cheat sheet (comments only)
//    getBy   -> must exist now, throws if not
//    queryBy -> may not exist, returns null, use it for "is NOT there"
//    findBy  -> waits (async), use it for "appears after the request"
//
//    Priority: getByRole (with name) > getByLabelText > getByPlaceholderText >
//              getByText > getByDisplayValue > getByTestId (last resort)
//
//    fireEvent is a raw DOM event. userEvent is a real interaction: it types
//    character by character, clicks with pointer events, respects disabled
//    elements. Use userEvent.
//
//    Do not use snapshots for UI pages. They pass when the output changes in a
//    harmless way, and fail on a whitespace change. Assert behavior instead.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// 7. The same checks as the unit tests, run live in the browser.
//    This is not a test runner. It shows what an assertion is.
// ---------------------------------------------------------------------------
function isDeepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

const checks = [
  {
    name: "adds a todo",
    state: initialTodoState,
    action: { type: "added", id: 1, text: "learn testing" },
    expected: {
      items: [{ id: 1, text: "learn testing", done: false }],
      filter: "all",
    },
  },
  {
    name: "ignores empty text",
    state: initialTodoState,
    action: { type: "added", id: 2, text: "   " },
    expected: { items: [], filter: "all" },
  },
  {
    name: "toggles a todo",
    state: { items: [{ id: 1, text: "a", done: false }], filter: "all" },
    action: { type: "toggled", id: 1 },
    expected: { items: [{ id: 1, text: "a", done: true }], filter: "all" },
  },
  {
    name: "removes a todo",
    state: { items: [{ id: 1, text: "a", done: false }], filter: "all" },
    action: { type: "removed", id: 1 },
    expected: { items: [], filter: "all" },
  },
  {
    name: "clears done todos",
    state: {
      items: [
        { id: 1, text: "a", done: true },
        { id: 2, text: "b", done: false },
      ],
      filter: "all",
    },
    action: { type: "cleared" },
    expected: { items: [{ id: 2, text: "b", done: false }], filter: "all" },
  },
  {
    name: "rejects an unknown filter",
    state: initialTodoState,
    action: { type: "filterChanged", filter: "everything" },
    expected: { items: [], filter: "all" },
  },
];

function LiveChecks() {
  const [results, setResults] = useState([]);

  function run() {
    setResults(
      checks.map((check) => {
        const actual = todosReducer(check.state, check.action);
        return {
          name: check.name,
          pass: isDeepEqual(actual, check.expected),
          detail: `${JSON.stringify(actual)} vs ${JSON.stringify(check.expected)}`,
        };
      })
    );
  }

  const filters = FILTERS.join(", ");
  const sample = {
    items: [
      { id: 1, text: "a", done: false },
      { id: 2, text: "b", done: true },
    ],
    filter: "active",
  };

  return (
    <div>
      <p>
        filters: {filters} — visible: {selectVisible(sample).length} — remaining:{" "}
        {selectRemaining(sample)}
      </p>
      <button onClick={run}>run the reducer checks</button>
      <ul>
        {results.map((result) => (
          <li key={result.name}>
            {result.pass ? "pass" : "FAIL"} — {result.name}
            {result.pass ? "" : ` (${result.detail})`}
          </li>
        ))}
      </ul>
      <p>
        The same table in a real runner gives you a stack trace, a watch mode and
        a CI result. The assertions are identical.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 8. Practical rules (comments only)
//    - Test a behavior, not a line. "adds a todo" beats "calls setDraft".
//    - One reason to fail per test. If the name has "and", split it.
//    - Build the state you need with a factory. Do not copy 20 lines per test.
//    - Use real values where you can (the real reducer, the real form). Mock
//      only the slow or unstable edge: network, clock, random, browser API.
//    - Test the failure paths: 401, 500, empty list, empty input, double click.
//    - Run the tests in CI on every push. A test nobody runs does not exist.
//    - Coverage is a hint, not a goal. 100% coverage of a wrong rule is still wrong.
// ---------------------------------------------------------------------------

export default function TestingLesson() {
  return (
    <div>
      <LiveChecks />
      <h3>Unit test (src/features/todos/todosReducer.test.js)</h3>
      <pre>{unitTestSnippet}</pre>
      <h3>Component test (src/features/todos/TodoApp.test.jsx)</h3>
      <pre>{componentTestSnippet}</pre>
      <h3>Hook test (src/hooks/useToggle.test.jsx)</h3>
      <pre>{hookTestSnippet}</pre>
      <h3>Mocking a module</h3>
      <pre>{mockingSnippet}</pre>
      <p>
        <code>npm test</code> runs all three files.
      </p>
    </div>
  );
}
