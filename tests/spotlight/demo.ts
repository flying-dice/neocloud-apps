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
  const title = (await icons.first().innerText()).trim()
  if (!title) throw Error("Expected a labelled app on the Home Screen")

  await capture.caption("Find " + title + " on the Home Screen")
  await search.fill(title)
  const clear = app.getByTestId("search-clear")
  await clear.waitFor()
  if ((await search.inputValue()) !== title || (await icons.first().innerText()).trim() !== title) {
    throw Error("The search did not show " + title)
  }
  await capture.wait(1200)
  await clear.click()
  await clear.waitFor({ state: "hidden" })
  if ((await search.inputValue()) !== "" || (await icons.count()) !== total) {
    throw Error("Clearing search did not restore the app grid")
  }
  await capture.caption("Back to all apps")
  await capture.wait(1300)
}
