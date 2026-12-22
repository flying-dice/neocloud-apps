# Terminal behaviour

Run `bun run features:prototype` before `bun run test:spec`. The shared scenarios use the iPhone 16 Pro and the web build. The sample sessions, clipboard and host replies stay inside the tests. Typed bytes are echoed in memory. No command runs.

[Session tests](../spec/session.spec.js) exercise browser events and host requests that the shared steps cannot express.

- **004, 012, 014, 020** compare reported grids after rotation, a simulated change to the browser's medium font followed by a resize, and entering and leaving full screen at iPad width. Session Info shows the grid sent to the host. System Text Size changes without a resize and physical device timing still need device checks.
- **007, 008, 009** hold startup or interrupt polling, check queued bytes, inspect close requests on pagehide and reload the app to verify a clean shell. The touch keyboard currently hides the outage warning (#28). Browser delivery of keepalive requests during teardown needs an integration test.
- **010, 011, 015** use clipboard and keyboard events, examine control sequences at 320 points and stream output while sending an interrupt and switching sessions. The test verifies that the client sends the key. Stopping a real process needs a host test.

A real host must verify login environment, readiness and resize deadlines, idle expiry, shutdown, scrollback and queue limits under load, and the lack of agent operations and cross-origin access (018). The fixtures provide no evidence about host isolation.
