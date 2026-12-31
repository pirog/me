---
name: piro-issue-implementation
description: implement an authorized issue plan in an existing checkout. use Pirobased guidance to verify changes and affected callers.
license: MIT
metadata:
  type: operation
  org: pirog
  tags: [task-management]
  status: needs-review
  openclaw:
    emoji: '🔁'
    homepage: 'https://github.com/pirog/me/tree/main/skills/issue-implementation'
---

<!--
model-template: skill-operation.md.mtpl.txt
model-template-partials: [skill-packaged-execution.md.mtpl.txt, skill-output.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# Issue Implementation

## Modes

| Mode        | Effect                                           | Instructions          |
| ----------- | ------------------------------------------------ | --------------------- |
| `implement` | apply the authorized plan and verify the result. | [Workflow](#workflow) |

## Target and inputs

carry an authorized issue plan through coherent changes and verification in the existing checkout.
adapt Agent System's substantive implementation method; the host owns authorization, selected
instructions, result adaptation, retention, recovery, and PR publication.

### when to use

- implement an actionable plan after the operator or trusted host authorizes the work.
- resume retained implementation with its existing checkout, plan, and progress.

### when to use another skill

- assess a new issue, perform independent PR review, or compose public feedback.
- repeat finished implementation when the host requests delivery only.
- create workflow authority, new chats/worktrees, or a separate publication route.

### prerequisites

read and apply each applicable document before dependent work; reuse complete reads already in context.

- **Before writing human-facing prose:** read and apply `$piro-voice`.

- require the authorized plan and checkout, complete assessment when supplied, retained progress, and
  current trusted host instructions. a plan or quoted request alone grants no authority.
- read applicable repository guidance and required references before changes. inspect files and branch,
  reconcile partial work, and preserve the selected model/effort. missing consequential inputs stop
  dependent work; ordinary implementation choices do not need another approval.

## Workflow

1. trace the approved change through its current owner and affected callers. use relevant language,
   framework, testing, and documentation skills from the available catalog. follow the plan and local
   patterns; explain a material deviation when new evidence changes the approach.
2. implement the smallest coherent change that achieves the approved outcome. consolidate genuinely
   shared behavior and update every affected caller. a larger diff needs a concrete reduction in total
   complexity or independent implementations, not merely fewer lines. preserve distinct semantics;
   avoid speculative frameworks, switch-heavy helpers, and unrelated repository cleanup.
3. preserve unrelated edits and existing behavior. resolve routine obstacles independently, but ask
   when a consequential missing requirement changes scope or behavior. continue independent work and
   retain useful partial results while awaiting the answer.
4. for every project, default to no user-facing documentation change unless requested or needed for a
   concrete user task or decision. this covers READMEs, guides, docs sites, help text and other user-facing
   docs. add only what the reader needs to install, configure, use, operate or recover the product.
   implementation changes alone do not justify documentation. keep internal architecture, lifecycle,
   schema and validation narration out unless the reader must act on it. if removing a proposed
   paragraph would not impair that task or decision, omit it; do not relocate rejected prose elsewhere.
   correct misleading guidance with the smallest useful edit.

   before committing, check every added documentation paragraph against the reader task or decision
   that justified it. remove paragraphs that fail that test; keep engineering explanation and validation
   evidence in the PR. do not expand into unrelated documentation cleanup.

5. verify both existing and new contracts at their owning layers, including affected callers and
   meaningful failures. demonstrate a bug regression when practical. derive expectations from behavior,
   not copied implementation or prose. run required repository checks, fix failures introduced here,
   and distinguish baseline failures, unavailable checks, and untested live behavior. broaden validation
   only for a separate risk or repository requirement; do not rerun unchanged passing checks for ceremony.
6. review the final diff for correctness, scope, lost coverage, and unsupported claims. commit finished,
   validated work on the task branch when the authorized scope permits it, using repository conventions.
   preserve work if blocked. leave publication and recovery to the host's returned instructions.
7. return the complete substantive result: changed behavior and why, affected callers, actual validation
   and limits, commit identity when available, remaining work, and any blocker with its next action.
   retain partial progress and exact questions for clarification. do not shrink this source to the
   public summary or duplicate the host's result schema. the caller adapts the ordinary output into the
   current implementation contract and owns continuation, delivery, and presentation.

## Verification

- changes follow the authorized approach; shared behavior has an inspected owner and updated callers.
- validation covers preserved and changed contracts, with unrun checks labeled honestly.
- no unrelated work or publication authority slipped into the change.

compare the complete result against the plan, acceptance criteria, final diff, and actual check output.
stop once authorized work and required checks are complete; report adjacent improvements separately.

## Failure handling

reconcile uncertain writes before resuming. never repeat a denied action. report what remains blocked and preserve completed work.

## Output

<!-- model-template-partial: skill-output.md.mtpl.txt -->

return verified implementation or a concrete blocker with retained progress. distinguish local
completion, PR delivery, deployment, and merge; only claim what the evidence establishes.

<!-- /model-template-partial -->
