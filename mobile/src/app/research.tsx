/* Research (mobile/src/ui/research, lane L11): the feed, a paper, and Saved/Read, one route. */
import { router } from "expo-router";
import ResearchScreen from "../ui/research/ResearchScreen";

export default function Research() {
  return <ResearchScreen onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))} />;
}
