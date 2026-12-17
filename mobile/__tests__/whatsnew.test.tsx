/* WHAT CHANGED (index.html openWhatsNew). The release notes are the web's own NEWS, read off the
   engine, so the two surfaces cannot drift. These tests check that they arrive, that the markup in
   them is never shown as text, that the one web-only entry is dropped, and that reading them leaves
   the same mark the web leaves.

   Each test carries a CONTROL, because an empty notes list and a reader that returns nothing look
   the same from outside. */
import { render, screen, fireEvent, act } from "@testing-library/react-native";
import { createEngine } from "@element26/core";
import { WhatsNewSheet } from "../src/ui/news/WhatsNew";
import { newsFacts, newsSeen, markNewsSeen } from "../src/ui/news/news";

jest.setTimeout(30000);

test("the web's notes arrive, numbered, with no markup shown as text", () => {
  const f = newsFacts();
  expect(f.version).toMatch(/^\d{4}\.\d{2}\.\d{2}/);
  expect(f.sections.length).toBeGreaterThan(5);
  f.sections.forEach((s, i) => {
    expect(s.n).toBe(i + 1);
    expect(s.head.length).toBeGreaterThan(2);
    expect(s.head).not.toMatch(/[<>]/);
    expect(s.paras.length).toBeGreaterThan(0);
    s.paras.forEach((p) => p.forEach((r) => expect(r.text).not.toMatch(/[<>]/)));
  });
  /* the notes carry bold, so a reader that dropped the markup rather than reading it would
     return no bold run anywhere */
  const bold = f.sections.some((s) => s.paras.some((p) => p.some((r) => r.bold)));
  expect(bold).toBe(true);
  /* CONTROL: the engine's own NEWS is longer than what the phone shows, because one entry is
     dropped on purpose. If nothing were being dropped these two would be equal. */
  const raw = (createEngine({}) as any).NEWS;
  expect(Array.isArray(raw)).toBe(true);
  expect(f.sections.length).toBe(raw.length - 1);
  expect(raw.map((x: any) => String(x.k))).toContain("Element 26 is moving");
  expect(f.sections.map((s) => s.head)).not.toContain("Element 26 is moving");
});

test("seen is kept against the version the notes are about", () => {
  const E = createEngine({}) as any;
  expect(newsSeen({})).toBe(false);
  expect(newsSeen({ seenNews: E.NEWS_FOR })).toBe(true);
  const marked = markNewsSeen({ units: "kg" });
  expect(marked.seenNews).toBe(E.NEWS_FOR);
  expect(marked.units).toBe("kg");           // marking seen touches nothing else
  expect(newsSeen(marked)).toBe(true);
  /* CONTROL: an older mark is not seen, which is what makes new notes reopen at all. */
  expect(newsSeen({ seenNews: "2000.01.01.1" })).toBe(false);
});

test("the sheet draws the notes and closes", async () => {
  const onClose = jest.fn();
  await render(<WhatsNewSheet visible onClose={onClose} />);
  expect(screen.getByTestId("news-sec-1")).toBeTruthy();
  /* the web's safe line, which one of the notes also repeats, so there is more than one */
  expect(screen.getAllByText(/Nothing you logged has changed/).length).toBeGreaterThan(0);
  /* the closing card is the caller's to offer, and this one did not offer it */
  expect(screen.queryByTestId("news-build")).toBeNull();
  await act(async () => { fireEvent.press(screen.getByTestId("news-close")); });
  expect(onClose).toHaveBeenCalled();
});

test("hidden, the sheet draws nothing", async () => {
  /* CONTROL for the test above: the same sheet, not visible, draws none of it, so those
     assertions are about this sheet and not about something else on the screen. */
  await render(<WhatsNewSheet visible={false} onClose={() => {}} />);
  expect(screen.queryByTestId("news-sec-1")).toBeNull();
  expect(screen.queryByTestId("news-close")).toBeNull();
});

test("the builder offer is drawn only when the caller passes one", async () => {
  const onBuild = jest.fn();
  await render(<WhatsNewSheet visible onClose={() => {}} onBuild={onBuild} />);
  await act(async () => { fireEvent.press(screen.getByTestId("news-build")); });
  expect(onBuild).toHaveBeenCalled();
  /* CONTROL above: the same sheet without onBuild has no such button. */
});
