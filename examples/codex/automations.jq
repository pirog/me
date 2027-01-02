def declared($id; $enabled):
  any(.jobs[]; .id == $id and .enabled == $enabled and .declared and .applicable and .nativeId == null);

def missing_thread($id; $name):
  any(.findings[]; .id == $id and .code == "automation-thread-sync-required") and
  any(.conversations[]; .id == $id and .name == $name and .routing == "per-automation" and .nativeId == null);

def plan:
  {status, digest, actions, findings: [.findings[] | del(.automationName)]};

def polls($id; $interval):
  ([range(3; 6), range(8; 16)] | join(",")) as $hours |
  ([range(0; 60; $interval)] | join(",")) as $minutes |
  .[$id] == "FREQ=DAILY;BYHOUR=\($hours);BYMINUTE=\($minutes)";
