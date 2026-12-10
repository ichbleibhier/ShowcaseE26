/* The version a person reads carries the stage ("v0.9.0 beta"); the plain number stays numeric for the App Store. */
import { APP_STAGE, versionText } from "../src/lib/version";
const appJson = require("../app.json");

test("the stage label is beta and follows the version", () => {
  expect(APP_STAGE).toBe("beta");
  expect(versionText("0.9.0")).toBe("v0.9.0 beta");
});

test("the App Store version stays plain numbers", () => {
  expect(appJson.expo.version).toMatch(/^\d+\.\d+\.\d+$/);
});
