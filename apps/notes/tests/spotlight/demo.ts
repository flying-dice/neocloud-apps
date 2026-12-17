type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  locator(selector: string): Locator
  fill(text: string): Promise<void>
  inputValue(): Promise<string>
  press(key: string): Promise<void>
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

// A read-only walk through the approved layout on the shared dev data: it browses, searches, opens a note and its menu,
// and never types into, pins, moves or deletes one.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("notes-workspace").waitFor()
  // The list draws placeholder rows until the notes arrive.
  await capture.wait(1500)

  const allNotes = app.getByTestId("notes-folder-all")
  if (await allNotes.isVisible()) {
    await allNotes.hover()
    await capture.caption("Library and My Folders, with each folder's count")
    await capture.wait(1200)
  }

  const searchInput = app.getByTestId("notes-search").locator("input")
  if (await searchInput.isVisible()) {
    await searchInput.hover()
    await capture.caption("Search covers every folder")
    const originalQuery = await searchInput.inputValue()
    await searchInput.fill("demo")
    if ((await searchInput.inputValue()) !== "demo") throw Error("Search did not accept the query")
    await capture.wait(1200)
    await searchInput.fill(originalQuery)
    if ((await searchInput.inputValue()) !== originalQuery) throw Error("Search was not restored")
    await capture.wait(800)
  }

  const firstNote = app.locator('#notes [data-testid^="notes-note-"] >> nth=0')
  if (await firstNote.isVisible()) {
    await firstNote.click()
    await app.getByTestId("notes-detail").waitFor()
    await capture.caption("Pinned notes first, then by date; the note's first line is its title")
    await capture.wait(1800)
    const actions = app.getByTestId("notes-actions")
    if (await actions.isVisible()) {
      await actions.click()
      const menu = app.locator('.notes-menu [role="menuitem"] >> nth=0')
      await menu.waitFor()
      await capture.caption("The note's actions, in a menu that closes with Escape")
      await capture.wait(1400)
      await menu.press("Escape")
      await capture.wait(600)
    }
    const back = app.getByTestId("notes-back")
    if (await back.isVisible()) {
      await back.click()
      await capture.wait(800)
    }
  } else {
    await capture.caption("Notes workspace")
    await capture.wait(1800)
  }
}
