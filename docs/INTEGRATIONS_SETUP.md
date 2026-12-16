# Atlas Integrations Roadmap

The Settings > Integrations screen currently saves connection preferences and analysis requests in this browser. It does not yet authenticate with providers or run background jobs. All provider cards remain Not connected until a real authorization flow succeeds.

## Secure implementation requirements

- Use official OAuth authorization-code flows with state validation and PKCE where supported.
- Keep client secrets and access/refresh tokens on the server in encrypted storage. Never put credentials in browser storage, client bundles, GitHub, or chat prompts.
- For Canvas or providers requiring API tokens, accept tokens only through a protected server endpoint and encrypt them at rest. Confirm the institution-approved method first.
- Start with read-only, minimum-required scopes. Ask the user to approve each specific external write action.
- Add provider adapters, token refresh and revocation handling, rate-limit handling, an audit log, and a background scheduler before enabling automatic checks.

## Provider prerequisites

Google requires a Cloud project, OAuth consent configuration, redirect URI, and selected Workspace scopes. Canvas requires the institution URL and an approved OAuth/developer-key or token strategy. Microsoft requires an Entra app registration and Graph delegated scopes. Discord, Spotify, and Notion each require developer applications and redirect configuration. Apple access must be scoped to specific supported Apple services; Apple sign-in does not grant general iCloud access. WWU services require confirmation of institution-approved APIs and authorization methods.

## Recommended build order

1. User authentication and encrypted credential storage.
2. Google Calendar and Drive read-only access.
3. Canvas read-only access to courses, assignments, grades, and announcements.
4. Microsoft Graph and Notion.
5. WWU-approved resources, Discord, Spotify, and supported Apple services.
6. Background analysis jobs, notifications, activity log, and action approvals.
