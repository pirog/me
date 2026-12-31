<!--
model-template: readme.md.mtpl.txt
model-template-partials: [readme-skill.md.mtpl.txt]
model-template-instructions: https://github.com/tanaabased/canon/blob/main/skills/render-model-template/SKILL.md#workflow
-->

<h1 align="center">🧩 Feedback Reply</h1>

<p align="center">
  <img src="./assets/composer-icon.svg" alt="Pirobased Feedback Reply" width="180" />
</p>

<p align="center">
  compose a Pirobased public reply from supplied feedback and verified outcomes. return a candidate without publishing.
</p>

<!-- model-template-partial: readme-skill.md.mtpl.txt -->

## Usage

[install piroplugin](https://github.com/pirog/me#quickstart) in Codex. the host supplies the event, evidence and intended audience. it handles publication separately.

```text
# draft a public reply from the supplied facts
Use $piro-feedback-reply to draft a reply saying the fix passed locally and CI is pending.
```

<!-- /model-template-partial -->
