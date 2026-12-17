// These types mirror the app context supplied by dev-deploy with Spotlight: only locator calls, no page evaluation.
type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
}

type DemoContext = {
  app: {
    getByTestId(id: string): Locator
    locator(selector: string): Locator
  }
  capture: {
    caption(text: string): Promise<void>
    wait(ms: number): Promise<void>
  }
}

// Sends nothing to the shell: no key is typed, nothing is pasted and no session is replaced. Opening the window starts
// the dev node's session, as any visit does. The walkthrough shows the terminal, the Session sheet (closed with Done) and
// the More menu. With a shell running it asks New Session… and answers Cancel, so the shell keeps running. The populated
// states are proved against the loopback fixture in the browser checks instead.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("terminal-workspace").waitFor()
  await capture.wait(1500)
  await app.getByTestId("terminal-screen").hover()
  await capture.caption("One terminal fills the window, dark in both appearances")
  await capture.wait(1800)

  // The state bar says why the dev node has no shell, if it has none.
  const status = app.getByTestId("terminal-status")
  const running = !(await status.isVisible())
  if (!running) {
    await status.hover()
    await capture.caption("The state bar says what happened and offers the next step")
    await capture.wait(1800)
  }

  const session = app.getByTestId("terminal-session-info")
  await session.hover()
  await capture.caption("Session shows what this window runs in")
  await session.click()
  const done = app.getByTestId("terminal-done")
  await done.waitFor()
  await capture.wait(2000)
  await done.click()
  await capture.wait(900)

  const more = app.getByTestId("terminal-more")
  await more.hover()
  await capture.caption("More holds Copy, Paste and New Session")
  await more.click()
  await app.getByTestId("terminal-menu").waitFor()
  await capture.wait(1800)
  if (running) {
    // New Session… asks first while a shell runs; Cancel keeps it.
    await app.getByTestId("terminal-menu-new-session").click()
    await app.getByTestId("terminal-cancel").waitFor()
    await capture.caption("Replacing a running shell asks first, with Cancel as the default")
    await capture.wait(2000)
    await app.getByTestId("terminal-cancel").click()
  } else {
    await app.locator(".popover-backdrop").click()
  }
  await capture.wait(1200)
}
