import { useState } from "react";
import { lessons } from "./lessons/registry.js";

// A small shell: one button per lesson, one lesson on screen.
// It is not the lesson. It only picks the file to show.
export default function App() {
  const [activeId, setActiveId] = useState(lessons[lessons.length - 1].id);
  const active = lessons.find((lesson) => lesson.id === activeId) ?? lessons[0];
  const ActiveLesson = active.Component;

  return (
    <main>
      <nav>
        {lessons.map((lesson) => (
          <button
            key={lesson.id}
            onClick={() => setActiveId(lesson.id)}
            disabled={lesson.id === activeId}
          >
            {lesson.title}
          </button>
        ))}
      </nav>
      <hr />
      <ActiveLesson />
    </main>
  );
}
