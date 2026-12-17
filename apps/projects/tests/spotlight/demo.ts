type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
  first(): Locator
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

// Reads the shared dev workspace and changes nothing. It opens the project list where it is a separate screen, walks
// the board, opens the first card and cancels without editing, then visits Issues and Pages and returns to Board.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  await capture.wait(1200)

  const toggle = app.getByTestId("sidebar-toggle")
  if (await toggle.isVisible()) {
    await toggle.hover()
    await capture.caption("The project list opens from the toolbar")
    await toggle.click()
    await app.getByTestId("projects-sidebar-title").waitFor()
    await capture.wait(1500)
    // Select the current project again. An empty phone list has no project to open.
    const back = app.getByTestId("sidebar-back")
    const current = app.locator('#projects-sidebar [aria-current="true"]')
    if (await current.isVisible()) await current.click()
    else if (await back.isVisible()) await back.click()
    else return
    await toggle.waitFor()
  }

  const title = app.getByTestId("project-title")
  // Fall back to the workspace when the dev workspace has no project or did not load.
  if (!(await title.isVisible())) {
    await capture.caption("Projects workspace")
    await capture.wait(1800)
    return
  }
  await title.hover()
  await capture.caption("Each project keeps its board, issues and pages")
  await capture.wait(1500)

  const board = app.getByTestId("project-board")
  await board.hover()
  await capture.caption("The board groups issues into To Do, In Progress and Done")
  await capture.wait(1800)

  const card = app.locator('[data-testid^="open-issue-"]').first()
  if (await card.isVisible()) {
    await card.hover()
    await capture.caption("Open a card to see its status, type and priority")
    await card.click()
    const cancel = app.getByTestId("editor-cancel")
    await cancel.waitFor()
    await capture.wait(1800)
    // Nothing was typed, so the sheet closes without asking.
    await cancel.click()
    await capture.wait(800)
  }

  for (const [view, caption] of [
    ["issues", "Issues lists every issue, oldest first"],
    ["pages", "Pages holds the project's tree of pages"],
  ]) {
    const tab = app.getByTestId(`project-view-${view}`)
    await tab.click()
    await capture.caption(caption)
    await capture.wait(1800)
  }
  await app.getByTestId("project-view-board").click()
  await capture.caption("Back to the board")
  await capture.wait(1500)
}
