type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  first(): Locator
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

// Reads the shared dev registry and changes nothing: no agent is added, edited or removed and no message is sent. It
// opens Add Agent's type picker and cancels it, then, if an agent is registered, opens it and its Info sheet and closes
// that with Done. The chat states are shown against the fixture provider in the browser checks instead.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("agents-workspace").waitFor()
  await capture.wait(1200)

  const add = app.getByTestId("agents-add")
  // Fall back to the workspace when the registry did not load.
  if (!(await add.isVisible())) {
    await capture.caption("Agents workspace")
    await capture.wait(1800)
    return
  }
  await app.getByTestId("agents-sidebar").hover()
  await capture.caption("Your agents and their chats, side by side")
  await capture.wait(1800)

  await add.hover()
  await capture.caption("Add an agent: choose its type first")
  await add.click()
  await app.getByTestId("agents-kind-remote").waitFor()
  await capture.wait(2000)
  // Cancel before the form, so nothing is saved.
  await app.getByTestId("agents-cancel").click()
  await capture.wait(900)

  const row = app.locator('[data-testid^="agents-row-"]').first()
  if (!(await row.isVisible())) {
    await capture.caption("No agents are registered on this node yet")
    await capture.wait(1800)
    return
  }
  await row.hover()
  await capture.caption("A tap opens the agent; this node says why chat is unavailable")
  await row.click()
  await app.getByTestId("agents-composer").waitFor()
  await capture.wait(2000)

  const info = app.locator('[data-testid^="agents-info-"]').first()
  if (!(await info.isVisible())) {
    const back = app.getByTestId("agents-back")
    if (await back.isVisible()) await back.click()
  }
  await info.waitFor()
  await info.hover()
  await capture.caption("The info button shows the registration")
  await info.click()
  await app.getByTestId("agents-info-done").waitFor()
  await capture.wait(2000)
  await app.getByTestId("agents-info-done").click()
  await capture.wait(1200)
}
