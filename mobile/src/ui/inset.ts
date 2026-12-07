/* THE ONE BOTTOM INSET (redesign Phase A). The floating tab bar overlays every tab screen, so each tab screen's
   scrolling content takes this as its bottom padding: tab bar height + safe area + a breath. Never a screen's own number.
     <ScrollView contentContainerStyle={{ paddingBottom: useTabInset() }} />
   Screens that are not under the tab bar (workout, settings, finished...) keep PAGE_BOTTOM. */
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tabBarHeight, tabInset } from "./tokens";

export const useTabInset = (): number => tabInset(useSafeAreaInsets().bottom);
export const useTabBarHeight = (): number => tabBarHeight(useSafeAreaInsets().bottom);
