# Task Handoffs

Handoff documents are short-lived context packets for another Codex or worker. They supplement Git history; they do not replace commits, diffs, tests, design authority, or durable architecture documentation.

Create one Markdown file per bounded task when work passes between contributors. A useful name is `YYYY-MM-DD-short-task.md`.

## Required contents

```text
# Task name

## Task and branch
Task:
Branch:

## Base commit

## Authority
Design sections, approved task packet, and relevant durable docs.

## Files changed

## Implementation summary

## Tests run
Commands, pass/fail counts, deterministic fixtures, and hashes where relevant.

## Known limitations

## Deterministic impact
RNG draws, ordering, event/schema/replay effects, old/new hashes, or "none".

## Unresolved questions

## Ending commit
```

## Rules

- Record exact commit IDs, not descriptions such as "latest main."
- Distinguish observed limitations from speculative improvements.
- State explicitly when no production behavior or deterministic identity changed.
- Do not paste large diffs or duplicate the design specification.
- Do not use a handoff to authorize architecture, tuning, or scope changes.
- Remove or archive obsolete handoffs when their useful context has moved into durable documentation.
