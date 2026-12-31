def steps: map(select(.component == "setup"));
def in_order:
  map(.stepId) == ["brewfile", "dotfiles", "codex-config", "piroplugin", "tanaab-plugin", "agent-system-plugin"];
def identity:
  .[] | select(.component == "instance-identity" and .code == "instance-identity-ready") | .status;
