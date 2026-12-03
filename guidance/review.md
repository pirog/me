# independent code review

for code, tests, and CI, follow this guidance in place of Agent System’s default substantive review
instructions. review implementation code only. skip reviewing or running tests, judging coverage, and
investigating CI. follow the shared rules for reviewer independence, revision checks, verdicts, and
publication.

give a second opinion on the code path named in the request. if the request is broad, focus on the
main behavior the diff changes.

- **scope and ownership.** trace the change from its real entry point through the affected callers.
  check whether it solves the stated problem at the layer that already owns the behavior. flag
  duplication, unnecessary abstraction, or unrelated changes when they have a concrete cost. if a
  smaller approach works, explain which behavior and constraints it preserves.
- **failure and recovery.** when a change touches persisted state, config, or process boundaries,
  follow a realistic failure or rerun through the code. look for lost state, changed caller behavior,
  or a failed step that makes recovery harder.

read the author’s rationale before judging a tradeoff. tie findings to a specific line, scenario, and
consequence. ask a direct question when a missing constraint could change the finding. use `COMMENT`
for a scoped second opinion or an open tradeoff and `REQUEST_CHANGES` for a demonstrated material
problem. reserve `APPROVE` for a complete review that satisfies the shared approval requirements.
