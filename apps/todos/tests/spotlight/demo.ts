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

// Reads the shared dev board and changes nothing: no todo is added, completed, edited or deleted. It shows the smart
// lists and My Lists, opens the first todo and its Due Day sheet, cancels, and returns to Today. Adding, completing and
// restoring are shown against disposable fixture data in the browser checks instead.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("todos-workspace").waitFor()
  await capture.wait(1200)

  // Below 900 the lists open from the bar: as their own screen on a phone, over the board from 700.
  const toggle = app.getByTestId("todos-show-lists")
  const library = app.getByTestId("todos-library")
  if (await toggle.isVisible()) {
    await toggle.hover()
    await capture.caption("Lists open from the toolbar")
    await toggle.click()
    await app.locator("#lists-title").waitFor()
  }
  await library.hover()
  await capture.caption("Smart lists gather todos by day, flag and completion; My Lists hold your own")
  await capture.wait(1800)

  const today = app.locator('#todos-lists [data-scope="today"]')
  await today.click()
  await app.locator("#board-title").waitFor()
  await capture.caption("Today shows what is due, overdue days in red")
  await capture.wait(1800)

  const row = app.locator('[data-testid^="todos-open-"]').first()
  // Fall back to the board when the dev board has nothing due today or did not load.
  if (!(await row.isVisible())) {
    await capture.caption("Todos workspace")
    await capture.wait(1800)
    return
  }
  await row.hover()
  await capture.caption("Open a todo to see its notes, due day, flag and list")
  await row.click()
  const due = app.getByTestId("todos-edit-due")
  await due.waitFor()
  await capture.wait(1800)

  await due.click()
  const sheet = app.getByTestId("todos-due-sheet")
  await sheet.waitFor()
  await capture.caption("Due Day offers Today, Tomorrow, Next Week or any day")
  await capture.wait(2000)
  // Cancel leaves the todo as it was.
  await app.getByTestId("todos-due-cancel").click()
  await capture.wait(900)

  const back = app.getByTestId("todos-detail-back")
  if (await back.isVisible()) {
    await back.click()
    await app.locator("#board-title").waitFor()
  }
  await capture.caption("Back to Today")
  await capture.wait(1500)
}
