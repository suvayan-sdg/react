# React course roadmap

Each topic is a git branch. Branches stack: `lesson/17` contains every lesson
before it. `main` stays the blank starting point.

## Branches

| Branch | Topic | State |
| --- | --- | --- |
| `main` | Starting point. Blank app, no CSS. | done |
| `lesson/01-jsx` | JSX: expressions, attributes, fragments, conditionals, lists and keys | done |
| `lesson/02-components-props` | Components, props, `children`, composition, prop drilling | done |
| `lesson/03-state` | `useState`: snapshot, batching, objects, arrays, lazy init | done |
| `lesson/04-effects` | `useEffect`: deps, cleanup, timers, abort, race conditions | done |
| `lesson/05-events-forms` | Events, controlled inputs, one-object form, validation | done |
| `lesson/06-state-shape` | Lifting state, derived state, ids vs copies, status strings | done |
| `lesson/07-refs` | `useRef`: DOM, instance values, ref prop, imperative handle | done |
| `lesson/08-context` | `createContext`, custom hook, split contexts, value identity | done |
| `lesson/09-reducer` | `useReducer`: actions, pure reducers, state machines, tests | done |
| `lesson/10-performance` | `memo`, `useMemo`, `useCallback`, `useDeferredValue`, Profiler | done |
| `lesson/11-custom-hooks` | `useToggle`, `useLocalStorage`, `useFetch`, `useForm`, `useInterval` | done |
| `lesson/12-portals-boundaries` | Portals, modals, toasts, error boundaries, reset by key | done |
| `lesson/13-forms-actions` | React 19: form actions, `useActionState`, `useOptimistic`, `useEffectEvent`, `use` | done |
| `lesson/14-mock-backend` | Mock backend: CRUD, pagination, auth, retry, fetch client | done |
| `lesson/15-data-fetching` | Query cache with dedupe, staleTime, invalidate | done |
| `lesson/16-suspense-lazy` | `lazy`, `Suspense`, `startTransition`, preload, failing chunk | done |
| `lesson/17-structure-a11y` | Component API design, a11y, folder structure, checklist | done |
| `lesson/18-testing` | Vitest, Testing Library, `renderHook`, what to test | done |

## How a lesson branch looks

- `src/lessons/NN-topic.jsx` — the lesson: working code, comments, no prose page.
- `src/lessons/registry.js` — list of demos shown in the nav.
- `src/App.jsx` — small shell: buttons that switch the active demo.

Run `npm run dev` on any branch. Read the lesson file in the editor; the page
is only the output.

## Mock backend

`src/api/mockApi.js` is a fake server: in-memory data, latency, HTTP-like
errors, AbortSignal, tokens, posts CRUD with pagination. `src/api/http.js` is
the same API written with `fetch`, for the swap later.

## Rules of the course

- No CSS. Inline `style` only where a demo needs it.
- Comments carry the explanation. Short labels in the output only.
- Every demo must run. `npm test`, `npm run build` and `npx eslint src` must pass.

## Tests

```
npm test            # 21 tests: reducer, component, hook
npm run test:watch
```

- `src/features/todos/todosReducer.test.js` — pure logic
- `src/features/todos/TodoApp.test.jsx` — the screen, used like a user
- `src/hooks/useToggle.test.jsx` — a hook with `renderHook`
