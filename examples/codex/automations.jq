def declared($id; $enabled):
  any(.jobs[]; .id == $id and .enabled == $enabled and .declared and .applicable and .nativeId == null);

def missing_thread($id; $name):
  any(.findings[]; .id == $id and .code == "automation-thread-sync-required") and
  any(.conversations[]; .id == $id and .name == $name and .routing == "per-automation" and .nativeId == null);

def plan:
  {status, digest, actions, findings: [.findings[] | del(.automationName)]};
