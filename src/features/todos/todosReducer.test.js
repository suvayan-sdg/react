// Pure logic tests: no DOM, no React, milliseconds.
// Run all: npm test
// Run this file: npx vitest run src/features/todos/todosReducer.test.js

import { describe, expect, it } from "vitest";
import {
  initialTodoState,
  selectRemaining,
  selectVisible,
  todosReducer,
} from "./todosReducer.js";

// A factory keeps every test focused on the part it checks.
function stateWithTodos() {
  return {
    items: [
      { id: 1, text: "write tests", done: false },
      { id: 2, text: "ship it", done: true },
    ],
    filter: "all",
  };
}

describe("todosReducer", () => {
  it("starts empty", () => {
    expect(initialTodoState).toEqual({ items: [], filter: "all" });
  });

  it("adds a todo", () => {
    const next = todosReducer(initialTodoState, { type: "added", id: 1, text: "learn" });

    expect(next.items).toEqual([{ id: 1, text: "learn", done: false }]);
  });

  it("ignores an empty todo and returns the same object", () => {
    const state = stateWithTodos();
    const next = todosReducer(state, { type: "added", id: 9, text: "   " });

    expect(next).toBe(state); // same reference: React will not re-render
    expect(next.items).toHaveLength(2);
  });

  it("does not change the old state when adding", () => {
    const state = stateWithTodos();
    const before = JSON.parse(JSON.stringify(state));

    todosReducer(state, { type: "added", id: 3, text: "third" });

    expect(state).toEqual(before); // the reducer is pure
  });

  it("toggles only the matching todo", () => {
    const next = todosReducer(stateWithTodos(), { type: "toggled", id: 1 });

    expect(next.items[0].done).toBe(true);
    expect(next.items[1].done).toBe(true);
  });

  it("removes a todo", () => {
    const next = todosReducer(stateWithTodos(), { type: "removed", id: 2 });

    expect(next.items.map((todo) => todo.id)).toEqual([1]);
  });

  it("clears the done todos", () => {
    const next = todosReducer(stateWithTodos(), { type: "cleared" });

    expect(next.items.map((todo) => todo.text)).toEqual(["write tests"]);
  });

  it("ignores an unknown filter and an unknown action", () => {
    const state = stateWithTodos();

    expect(todosReducer(state, { type: "filterChanged", filter: "nope" })).toBe(state);
    expect(todosReducer(state, { type: "whatever" })).toBe(state);
  });
});

describe("selectors", () => {
  it("filters active and done", () => {
    expect(selectVisible({ ...stateWithTodos(), filter: "active" })).toHaveLength(1);
    expect(selectVisible({ ...stateWithTodos(), filter: "done" })).toHaveLength(1);
    expect(selectVisible(stateWithTodos())).toHaveLength(2);
  });

  it("counts the remaining todos", () => {
    expect(selectRemaining(stateWithTodos())).toBe(1);
  });
});
