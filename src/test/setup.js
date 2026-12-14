// Runs before every test file.
// Testing Library does not clean up by itself when `globals` is false, so the
// DOM would keep every render from the previous test.
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});
