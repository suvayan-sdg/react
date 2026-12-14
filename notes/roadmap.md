# React course roadmap

Each topic is a git branch. Branches stack: `lesson/02` contains lesson 01 too.
`main` stays the blank starting point.

## Branches

| Branch | Topic |
| --- | --- |
| `main` | Starting point. Blank app, no CSS. |
| `lesson/01-jsx` | JSX: expressions, attributes, fragments, conditionals, lists and keys |
| `lesson/02-components-props` | Components, props, `children`, composition, prop drilling |
| `lesson/03-state` | `useState` in depth: updater functions, objects, arrays, batching, lazy init |
| `lesson/04-effects` | `useEffect`: deps, cleanup, timers, subscriptions, fetch |
| `lesson/05-events-forms` | Events, controlled inputs, forms, validation |
| `lesson/06-state-shape` | Lifting state, derived state, single source of truth, reducers lite |
| `lesson/07-refs` | `useRef`: DOM access, mutable values, avoiding re-render |
| `lesson/08-context` | `createContext`, `useContext`, provider pattern, no prop drilling |
| `lesson/09-reducer` | `useReducer`: actions, reducers, state machines |
| `lesson/10-performance` | `React.memo`, `useMemo`, `useCallback`, reconciliation and keys |
| `lesson/11-custom-hooks` | Writing reusable hooks, rules of hooks, hook composition |
| `lesson/12-portals-boundaries` | `createPortal`, error boundaries, `key` to reset state |
| `lesson/13-forms-actions` | React 19: `useActionState`, `<form action>`, `useOptimistic`, `useTransition` |
| `lesson/14-mock-backend` | Mock backend: extend `src/api/mockApi.js` (CRUD, auth, pagination) |
| `lesson/15-data-fetching` | Loading/error states, `AbortController`, race conditions, cache hook |
| `lesson/16-suspense-lazy` | `lazy`, `Suspense`, `startTransition`, code splitting |
| `lesson/17-structure` | File structure, component API design, accessibility checklist |
| `lesson/18-testing` | (Optional) Testing library, what pros actually test |

## How a lesson branch looks

- `src/lessons/NN-topic.jsx` — the lesson demo, plain JSX, no CSS.
- `src/lessons/registry.js` — list of demos shown in the nav.
- `src/App.jsx` — small shell: buttons that switch the active demo.

Run `npm run dev` on any branch. The page shows the lesson. Read the
comments in the lesson file next to the browser output.

## Mock backend

There is no server. `src/api/mockApi.js` holds an in-memory fake API: fake
latency, fake users, fake errors, AbortSignal support. It returns promises
exactly like `fetch` would, so later you can swap in a real URL.
