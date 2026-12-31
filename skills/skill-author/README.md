<!--
model-template: readme.md.mtpl.txt
model-template-partials: [readme-skill.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

<h1 align="center">🛠️ Skill Author</h1>

<p align="center">
  <img src="./assets/composer-icon.svg" alt="Pirobased Skill Author" width="180" />
</p>

<p align="center">
  create, review or normalize Pirobased skills for piroplugin with Canon’s Skill Advisor. keep the piro namespace and artwork.
</p>

<!-- model-template-partial: readme-skill.md.mtpl.txt -->

## Modes

| Mode        | What it does                                    |
| ----------- | ----------------------------------------------- |
| `write`     | create or revise a piro skill.                  |
| `review`    | report findings without edits.                  |
| `normalize` | correct existing skills and verify the changes. |

## Usage

[install piroplugin](https://github.com/pirog/me#quickstart) in Codex. install Canon alongside piroplugin and make Bun available. specify the target checkout and behavior. write and normalize can edit files. use preview to see changes first.

```text
# preview a piro skill without writing files
Use $piro-skill-author to preview a new piro skill that summarizes a failed bootstrap log.

# check an existing skill without editing it
Use $piro-skill-author to review skills/voice and check the installed artwork.

# repair a skill in the checkout
Use $piro-skill-author to normalize skills/voice and validate the result.
```

<!-- /model-template-partial -->
