/* The Record Book as a route component. NOT in src/app on purpose: an undeclared route there is picked as the initial route and breaks every router test until _layout.tsx declares it. The lead adds src/app/records.tsx (re-export) and the Stack.Screen; see handoff/lanes/L1.md. */
import { router } from "expo-router";
import { RecordBook } from "./RecordBook";

export default function RecordsRoute() {
  return <RecordBook onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} />;
}
