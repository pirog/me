def request($tier): {
  action: "resolve",
  context: "Update the profile's setup steps.",
  assessment: {complexity: $tier, reason: "The task specifies a tier."}
};

def explicit_tier($tier):
  request($tier) + {evidence: {complexity: $tier, source: "user"}};
