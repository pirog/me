Reconcile the account-delivered Canon skills for this standalone Codex installation.
Use the trusted Me binding and run `bun scripts/reconcile-cloud-canon.js` from its
merged `main`. The command reads the installed Cloud Canon package and updates
only its skill exclusions through the local Codex App Server. Use native command
authorization for the write.

On an update, report `savedExclusions` as the number of saved exclusions for the
current Cloud Canon release. On an unchanged run, use the native quiet result when
available. On a pre-write failure, report that no write was attempted and give the
reason. On `unverified`, report that the write may have landed, give the reason,
and point to the read-only `bun scripts/reconcile-cloud-canon.js --check` command.
`verified` means the current exclusions are saved. `needs-reconciliation` means a
fresh run is needed for the current installation. Never replay an uncertain write.
Leave plugin enablement and the ChatGPT Cloud installation alone.
