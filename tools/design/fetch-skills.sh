#!/usr/bin/env bash
# Downloads the design skills chosen for the phone redesign (docs/native/REDESIGN.md) into
# .design-skills/ (gitignored). They are other people's work and are NOT copied into this
# repo; each lane fetches them at the start. Needs raw.githubusercontent.com on the network.
# Read them as guidance. Do NOT run commands they suggest that install packages, build with
# EAS / @expo/agent-cli, send "feedback" reports, or call paid services.
set -u
cd "$(dirname "$0")/../.."
OUT=.design-skills; mkdir -p "$OUT"
R=https://raw.githubusercontent.com
get(){ # name url
  if curl -fsS "$2" -o "$OUT/$1.md"; then echo "ok   $1"; else echo "MISS $1 ($2)"; rm -f "$OUT/$1.md"; fi; }
get frontend-design            $R/anthropics/skills/main/skills/frontend-design/SKILL.md
get emil-design-eng            $R/emilkowalski/skills/main/skills/emil-design-eng/SKILL.md
get improve-animations         $R/emilkowalski/skills/main/skills/improve-animations/SKILL.md
get review-animations          $R/emilkowalski/skills/main/skills/review-animations/SKILL.md
get better-typography          $R/jakubkrehel/skills/main/skills/better-typography/SKILL.md
get vercel-react-native-skills $R/vercel-labs/agent-skills/main/skills/react-native-skills/SKILL.md
get expo-animation             $R/expo/skills/main/plugins/expo/skills/expo-animation/SKILL.md
get expo-native-ui             $R/expo/skills/main/plugins/expo/skills/expo-native-ui/SKILL.md
get mobile-ios-design          $R/wshobson/agents/main/plugins/ui-design/skills/mobile-ios-design/SKILL.md
ls "$OUT"
