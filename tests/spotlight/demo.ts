type Locator = {
  waitFor(options?: { state?: "hidden" | "visible", timeout?: number }): Promise<void>
  first(): Locator
  filter(options: { hasText: string }): Locator
  innerText(): Promise<string>
  count(): Promise<number>
  click(): Promise<void>
  hover(): Promise<void>
  isVisible(): Promise<boolean>
  locator(selector: string): Locator
  getByRole(role: string, options: { name: string, exact?: boolean }): Locator
  fill(text: string): Promise<void>
  press(key: string): Promise<void>
  inputValue(): Promise<string>
}

type DemoContext = {
  app: {
    getByTestId(id: string): Locator
    getByRole(role: string, options: { name: string, exact?: boolean }): Locator
    locator(selector: string): Locator
  }
  capture: {
    caption(text: string): Promise<void>
    wait(ms: number): Promise<void>
  }
}

// The dev launcher's Calculator: find it, work out 7 × 6, go Home and come back to the same answer.
const APP = "calculator"

export default async function demo({ app, capture }: DemoContext) {
  const search = app.getByTestId("home-search").locator('[part="input"]')
  const icons = app.locator("[data-app]")
  await icons.first().waitFor()
  const total = await icons.count()
  const icon = app.getByTestId(`home-${APP}`)
  const title = (await icon.innerText()).trim()
  if (!title) throw Error(`Expected ${APP} on the Home Screen`)

  await capture.caption(`Search for ${title}`)
  await search.fill(title.slice(0, 4))
  await app.getByTestId("search-clear").waitFor()
  if ((await icons.count()) >= total) throw Error("Search did not filter the Home Screen")
  if ((await icons.first().innerText()).trim() !== title) throw Error(`First result is not ${title}`)
  await capture.wait(900)
  await capture.caption(`Enter opens ${title}`)
  await search.press("Enter")

  const window = app.getByTestId(`window-${APP}`)
  await window.waitFor()
  // Use Playwright frame selectors until flying-dice/spotlight#2 lands.
  const calculator = window.locator('iframe >> internal:control=enter-frame >> css=body')
  const result = calculator.getByRole("status", { name: "Result" })
  async function expectResult(expected: string) {
    await result.filter({ hasText: expected }).waitFor({ timeout: 10000 })
    const actual = (await result.innerText()).trim()
    if (actual !== expected) throw Error(`Expected ${expected}, saw ${actual}`)
  }
  async function press(caption: string, ...keys: string[]) {
    for (const name of keys) {
      const key = calculator.getByRole("button", { name, exact: true })
      await key.hover()
      // Repeating the caption repaints the pointer after it moves inside the iframe (flying-dice/spotlight#2).
      await capture.caption(caption)
      await key.click()
    }
  }
  await press("7 × 6", "7", "Multiply", "6", "Equals")
  await expectResult("42")
  await capture.wait(900)

  // Home: the bar on a tablet or desktop, the window menu on a phone. Either way the app stays loaded.
  await capture.caption("Back to the Home Screen")
  const homeBar = app.getByTestId("home-bar")
  if (await homeBar.isVisible()) {
    await homeBar.click()
  } else {
    await window.getByRole("button", { name: `${title}: window menu` }).click()
    await app.getByRole("menuitem", { name: "Home Screen" }).click()
  }
  await window.waitFor({ state: "hidden" })
  if ((await search.inputValue()) !== "") throw Error("Opening an app should reset the search")
  if ((await icons.count()) !== total) throw Error(`Expected ${total} icons on the Home Screen`)
  await capture.wait(900)

  await capture.caption(`Reopen ${title}: still 42`)
  await icon.click()
  await window.waitFor()
  await expectResult("42")
  await capture.wait(1300)
  await capture.caption("")
}
