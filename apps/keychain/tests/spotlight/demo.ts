// The MR preview's walkthrough. The recorder opens the dev Home Screen, selects Keychain and runs this in its window.
// Only Spotlight's supported locators are used: getByTestId, getByRole and locator, with waitFor, isVisible, count,
// innerText, hover, click and fill. The walkthrough never presses Show, Add or Delete: it reads and navigates only.
type Locator = {
  waitFor(options?: { state?: "visible" | "hidden", timeout?: number }): Promise<void>
  first(): Locator
  isVisible(): Promise<boolean>
  count(): Promise<number>
  innerText(): Promise<string>
  hover(): Promise<void>
  click(): Promise<void>
  fill(text: string): Promise<void>
  locator(selector: string): Locator
  getByRole(role: string, options: { name: string, exact?: boolean }): Locator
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

export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  const unavailable = app.getByTestId("availability-unavailable")
  const list = app.getByTestId("list")
  // The availability check answers within its 8 second timeout: unavailable, a list, or a failed check with Retry.
  await app.locator('[data-testid="availability-unavailable"], [data-testid="list"], [data-testid="empty"], [data-testid="availability-error"]')
    .first().waitFor({ timeout: 12000 })

  // Below 900 the Library opens over the list from the toolbar and All Items returns to the list.
  async function visitLibrary() {
    const open = app.getByTestId("library-open")
    if (!(await open.isVisible())) return
    await capture.caption("The Library: All Items and the accounts in use")
    await open.click()
    await app.getByTestId("library-all-items").waitFor()
    await capture.wait(1200)
    await app.getByTestId("library-all-items").click()
    await app.getByTestId("library-pane").waitFor({ state: "hidden" })
  }

  if (await unavailable.isVisible()) {
    // The published NeoCloud host has no credential adapter yet (NEOC-616): Keychain says so and why.
    await capture.caption("Keychain checks this node for credential access")
    await unavailable.hover()
    await capture.wait(1200)
    const reason = (await app.getByTestId("availability-reason").innerText()).trim()
    if (!reason) throw Error("Expected the host's reason beside Keychain unavailable")
    await capture.caption(reason)
    await capture.wait(1800)
    await visitLibrary()
    await capture.caption("")
    return
  }

  if (await list.isVisible()) {
    const rows = list.getByRole("button", { name: "account", exact: false })
    const total = await rows.count()
    if (!total) throw Error("Expected items in the list")
    await capture.caption(`${(await app.getByTestId("count").innerText()).trim()} in the keychain`)
    await capture.wait(1200)
    const first = (await rows.first().innerText()).split("\n")[0].trim()
    const search = app.getByTestId("search").locator("input")
    await capture.caption("Search by service or account")
    await search.fill(first.slice(0, 4))
    await capture.wait(1200)
    await app.getByTestId("search-clear").click()
    await capture.caption("An item shows its account; its password stays hidden until Show")
    await rows.first().click()
    await app.getByTestId("password-hidden").waitFor()
    await capture.wait(1800)
    if (await app.getByTestId("detail-back").isVisible()) await app.getByTestId("detail-back").click()
    await visitLibrary()
  } else {
    await capture.caption("Keychain")
    await capture.wait(1800)
  }
  await capture.caption("")
}
