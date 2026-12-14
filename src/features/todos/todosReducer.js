// Pure logic, no React. This is the easiest and most valuable code to test:
// given a state and an action, the next state must be exact.

export const FILTERS = ["all", "active", "done"];

export const initialTodoState = { items: [], filter: "all" };

export function todosReducer(state, action) {
  switch (action.type) {
    case "added": {
      const text = action.text.trim();
      if (!text) return state; // no empty todos, no new object
      return {
        ...state,
        items: [...state.items, { id: action.id, text, done: false }],
      };
    }

    case "toggled":
      return {
        ...state,
        items: state.items.map((todo) =>
          todo.id === action.id ? { ...todo, done: !todo.done } : todo
        ),
      };

    case "removed":
      return {
        ...state,
        items: state.items.filter((todo) => todo.id !== action.id),
      };

    case "cleared":
      return { ...state, items: state.items.filter((todo) => !todo.done) };

    case "filterChanged":
      if (!FILTERS.includes(action.filter)) return state;
      return { ...state, filter: action.filter };

    default:
      return state;
  }
}

// Selectors: pure functions, so the tests can check them directly.
export function selectVisible(state) {
  if (state.filter === "active") return state.items.filter((todo) => !todo.done);
  if (state.filter === "done") return state.items.filter((todo) => todo.done);
  return state.items;
}

export function selectRemaining(state) {
  return state.items.filter((todo) => !todo.done).length;
}
