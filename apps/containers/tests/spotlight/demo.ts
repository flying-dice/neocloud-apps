type Locator = {
  first(): Locator
  locator(selector: string): Locator
  click(): Promise<void>
  hover(): Promise<void>
  fill(text: string): Promise<void>
  inputValue(): Promise<string>
  isVisible(): Promise<boolean>
  waitFor(): Promise<void>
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

// A read-only walk through Containers on the shared dev preview: the scoped list and its search, a container's Details
// when the scope has one, then Images and Recipes from the sidebar. It only reads and navigates, so it never starts,
// stops, creates or removes a container, changes the Docker in use or edits a recipe. With an empty scope or an
// unreachable provider it shows that state instead.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  await capture.wait(1200)
  const searchInput = app.getByTestId("container-search").locator("input")
  // The search shows only once Docker has answered with the scope's containers, even none.
  const answered = await searchInput.isVisible()
  if (answered) {
    await searchInput.hover()
    await capture.caption("Find a container by name or image")
    const originalQuery = await searchInput.inputValue()
    await searchInput.fill("demo")
    if ((await searchInput.inputValue()) !== "demo") throw Error("Search did not accept the query")
    await capture.wait(1000)
    await searchInput.fill(originalQuery)
    if ((await searchInput.inputValue()) !== originalQuery) throw Error("Search was not restored")
  } else {
    await capture.caption("Containers says when Docker is not answering")
  }
  await capture.wait(1400)

  const row = app.getByTestId("container-row").first()
  if (await row.isVisible()) {
    await row.click()
    await app.getByTestId("inspector-views").waitFor()
    await capture.caption("A container shows its image, its state and what Docker reports about it")
    await capture.wait(2200)
    const back = app.getByTestId("back-to-containers")
    if (await back.isVisible()) await back.click()
  } else if (answered) {
    await capture.caption("An empty scope lists no containers")
    await capture.wait(1600)
  }

  // The sidebar is an overlay below 900 pixels and docked beside the list above.
  const places: [string, string][] = [
    ["nav-images", "Images, Volumes and Networks say when the provider cannot list them"],
    ["nav-recipes", "Recipes keep the Dockerfiles for images"],
    ["nav-containers", "Back to all containers"],
  ]
  for (const [place, text] of places) {
    const toggle = app.getByTestId("sidebar-toggle")
    if (await toggle.isVisible()) await toggle.click()
    await app.getByTestId(place).click()
    await capture.caption(text)
    await capture.wait(1600)
  }
}
