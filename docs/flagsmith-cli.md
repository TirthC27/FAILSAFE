# Flagsmith CLI and Management API

Sprint 0 verified official CLI v2.0.0, installed on Windows with
`npm.cmd install -g @flagsmith/cli`. The CLI reads the organisation token from
`FLAGSMITH_API_KEY`. Supply it from the ignored `.env` to the child process only.
Use project `56913` and the Development client-side environment selector for
CLI/Management routes. The server-side SDK key is a separate credential used by
the Python SDK. Keep both keys and the token out of command output and Git.

| Operation | Verified command or route |
|---|---|
| List/read states | `flagsmith flag list --json`; `flagsmith flag get <flag> --json` |
| Enable/disable | `flagsmith --no-input --yes flag update <flag> --enable` or `--disable` |
| Change typed value | `flagsmith --no-input --yes flag update <flag> --value <value> --type integer` or `string` |
| Change variation weight | `flagsmith --no-input --yes flag update <flag> --weight v2=100`; the control gets the remainder |
| Create/update override | Same update command with `--segment <id>`, explicit enabled state and typed base value (and `--weight` where applicable) |
| Verify override | `flagsmith flag get <flag> --segment <id> --json`; verify actual SDK evaluation too |
| Read exposures/results | `GET /api/v1/environments/{env}/experiments/{id}/exposures/` or `results/` |
| Request results refresh | `POST /api/v1/environments/{env}/experiments/{id}/results/refresh/`; running or previously started experiment, service throttles repeat refresh |
| End smoke experiment | `POST /api/v1/environments/{env}/experiments/{id}/complete/` with `{"rollout_decision":"disable"}` |
| Warehouse and events | `GET /api/v1/environments/{env}/warehouse-connections/{id}/` or its `events/` child |

Mutation commands require explicit confirmation in noninteractive mode. During
setup, the support flag override needed `--value v1 --type string --weight v2=100`
with `--enable --segment 1207824`. The read-back showed keyed V2 weight 100%.
Premium segment `1207826` read back integer 7000. Cloud's dashboard validation
error was bypassed through the CLI. Its underlying cause is unverified.

Use Management API authentication `Authorization: Api-Key <organisation token>`.
Cloud's draft-create route accepts an explicit nested audience. Multiple metric
links were verified. The response has no separate primary marker. A running
experiment locks manual flag configuration. Completing ends data collection and
selects a post-experiment rollout via `disable`, `control`, or `variant` plus
`rollout_variant`. A completed experiment cannot be restarted. Disabling the
isolated smoke experiment is separate from changing the production support flag.

- [Official CLI](https://github.com/Flagsmith/flagsmith-cli)
- [CLI flag update and overrides](https://flagsmith.github.io/flagsmith-cli/flag/update/)
- [Management API authentication](https://docs.flagsmith.com/integrating-with-flagsmith/flagsmith-api-overview/management-api/authentication)
- [Experiment Management API workflow](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent)
- [Experiment actions source](https://github.com/Flagsmith/flagsmith/blob/main/api/experimentation/views.py)
- [Rollout decision schema](https://github.com/Flagsmith/flagsmith/blob/main/api/experimentation/serializers.py)

### Sprint 3 executor

Live CLI reads and writes pin the Management host, project, and Development
client-side selector. The Windows operator command accepts the native
`flagsmith.exe` via `FLAGSMITH_CLI_EXECUTABLE`.

If the CLI cannot start, the adapter resolves the feature and environment via
the project API. It uses
`PATCH /api/__future__/environments/{selector}/features/{feature_id}/` with a
partial `environment_default` object for scalar updates, then reads
`GET /api/v1/environments/{selector}/featurestates/?feature={feature_id}`.
The direct read was verified against Cloud. PATCH serialization and independent
read-back were tested offline. The adapter does not fall back after a CLI
write has been dispatched. Use read-only reconciliation on uncertain delivery.
