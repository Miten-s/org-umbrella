import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "@/mocks/server";

// react-loader-spinner builds its styled components at import time against a
// `styled` shim that jsdom's ESM interop resolves to a non-callable object
// ("be.div is not a function"), so merely importing LoadingSpinner failed a
// whole suite. The spinner has no behaviour worth asserting — stub it.
vi.mock("react-loader-spinner", () => ({
  RotatingLines: () => null,
  ThreeDots: () => null,
  Oval: () => null
}));

// globals:false → RTL's automatic cleanup isn't wired up; do it explicitly so
// rendered DOM (incl. portals) doesn't leak between tests.
afterEach(() => cleanup());

// Mock lims-service for integration tests. `bypass` leaves every other request
// alone, so tests that don't touch LIMS are unaffected.
beforeAll(() => server.listen({ onUnhandledRequest: "bypass" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
