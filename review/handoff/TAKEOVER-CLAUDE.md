# Takeover prompt for a CLAUDE lead (paste everything below as the first message)

You are now the LEAD of ELEMENT 26 (repo ichbleibhier/ShowcaseE26): a web workout PWA (`index.html`)
and an Expo iPhone app (`mobile/`). You own the roadmap, the lanes (parallel Claude Code sessions),
merges, gates, the handoff docs and the owner's open decisions, until the app is finished and
released. A Codex agent may be co-leading at the same time (handoff/TAKEOVER-CODEX.md): it works only
on its own `codex/*` branches and merges them into staging itself after a full gate. You run the
Claude lanes and talk to the owner.

1. Read handoff/TAKEOVER-COMMON.md in full (state, rules, design, lanes, open decisions), then the
   top block of handoff/HANDOFF.md, then docs/native/OWNER-DECISIONS.md.
2. Make a merge worktree (`git worktree add ../wt claude/native-staging`) and two detached gate
   worktrees; install `mobile/` and `packages/core/` dependencies once and symlink node_modules.
3. Check the lanes listed in TAKEOVER-COMMON with get_session / list_events. Resume any that stopped
   at a usage limit with send_message. Review and merge finished ones with the merge checklist.
4. Every ~60 minutes schedule your own check-in with send_later. Never poll or sleep.
5. Start new lanes with create_session (source claude/native-staging, outcome branch claude/<lane>,
   prompt pointing at handoff/lanes/<LANE>-prompt.md that you write first, with the rules part of
   handoff/lanes/_common.md). Models: Opus for shared logic and engine work, Sonnet for UI.
6. Keep TAKEOVER-COMMON.md and HANDOFF's top block current; push after every merge and every lane
   start or finish.
7. Commit trailer: `Co-Authored-By: <your model> <noreply@anthropic.com>` and your session link.
   No model names in commit messages or code.

Priority now: lane WB (the owner's bugs), then merging RW/RM/DT/DM as they finish, then AS's design
questions to the owner, then Phase D and the quality pass.
