// Component tests: render the real component, use it like a user.
// A query starts with a role: that is what a screen reader also uses.
//   getByRole("button", { name: "Add" })
//   getByLabelText("New todo")
//   findByText(...)  waits, for something that appears later

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import TodoApp from "./TodoApp.jsx";

async function addTodo(user, text) {
  await user.type(screen.getByLabelText("New todo"), text);
  await user.click(screen.getByRole("button", { name: "Add" }));
}

describe("TodoApp", () => {
  it("shows an empty list at the start", () => {
    render(<TodoApp />);

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByText("0 remaining")).toBeTruthy();
  });

  it("adds a todo typed by the user", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await addTodo(user, "learn testing");

    expect(screen.getByRole("listitem")).toBeTruthy();
    expect(screen.getByText("learn testing")).toBeTruthy();
    expect(screen.getByText("1 remaining")).toBeTruthy();
  });

  it("adds several todos in order and clears the input", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await addTodo(user, "first");
    await addTodo(user, "second");

    // Assert the order, without depending on the exact markup of a row.
    const rows = screen.getAllByRole("listitem");
    expect(rows[0].textContent).toContain("first");
    expect(rows[1].textContent).toContain("second");
    expect(screen.getByLabelText("New todo").value).toBe("");
  });

  it("does nothing for an empty input", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });

  it("marks a todo as done and counts what is left", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await addTodo(user, "toggle me");

    await user.click(screen.getByRole("checkbox"));

    expect(screen.getByRole("checkbox").checked).toBe(true);
    expect(screen.getByText("0 remaining")).toBeTruthy();
  });

  it("filters to the active todos", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await addTodo(user, "done already");
    await addTodo(user, "still open");

    await user.click(screen.getAllByRole("checkbox")[0]); // first one is done
    await user.click(screen.getByRole("button", { name: "active" }));

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText("still open")).toBeTruthy();
    expect(screen.queryByText("done already")).toBeNull();
  });

  it("deletes a todo with its own button", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);
    await addTodo(user, "delete me");

    await user.click(screen.getByRole("button", { name: "Delete delete me" }));

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
