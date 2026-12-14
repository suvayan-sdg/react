# React course

A hands-on React course. No CSS. Plain JSX, HTML and React only. The backend
is mocked in later lessons.

## Start

```
npm install
npm run dev     # the lessons in the browser
npm test        # the lesson 18 test suite
```

## Branches

`main` is the blank starting point. Every topic is its own branch, and branches
stack (lesson 03 contains 01 and 02). See [notes/roadmap.md](notes/roadmap.md)
for the full list.

```
git branch -a                 # see the branches
git switch lesson/01-jsx      # go to a lesson
git switch -                  # go back
```

The page has a button per lesson. Open the lesson file in `src/lessons/` and read
the comments next to the output in the browser.

## What this repo teaches

JSX, components, props, state, effects, events, forms, refs, context, reducers,
performance, custom hooks, portals, error boundaries, React 19 actions, a mock
backend, data fetching, Suspense, structure and testing.
