import { plainFail } from "../src/lib/plainfail";

test("the phone's network errors become one plain sentence", () => {
  for (const m of ["Network request failed", "Failed to fetch", "Load failed"]) {
    expect(plainFail(new TypeError(m))).toBe("No connection. Your log is safe on this phone; try again when you are online.");
  }
});
test("the service's own sentence is kept, and an empty error still says something", () => {
  expect(plainFail(new Error("That ID and key do not match an account."))).toBe("That ID and key do not match an account.");
  expect(plainFail(null)).toMatch(/Nothing was lost/);
  expect(plainFail(undefined, "The account could not be deleted.")).toBe("The account could not be deleted.");
});
