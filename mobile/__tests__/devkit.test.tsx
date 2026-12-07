import { render, screen, fireEvent } from "@testing-library/react-native";
import * as fs from "fs";
import * as path from "path";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { DevKitLink } from "../src/ui/dev/DevKitLink";

const M = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, bottom: 34, left: 0, right: 0 } };

it("in a dev build the link opens the style guide and closes it", async () => {
  await render(<SafeAreaProvider initialMetrics={M}><DevKitLink /></SafeAreaProvider>);
  expect(screen.queryByTestId("styleguide")).toBeNull();
  await fireEvent.press(screen.getByTestId("open-dev-kit"));
  expect(screen.getByTestId("styleguide")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("close-dev-kit"));
  expect(screen.queryByTestId("styleguide")).toBeNull();
});

it("Settings mounts the link only behind __DEV__", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "app", "settings.tsx"), "utf8");
  expect(src).toMatch(/\{__DEV__ \? <DevKitLink \/> : null\}/);
});
