---
name: piro-skill-author
description: create, review or normalize Pirobased skills for piroplugin with Canon’s Skill Advisor. keep the piro namespace and artwork.
license: MIT
metadata:
  type: operation
  org: pirog
  tags: [skills]
  status: needs-review
  openclaw:
    emoji: '💚'
    homepage: https://github.com/pirog/me/tree/main/skills/skill-author
    requires:
      bins:
        - bun
---

<!--
model-template: skill-operation.md.mtpl.txt
model-template-partials: [skill-packaged-execution.md.mtpl.txt, skill-output.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

# Skill Author

## Modes

| Mode        | Effect                                          | Instructions          |
| ----------- | ----------------------------------------------- | --------------------- |
| `write`     | create or revise a piro skill.                  | [Workflow](#workflow) |
| `review`    | report findings without edits.                  | [Workflow](#workflow) |
| `normalize` | correct existing skills and verify the changes. | [Workflow](#workflow) |

use `preview` with `write` or `normalize` for a read-only proposal.

## Target and inputs

use this wrapper for piroplugin skills. for a shared Tanaab skill, use `$tanaab-skill-advisor` directly in Canon. for another agent, follow its project’s identity. resolve an unclear destination before writing.

select the unprefixed folder under `skills/` and the requested behavior. for a collection, list the targets first and check each independently.

## Workflow

### resolve inputs

locate `$tanaab-skill-advisor` in the installed catalog. read its instructions and the selected type’s guide in full. use `$piro-voice` for human-facing prose.

### execute the requested mode

pass the request, target, mode and preview choice to Skill Advisor with these project defaults. let it select the type, guides and templates and use `$tanaab-render-model-template` from the same Canon revision.

- set `metadata.org` to `pirog`, namespace to `piro` and container to `codex-plugin`. use `piro-<id>` for the public name, `skills/<id>/` for the folder and `https://github.com/pirog/me/tree/main/skills/<id>` for the homepage.
- use 💚 for `metadata.openclaw.emoji` and the README title on every piro skill. preserve existing prompts, icons and colors. for new skills, use a task-specific display name, Pirobased descriptions, a prompt naming `$piro-<id>` and `brand_color: '#db2777'`.
- copy this wrapper’s [small icon](./assets/composer-icon.svg) and [large icon](./assets/icon-large.png) into the new skill as regular files. use those same relative paths in `agents/openai.yaml`.

## Verification

run the installed advisor’s validator for each target. set `advisor` to the discovered Skill Advisor directory and `skill` to the absolute target directory.

```sh
bun "$advisor/scripts/validate-skill.js" --skill-dir "$skill" --org pirog --namespace piro --container codex-plugin
```

check the resulting public name, prompt, homepage, emoji and packaged artwork. exercise the intended behavior separately from structural validation.

## Failure handling

stop the affected target if the installed advisor, renderer, required guide or validator is missing or incompatible. report the missing dependency. keep successful work and recheck only unresolved targets.

## Output

<!-- model-template-partial: skill-output.md.mtpl.txt -->

return a short Markdown summary of targets, changes or proposed changes, validation results and unresolved findings. leave publication to the caller.

<!-- /model-template-partial -->
