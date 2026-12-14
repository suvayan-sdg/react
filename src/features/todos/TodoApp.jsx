// A small screen built the way the earlier lessons teach:
// state in one reducer, derived values in render, semantic HTML for the tests.

import { useReducer, useState } from "react";
import {
  FILTERS,
  initialTodoState,
  selectRemaining,
  selectVisible,
  todosReducer,
} from "./todosReducer.js";

let nextId = 1;

export default function TodoApp() {
  const [state, dispatch] = useReducer(todosReducer, initialTodoState);
  const [draft, setDraft] = useState("");

  const visible = selectVisible(state);
  const remaining = selectRemaining(state);

  return (
    <section aria-label="Todos">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          dispatch({ type: "added", id: nextId++, text: draft });
          setDraft("");
        }}
      >
        <label htmlFor="todo-input">New todo</label>{" "}
        <input
          id="todo-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />{" "}
        <button type="submit">Add</button>
      </form>

      <p>{remaining} remaining</p>

      <ul>
        {visible.map((todo) => (
          <li key={todo.id}>
            <label>
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => dispatch({ type: "toggled", id: todo.id })}
              />{" "}
              {todo.text}
            </label>{" "}
            <button
              type="button"
              aria-label={`Delete ${todo.text}`}
              onClick={() => dispatch({ type: "removed", id: todo.id })}
            >
              x
            </button>
          </li>
        ))}
      </ul>

      <div role="group" aria-label="Filter">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            type="button"
            aria-pressed={state.filter === filter}
            onClick={() => dispatch({ type: "filterChanged", filter })}
          >
            {filter}
          </button>
        ))}
      </div>
    </section>
  );
}
