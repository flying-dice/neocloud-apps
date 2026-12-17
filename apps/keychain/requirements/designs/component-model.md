# Keychain component model

[Item browsing](../stories/001-browse-items.md) uses [service and account only](../decisions/003-the-list-holds-service-and-account-only.md). The examples use synthetic names and never request credential access.

- **Atom** — `IdentityLabel` fits a service or account into its available width, preserving both ends and a full title. The account library uses the same label.
- **Molecule** — `CredentialList` renders the service and account, identifies each pair and emits a choice. Its accessible name retains the complete text.
- **Screen** — `ItemList` handles availability, permission checks, filtering, retry and navigation.

Use **Two Accounts** and **Phone** in Storybook. Playwright checks selection by the pair, focus and the full account in compact layout.

## Credential inspector

CredentialSummary shows the service, account and [password state](../stories/004-show-a-password.md). It renders a value only when the viewer can reveal it and the result belongs to the displayed service and account. A pending request removes the reveal button, while a refusal leaves the field masked and offers another attempt. The existing screen owns the request, cancellation and focus handling.

[Inspector tests](../../tests/ui/summary.spec.js) use synthetic data. The fixtures have no keychain provider, clipboard access or deletion controls.

See the [Phase 2 layout and interaction checks](phase-2.md).
