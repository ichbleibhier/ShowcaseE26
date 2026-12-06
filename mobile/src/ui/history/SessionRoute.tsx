/* The session detail as a route component. NOT in src/app on purpose, as for the Record Book: an
   undeclared route there breaks every router test until _layout.tsx declares it. The lead adds
   src/app/session.tsx (re-export) and the Stack.Screen; see handoff/lanes/L12.md. */
import { router, useLocalSearchParams } from "expo-router";
import { SessionDetail } from "./SessionDetail";

export default function SessionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SessionDetail id={id} onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} />;
}
