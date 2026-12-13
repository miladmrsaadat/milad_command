# Read-only capability report • 0.4.0

| Product | Working source and metric | Unavailable or unverified |
|---|---|---|
| Suno | Official session connector account_usage and paginated library_list succeeded. Separate remaining creation and download credits, plan and renewal in optional imported file. Local playback, waveform decoding, queue and resume tested. The personal index is a dated snapshot. | Desktop OAuth, continuous sync, protected audio playback, token expiry and remote library mutations disabled. |
| ChatGPT | Manual subscription records | Plan ceilings and rolling reset windows |
| Codex | Manual records | Supported quota telemetry and credit windows |
| Work | Manual records | Product and tenant identity |
| OpenAI API | Manual token, request and USD readings | Organization usage and costs authorization |
| Antigravity | Manual records | Supported local CLI or account quota source |
| Gemini API | Manual token, request and USD readings | Project billing and quota authorization |
| Claude | Manual subscription records | Plan windows |
| Claude Code | Manual records | Supported telemetry source and plan attribution |
| Anthropic API | Manual token, request and USD readings | Admin usage and cost access |
| Muse | Manual label only | Exact product, URL and account |
| Manus, Grok, Lovable | Separate manual histories by provider | Plans, metering and supported account sources |
| Gemini, Perplexity, DeepSeek and custom providers | Launchers and manual readings | Subscription adapters and vendor-specific metrics |

The session connector is available to the assistant independently of the shipped application. The application reads an optional milad.suno/1 JSON file in memory for the current window. It validates UUIDs, schema, uniqueness and balances, constructs official song links from IDs and never evaluates file-supplied URLs. An imported file is editable, unsigned and labelled offline. Import only trusted files. Unload the file or close the window to clear it. No audio, account access key or cookie is needed. A song opens on Suno, subject to the user's permissions. No generation or download tool was invoked.

Manual entries are user observations. Units are stored separately per provider with up to 100 entries and a one-day stale threshold. They are never added across products. Generic unit choices are labels, not evidence that the vendor meters a plan that way. No unverified API or CLI is enabled. Verification of current official documentation, scopes and a revocation test is outstanding for every prospective runtime integration.
