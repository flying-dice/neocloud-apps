type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  first(): Locator
  fill(text: string): Promise<void>
  press(key: string): Promise<void>
  getByRole(role: string, options: { name: string, exact?: boolean }): Locator
}

type DemoContext = {
  app: {
    getByTestId(id: string): Locator
    getByRole(role: string, options: { name: string, exact?: boolean }): Locator
  }
  capture: {
    caption(text: string): Promise<void>
    wait(ms: number): Promise<void>
  }
}

// A read-only walk through the approved layout on the shared dev node. It never opens a process, so no command line,
// path or user is held on screen, and it never ends one. The search uses a word no process is named, so it shows the
// empty result and is then cleared. Populated layouts are recorded against the local fixture instead (MR evidence).
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  // The list draws placeholder rows until the first reading arrives.
  await capture.wait(1500)

  const sort = app.getByTestId("process-sort")
  if (!(await sort.isVisible())) {
    // The provider is not configured on this node: the explicit unavailable state with Try Again.
    await capture.caption("Processes says when the machine cannot be read")
    await capture.wait(2000)
    return
  }

  await sort.hover()
  await capture.caption("Busiest first, with CPU and memory beside each process")
  await capture.wait(1400)
  await sort.click()
  const byMemory = app.getByRole("menuitemradio", { name: "Memory", exact: true })
  await byMemory.waitFor()
  await capture.caption("Sort by CPU, memory, PID or name")
  await capture.wait(1200)
  await byMemory.press("Escape")
  await capture.wait(500)

  const search = app.getByRole("searchbox", { name: "Search processes" })
  await search.hover()
  await capture.caption("Find a process by name or PID")
  await search.fill("spotlight-demo")
  await app.getByTestId("empty-processes").waitFor()
  await capture.wait(1200)
  await search.fill("")
  await app.getByTestId("process-row").first().waitFor()
  await capture.wait(600)

  const machine = app.getByTestId("nav-machine")
  if (await machine.isVisible()) {
    await machine.click()
    await app.getByTestId("machine-panel").waitFor()
    await capture.caption("This Machine: processor, memory, swap and disks")
    await capture.wait(1800)
    await app.getByTestId("nav-processes").click()
    await app.getByTestId("process-row").first().waitFor()
  }
  await capture.wait(800)
}
