type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  first(): Locator
  scrollIntoViewIfNeeded(): Promise<void>
  getByRole(role: string, options: { name: string, exact?: boolean }): Locator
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

// Reads the shared dev notebook and changes nothing: it opens the first note, shows Read with its related notes and
// backlinks, looks at the Markdown in Write without typing, and returns to Read.
export default async function demo({ app, capture }: DemoContext) {
  await app.locator("main.nb-workspace").waitFor()
  await capture.wait(1200)
  const listTitle = app.getByTestId("notes-list-title")
  const firstNote = app.getByTestId("note-row").first()
  // Fall back to the workspace when the dev notebook is empty or the Library covers the list.
  if (!(await listTitle.isVisible()) || !(await firstNote.isVisible())) {
    await capture.caption("Notebooks workspace")
    await capture.wait(1800)
    return
  }
  await listTitle.hover()
  await capture.caption("Browse notes in the current notebook")
  await capture.wait(1200)
  await firstNote.hover()
  await capture.caption("Open a note to read it")
  await firstNote.click()
  const pane = app.getByTestId("note-pane")
  const write = pane.getByRole("tab", { name: "Write", exact: true })
  const read = pane.getByRole("tab", { name: "Read", exact: true })
  await read.waitFor()
  await capture.wait(1500)

  const related = app.getByTestId("related-notes")
  if (await related.isVisible()) {
    await related.scrollIntoViewIfNeeded()
    await related.hover()
    await capture.caption("Related lists the notes this one links to")
    await capture.wait(1800)
  }
  const linkedFrom = app.getByTestId("linked-from")
  if (await linkedFrom.isVisible()) {
    await linkedFrom.scrollIntoViewIfNeeded()
    await linkedFrom.hover()
    await capture.caption("Linked from lists the notes that link here")
    await capture.wait(1800)
  }

  await write.hover()
  await capture.caption("Write keeps the Markdown exactly as written")
  await write.click()
  await app.getByTestId("draft").waitFor()
  await capture.wait(2000)
  await read.click()
  await capture.caption("Back to Read")
  await capture.wait(1800)
}
