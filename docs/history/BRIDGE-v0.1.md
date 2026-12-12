# Portal integration handoff · proposal v1

The portal owns records, project IDs, stage, approvals, events, provenance and progress. Source review of app.js, agents.js, data.js, offline.js and serve-portal.ps1 found hash navigation and local persistence. Verified route patterns include #/, #/music, #/agents, #/agent/{id} and #/dashboard. The audio portal's portalMilad.ts imports backups and maps IDs. Its server README describes FastAPI voice and public-link resolution, which do not establish an authenticated account archive or widget bridge. No storage scraping, resolver calls or changes to shared routes. Integrate music, then film, then widget compatibility.

## Proposed contract for the integrator

Keep transport disabled until the owner supplies a versioned authenticated origin, route registry, scopes and test authorization. Require loopback pairing or trusted HTTPS, short-lived scoped tokens protected by Windows Credential Manager or DPAPI, no credentials in URLs and no body/token logs. Only open registered destinations. Do not transmit queued preview drafts automatically.

- GET /v1/{agents,projects,tasks,ideas,music,approvals,events,usage} with cursor and revision. Return source, observation time, stable IDs, page cursor and revision. Retain agent and project IDs as opaque strings. Include event IDs, approval version and asset manifests. Never infer progress. Music at green 75% requires canonical confirmation and verified official final audio, artwork, approved lyrics, exact settings and checksum manifest.
- POST /v1/capture only after explicit approval. Use operationId UUID as idempotency key with immutable kind, title, body, priority, agentId, projectId, destination, dueAt and attachments. Map display labels to approved destination IDs and normalized enums only after schema agreement. Blank optional fields become null. Date-only deadlines require an agreed timezone. Preview supports no attachments.
- Atomically append a capture event and store its operation ID and payload digest with the resulting server ID and revision. Same input returns the same receipt. Changed input under that ID returns 409. Stop on 401/403 or conflict. Allow user reconciliation without overwrites. For transient failures use bounded exponential backoff with jitter and Retry-After. Persist receipt before marking synced. No network worker yet. The receipt helper is unit-tested separately. The current outbox stays pending.
- Before enabling, verify one owner-authorized test task, replay, restart, permission revocation and conflict resolution against a staging bridge. No live test task was sent.

## Adapter capability matrix

| Provider | Current local capability | Required verified source before showing metrics |
|---|---|---|
| ChatGPT, Codex | Web shortcuts | Separate subscription windows and resets |
| Work, Muse | Disabled pending exact identity | Product and supported source |
| OpenAI API | Disabled | Organization token and spend reports |
| Gemini, Antigravity | Web shortcuts | Product-specific quotas |
| Gemini API | Disabled | Requests, tokens and rate limits |
| Claude, Claude Code | Web shortcuts | Subscription or supported CLI telemetry |
| Anthropic API | Disabled | Organization usage and cost |
| Grok, Manus, Lovable, Perplexity, DeepSeek | Web shortcuts | Each plan's native units |
| Suno | Official web link only | Authorized archive pagination, expiring media permissions, separate creation and download balances |
| Custom providers | Disabled | Allowlisted destinations and adapter review |

No official account capability was verified at build time. No provider API requests, account access, estimates, manual usage entries, historical snapshots or polling. Do not interpret unavailable values as zero. No arbitrary feed parser or network proxy is enabled.
