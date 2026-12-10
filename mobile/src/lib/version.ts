import Constants from "expo-constants";

/* The stage the app is at, shown after the version wherever a person reads it
   ("v0.9.0 beta"). A label only: the App Store version and the problem report
   carry the plain number. */
export const APP_STAGE = "beta";

export function versionText(v: string = String(Constants.expoConfig?.version || "")): string {
  return "v" + v + (APP_STAGE ? " " + APP_STAGE : "");
}
