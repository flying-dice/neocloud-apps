type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  first(): Locator
  locator(selector: string): Locator
  fill(text: string): Promise<void>
  inputValue(): Promise<string>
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

// Read-only on the shared dev preview: the demo searches and opens a service, which only reads. It never starts, stops
// or changes a service.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  await capture.wait(1200)
  const searchInput = app.getByTestId("search").locator("input")
  // Fall back to the workspace when no service manager answers or no service is approved.
  if (await searchInput.isVisible()) {
    await searchInput.hover()
    await capture.caption("Find a service by name")
    const originalQuery = await searchInput.inputValue()
    await searchInput.fill("demo")
    if ((await searchInput.inputValue()) !== "demo") throw Error("Search did not accept the query")
    await capture.wait(1000)
    await searchInput.fill(originalQuery)
    if ((await searchInput.inputValue()) !== originalQuery) throw Error("Search was not restored")
    const firstRow = app.locator('[data-testid^="row-"]').first()
    if (await firstRow.isVisible()) {
      await capture.caption("Read a service's state and settings")
      await firstRow.click()
      await app.getByTestId("detail").waitFor()
      await capture.wait(1500)
    }
  } else {
    await capture.caption("Services workspace")
  }
  await capture.wait(1800)
}
