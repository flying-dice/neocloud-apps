type Locator = {
  waitFor(options?: { state: "hidden" }): Promise<void>
  first(): Locator
  innerText(): Promise<string>
  count(): Promise<number>
  click(): Promise<void>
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

export default async function demo({ app, capture }: DemoContext) {
  const search = app.getByTestId("home-search").locator('[part="input"]')
  const icons = app.locator("[data-app]")
  await icons.first().waitFor()
  const total = await icons.count()
  const firstTitle = async () => (await icons.first().innerText()).trim()
  const title = await firstTitle()
  if (!title) throw Error("Expected a labelled app on the Home Screen")

  await capture.caption("Find " + title + " on the Home Screen")
  await search.fill(title)
  const clear = app.getByTestId("search-clear")
  await clear.waitFor()
  if ((await search.inputValue()) !== title) throw Error("Search input lost the query")
  if ((await firstTitle()) !== title) throw Error("First result is not " + title)
  await capture.wait(1200)
  await clear.click()
  await clear.waitFor({ state: "hidden" })
  if ((await search.inputValue()) !== "") throw Error("Search input did not clear")
  const restored = await icons.count()
  if (restored !== total) throw Error(`Expected ${total} icons after clearing search, found ${restored}`)
  await capture.caption("Back to all apps")
  await capture.wait(1300)
}
