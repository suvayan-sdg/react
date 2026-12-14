export default function App() {
  return (
    <main>
      <h1>React course — starting point</h1>
      <p>
        This is the <code>main</code> branch. It is the blank starting point of
        the course. It has no CSS.
      </p>
      <p>Each topic lives on its own branch. See notes/roadmap.md.</p>
      <p>
        Switch to a lesson branch to start: <code>git branch -a</code>
      </p>
      <hr />
      <h2>The whole tree</h2>
      <pre>{`README.md
notes/roadmap.md      <- branch map + how to use this repo
index.html
src/
  main.jsx            <- createRoot + StrictMode
  App.jsx             <- the demo app
  lessons/            <- appears on lesson/01 and later`}</pre>
    </main>
  )
}
