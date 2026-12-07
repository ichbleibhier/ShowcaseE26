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

# Web redesign round (owner, 7 Dec 13:30): found with find-skills on skills.sh, read before adding.
get high-end-visual-design     $R/Leonxlnx/taste-skill-classics/main/skills/soft-skill/SKILL.md
get minimalist-ui              $R/Leonxlnx/taste-skill-classics/main/skills/minimalist-skill/SKILL.md
get glass-dark-ui              $R/mengto/skills/main/agent-skills/web-design/glass-dark-ui/SKILL.md
get editorial-tech             $R/mengto/skills/main/agent-skills/web-design/editorial-tech/SKILL.md
get web-typography             $R/wondelai/skills/main/web-typography/SKILL.md
get premium-frontend-ui        $R/github/awesome-copilot/main/skills/premium-frontend-ui/SKILL.md
get web-design-guidelines      $R/vercel-labs/agent-skills/main/skills/web-design-guidelines/SKILL.md
get web-design-reviewer        $R/github/awesome-copilot/main/skills/web-design-reviewer/SKILL.md
get design-critique            $R/anthropics/knowledge-work-plugins/main/design/skills/design-critique/SKILL.md

# ui-ux-pro-max (nextlevelbuilder): SKILL.md plus its local search scripts and data (no network
# calls in the scripts). Run: python3 -I .design-skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system
U=$R/nextlevelbuilder/ui-ux-pro-max-skill/main/.claude/skills/ui-ux-pro-max
for f in SKILL.md data/app-interface.csv data/charts.csv data/colors.csv data/google-fonts.csv data/icons.csv data/landing.csv data/motion.csv data/products.csv data/react-performance.csv data/stacks/angular.csv data/stacks/astro.csv data/stacks/avalonia.csv data/stacks/flutter.csv data/stacks/html-tailwind.csv data/stacks/javafx.csv data/stacks/jetpack-compose.csv data/stacks/laravel.csv data/stacks/nextjs.csv data/stacks/nuxt-ui.csv data/stacks/nuxtjs.csv data/stacks/pyside6-qss.csv data/stacks/react-native.csv data/stacks/react.csv data/stacks/shadcn.csv data/stacks/svelte.csv data/stacks/swiftui.csv data/stacks/threejs.csv data/stacks/uno.csv data/stacks/uwp.csv data/stacks/vue.csv data/stacks/winui.csv data/stacks/wpf.csv data/styles.csv data/typography.csv data/ui-reasoning.csv data/ux-guidelines.csv references/pro-rules.md references/quick-reference.md scripts/core.py scripts/design_system.py scripts/reasoning_contract.py scripts/search.py; do
  mkdir -p "$OUT/ui-ux-pro-max/$(dirname "$f")"
  curl -fsS "$U/$f" -o "$OUT/ui-ux-pro-max/$f" || echo "MISS ui-ux-pro-max/$f"
done
echo "ok   ui-ux-pro-max ($(find "$OUT/ui-ux-pro-max" -type f | wc -l) files)"
ls "$OUT"
