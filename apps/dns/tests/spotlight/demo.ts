// The dev preview's walkthrough. Spotlight hands the demo a frame locator, not a Playwright page: only DOM queries and
// plain actions work (no evaluate). The dev workspace is shared, so the demo only reads: it searches, opens a name and
// Settings, and changes nothing. With no saved names it shows the empty list instead.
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
  }
  capture: {
    caption(text: string): Promise<void>
    wait(ms: number): Promise<void>
  }
}

export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  await app.getByTestId("names-count").waitFor()
  await capture.caption("DNS names on Framework7")
  await capture.wait(1200)

  const searchInput = app.getByTestId("search-names").locator("input")
  if (await searchInput.isVisible()) {
    await searchInput.hover()
    await capture.caption("Search the DNS names")
    const originalQuery = await searchInput.inputValue()
    await searchInput.fill("example")
    if ((await searchInput.inputValue()) !== "example") throw Error("Search did not accept the query")
    await capture.wait(1000)
    await searchInput.fill(originalQuery)
    if ((await searchInput.inputValue()) !== originalQuery) throw Error("Search was not restored")
  }

  const firstRow = app.getByTestId("record-row").first()
  if (await firstRow.isVisible()) {
    await firstRow.click()
    await app.getByTestId("record-title").waitFor()
    await capture.caption("A name, the names it answers for and its other addresses")
    await capture.wait(1800)
    const back = app.getByTestId("back-to-names")
    if (await back.isVisible()) await back.click()
  } else {
    await capture.caption("No names are saved in the dev workspace yet")
    await capture.wait(1500)
  }

  // Settings, from the sidebar: docked beside the list on a wide window, behind the round button otherwise.
  const toggle = app.getByTestId("sidebar-toggle")
  if (await toggle.isVisible()) await toggle.click()
  const settings = app.getByTestId("nav-settings")
  await settings.waitFor()
  await settings.click()
  await app.getByTestId("setting-row-port").waitFor()
  await capture.caption("Each setting is saved on its own")
  await capture.wait(1800)
}
