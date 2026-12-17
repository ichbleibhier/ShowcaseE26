/* NOT ABOUT THE RAMP-BACK QUESTION.

   The shared fixture's last session is weeks old, so a return-from-break offer is
   genuinely due on it. Since that question moved to the Start button
   (src/ui/rampback/useRampGate.tsx) it stands between Start and the workout screen, which
   is the point of it; a test that only wants to BE in a workout says so by switching the
   feature off, rather than driving a sheet it is not about and breaking the day somebody
   changes that sheet's steps.

   The question's own behaviour at Start is proved in __tests__/rampgate.test.tsx and
   __tests__/rampback.test.tsx, and the whole feature in tests/specs/rampback.mjs.

   Takes a copy: several suites seed straight from the shared fixture object. */
export function noRamp<T>(state: T): T {
  const s: any = JSON.parse(JSON.stringify(state));
  s.prefs = Object.assign({}, s.prefs, { returnFromBreak: false });
  return s as T;
}
