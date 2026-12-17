// A Spotlight walkthrough of the starter, for an app's dev preview. Spotlight hands the demo a frame locator, not a
// Playwright page: only DOM queries and plain actions work (no evaluate). It only reads: it opens two items and goes back.
type Locator = {
  waitFor(options?: { state?: "hidden" | "visible", timeout?: number }): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  first(): Locator
  innerText(): Promise<string>
  locator(selector: string): Locator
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
  await app.getByTestId("items-page").waitFor()
  const empty = app.getByTestId("items-empty")
  await app.locator('[data-testid="item-row"], [data-testid="items-empty"], [data-testid="items-problem"]').first().waitFor()
  if (await empty.isVisible()) {
    await capture.caption("The API returned no items")
    await capture.wait(1500)
    return
  }
  await capture.caption("The starter's items, on Framework7 Svelte")
  await capture.wait(1200)

  for (const index of [0, 1]) {
    const row = app.locator(`[data-testid="item-row"] >> nth=${index}`)
    if (!(await row.isVisible())) break
    const title = (await row.locator(".item-title").innerText()).trim()
    await row.hover()
    await capture.caption(`Open “${title}”`)
    await row.click()
    const heading = app.locator('[data-testid="item-page"].page-current [data-testid="item-title"]')
    await heading.waitFor()
    if ((await heading.innerText()).trim() !== title) throw Error(`Expected ${title}`)
    await capture.wait(1500)
    // On a phone the item slides over the list; Back returns to it. Beside the list there is no Back.
    const back = app.locator('[data-testid="item-page"].page-current [data-testid="back"]')
    if (await back.isVisible()) {
      await back.hover()
      await capture.caption("Back to the items")
      await back.click()
      await app.getByTestId("item-page").waitFor({ state: "hidden" })
      await capture.wait(900)
    }
  }
  await capture.caption("")
}
