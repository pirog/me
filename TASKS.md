# TASKS

## 0. CANON (pirog/temenos)

- see notes.md in canon

## 1. UPDATE CANON AND LABEL BASED PRS (temenos)

- canon
- openclaw upgrade

- pirog

- tanaabot

- emori
- smutlord
- temenos

- actions
  - homebrew
  - actions 1.2.0?
  - default label color?
  - release
  - audit and improve docs?

- agent-system

## 2. AS FIXES (emori/smutlord)

- AS: FEAUTRES
  - go through doctor reports gor better output eg
    - model high medium low settings
  - label based PRs?
  - break up tests?
  - better tooling tests?
  - run within workspace to lmit approvals? /tmp?
  - how do reviewers assess the description vs what is in there? eg if the work scope changes and hte PR acceptance criteria does not?
  - what about review teams?
    - does it work?
    - a way to get things to show up in
  - shouldnt the chat assess its own model?
  - error provenance?
  - workboard?
  - codex-tools package?
  - assign milestone or issue with subissues?

- EMORI:
  - fix canon install scripts
  - move to label based PRs as well?
  - enable memory search?

## POST NEW CANON

- temenos
  - latin only in git hub replies, shakespeare otherwise
  - improve feedback replies
  - improve rebiew skill
  - add temenos to google groups
  - temenos should also issue assign from his own repo?
  - temenos automation issues redo?
  - align TEMENOS readme docs
  - assess canon ideas?
  - skill to normalize issues?
  - lowercase id, uppercase name
  - emori E and cleanup?
  - vec db for smutlord?
  - shell check?
  - reply skill for reviews?
  - review checked
  - english translation is not shakespearan
  - rework other repos for new canon

- agents
  - all agents should install global things not just emori eg memory>
  - udpate PR scope as needed
  - how do we reduce approval requests? its mostly becuase stuff is out of workspace
  - update canon installation
  - are you using your memory at all? global memory across conversations?
  - promote memories?
  - label based pr tests?
  - richer agent system replies for issues and reviews
  - pirog needs to do full review of temenos including CI?
  - examples in agents should not be conditional or JSON it should enumerate
    - break
  - more agent specific skill stuff?
    - canon review skill?
      - any howto guides based on last month or so
      - any package extractions?
      - any removals?
      - new skills etc?

- Start by adding TEMENOS and EMORI and SMUTLORD under Send mail as in your Lando Gmail.
- Then make sure both your personal Gmail and Lando Gmail can send as EMORI, TEMENOS, SMUTLORD, TANAAB, and the other relevant accounts. Skip any
  aliases already configured.
- Add the corresponding Google accounts to Codex and connect them through the Codex Google connectors.
  Update Tanaabot’s Google account-routing instructions so it knows which connection to use for each account.
  chat GPT and codex stuff?

### PIROG

- label based pr tests?
- canon migration?
  - consolidate
  - send work report?
  - weekly improvement skill?

  - mock AI and CI timeouts?

- tanaab invoice skill
- vscode extension for model templator

### EMORI

- label based pr tests?
- send work report?

### TEMENOS

- label based pr tests?
- automations
  - agent alignment
  - docs pruning
  - send report?
  - targetted testing?

### SMUTLORD

- label based pr tests?
- lose fire signatire?
- send report?
- review request + issue assignments on different schedule?
- create source local directory if needed on install?

### TANAABOT

- label based pr tests?
- invoice skill and automation
- code report from emails?
- triage issues in github?
- no icons fro automatios

## NEW WORK

- codex tools
  - help and usage is not great
  - move canon improvements into open claw re publishing options?
    - fix packaging and install
    - package a dev version?

- audit agents?
  - work on themselves?

- pirog
  - canon stuff
    - LEIA tests should be more atomic not giant code blocks?
      - soemthing for temenos to review?
  - 12.1 update?
  - tanaabot automations?
  - new milestones for devtool and mmm?

- emori
  - start backlog for theme/website/component-playground and milestones?

- smutlord

- review issue pickup stuff

- 0.11.0
  - update openclaw to use agentbox1.tanaab.net?
    - A record -> TAILNET
    - get cert and install it
    - rework agent system command
    - agentbox tracking issue?

- 0.12.0
  - docs vitepress finally?
  - agent system build/package
    - rename?
  - cloud env unsupported for agent system only local install
  - smaller agent issues

- alpaca?
- cb for pirog?

- nonprofit accounts
  - github?
  - aws?

## REMAINING

- @tanaab/component-playground
  - better description
  - redirects
  - about/project url?
  - optimizer? project stnadard?
  - domain setup?
  - release/trusted pub/netlify/etc
  - docs/deploy/netlify/build.env?
  - badges: 34a6ccb8-9d9f-44e7-a5bf-99a47fc54e5f
  - improved milestone new issues?

- @tanaab/openclaw-agent-system
  - ICEBOX
    - running gateway access warning?
    - public API for other plugins?
    - rework so everything is API endpoints?
    - API docs?
    - API endpoints
    - `generic-tool` system?
    - x.com tool?
    - agent-system/agent creation skill?
    - theme?
    - git encrypted keys?

- @tanaab/mmm
  - mmm milestones

- @tanaab/devtool
  - runtime
    - CLI
      - hook for recipe file?
    - manifest?
    - tooling/cache?
    - components?
    - debug?
    - schema?
    - app/cli
    - runtime
    - plugins

  - release
    - new actions for code signing etc?

  - complete

## EMORI ISSUES?

- @tanaab/agentbox
  - openclaw agentbox plugin?
  - format:write fix

  - need to install @tanaab/openclaw-agent-system globally once we have it?

  - longer term
    - make this into a bun binary?
    - hub netlify site on get.tanaab.sh (or elsewhere)
      - use a product catalog .yaml to generate needed metadata files?
    - milestone -> rework as a bun CLI?
    - with tailscale serve we cannot use \*.tanaab.net addresses yet/
    - make script for ubuntu LTS?
    - caddy install
    - install and configure needed openclaw plugins eg agent-os?

- @tanaab/bootbox
  - warning if keys exist?
  - make into bun cli as well?

- @tanaab/template-netscript
  - AGENTS.md starter
  - llms?

- @tanaab/goals?
  - place for "hidden" tickets and goal setting?
  - better name?

## TEMENOS ISSUES?

- @tanaab/\*
  - go through all repos and normalize with new project skill

  - refresh on readme structure wrt pics and badges
    - get emori to rework our repos for improved guidance on CLI usage and llms.txt?
    - pictures and badges inc netlify (use connector?) as needed

  - helper tags for repos with similar flows?
    - canon list of tags?
    - bootbox
    - hosted-scripts

  - hosted-script concerns
    - run bootbox in --quiet mode for all wrapper scripts
    - usage quickstart with bash -s
    - bun trusting
    - llm.txts
    - add similar badges + circle pic?
    - stdin -> script ruins NONINTERACTIVE for all hosted scripts!
    - hosted scripts with better macos.sh and unsupported.sh routing?
    - readme?
    - known_hosts for github?

  - update all scripts that are fundamentally complex to bun cli?

## MILESTONE 1

- @tanaab/theme
  - roll upstream release
  - codex terminal theme?
  - update to latest default theme
  - markdown files for agents?
    - https://github.com/okineadev/vitepress-plugin-llms
  - accent colors
  - move pirog/me themes over here and add symlinks in dot/packages?

  - ELEMENTS
    - form page and lock down presentation?
    - toggle label centered?

    - "utils?"
      tms-visually-hidden
      tms-hidden-link

  - Components pass 2
    - external link arrow on TMSBox?
    - TMSTag?
    - TMSCard?
      - blog/work?

  - typography
  - colors
  - logo
    - remove default color in sidebare

  - CONTAINERS
    - light/dark for primary?

  - edit links/team/etc
  - lastUpdated?
  - "advanced usage" for things like component in component patterns?
    - or just different sections to "usage" (as subtheme), (docs patterns)
  - ARIA accessibility?
  - remove containers?
  - review all components against vue-skill and see if we can do more?

  - usage docs?

  - future
    - icon set that can also be distributed?
    - some kind of prompt or scripts to consolidate stylings?

    - robot switch
    - logo pass 2
      - more padding
      - png kit

- @tanaab/website
  - rebase on THEME
  - get blog rolling
    - rss/etc

- @leia
  - fix broken should declarations

```

```
