# Claude: start here

Everything about Element 26 is in AGENTS.md (shared with ChatGPT / Codex, so there is one source).
The current numbers are in CONTEXT.md, which is generated from the code on every commit.

@AGENTS.md
@CONTEXT.md

When you change something that makes AGENTS.md wrong, fix AGENTS.md in the same commit.
Never edit CONTEXT.md by hand: run `node tools/context/build-context.mjs`.
