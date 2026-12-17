// Spotlight's own locators: getByTestId, getByRole and locator, narrowed with first(), and its actions and reads.
type Locator = {
  waitFor(options?: { state?: "attached" | "detached" | "visible" | "hidden", timeout?: number }): Promise<void>
  isVisible(): Promise<boolean>
  count(): Promise<number>
  innerText(): Promise<string>
  getAttribute(name: string): Promise<string | null>
  hover(): Promise<void>
  click(): Promise<void>
  fill(value: string): Promise<void>
  press(key: string): Promise<void>
  inputValue(): Promise<string>
  first(): Locator
  locator(selector: string): Locator
  getByTestId(id: string): Locator
  getByRole(role: string, options?: { name?: string, exact?: boolean }): Locator
}

type DemoContext = {
  app: Locator
  capture: {
    caption(text: string): Promise<void>
    wait(ms: number): Promise<void>
  }
}

// A read-only walk through the approved layout on the shared dev data: it browses the Library, searches, opens a skill,
// switches Preview and Source, opens the Skill actions and a file, and never adds, edits, renames or deletes anything.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("skills-workspace").waitFor()
  // The Library and list draw placeholder rows until the skills arrive.
  await app.getByTestId("skills-list-loading").waitFor({ state: "detached", timeout: 12000 })

  const all = app.getByTestId("skills-library-row-all")
  if (await all.isVisible()) {
    await all.hover()
    await capture.caption("All Skills and each tag, with how many skills use it")
    await capture.wait(1400)
    await all.click()
  }

  const rows = app.locator('#skill-list [data-testid^="skills-row-"]')
  if (!(await rows.count())) {
    await capture.caption("No skills on this node yet")
    await capture.wait(1800)
    return
  }

  const toggle = app.getByTestId("skills-search-toggle")
  const search = app.getByRole("searchbox", { name: "Find a skill" })
  const expandable = await toggle.isVisible()
  if (expandable || await search.isVisible()) {
    if (expandable) await toggle.click()
    await search.waitFor()
    await capture.caption("Find a skill by its name or description")
    const name = (await rows.first().locator(".item-title").innerText()).trim()
    await search.fill(name.slice(0, 4))
    await capture.wait(1200)
    if (!(await rows.count())) throw Error("Search hid the skill it was given")
    await search.fill("")
    if ((await search.inputValue()) !== "") throw Error("Search was not cleared")
    if (expandable) await toggle.click()
  }

  await rows.first().click()
  const heading = app.locator("#detail-heading")
  await heading.waitFor()
  await app.locator("#skill-detail .skills-hero").waitFor()
  await capture.caption("The skill: its Properties, Files and instructions")
  await capture.wait(1800)

  const source = app.getByRole("tab", { name: "Source" })
  if (await source.isVisible()) {
    await source.click()
    await capture.caption("Source shows SKILL.md as written, front matter included")
    await capture.wait(1400)
    await app.getByRole("tab", { name: "Preview" }).click()
  }

  const actions = app.getByTestId("skills-actions")
  await actions.click()
  const edit = app.getByRole("menuitem", { name: "Edit" })
  await edit.waitFor()
  await capture.caption("Skill actions: edit, copy, add and rename, deletes last")
  await capture.wait(1600)
  await edit.press("Escape")
  await edit.waitFor({ state: "detached" })

  const file = app.locator('#skill-detail .skills-files a[aria-label^="Open "]').first()
  if (await file.isVisible()) {
    await file.click()
    await capture.caption("A file of the skill, with Back to the skill")
    await capture.wait(1400)
    await app.getByTestId("skills-reader-back").click()
    await capture.wait(800)
  }
  await capture.caption("")
}
