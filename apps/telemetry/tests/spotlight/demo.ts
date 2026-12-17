// These types mirror the app context supplied by dev-deploy with Spotlight: only locator calls, no page evaluation.
type Locator = {
  waitFor(): Promise<void>
  isVisible(): Promise<boolean>
  hover(): Promise<void>
  click(): Promise<void>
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

// Reads only, and changes nothing: no probe runs, nothing is copied and no record is opened, so no node, revision or
// record ID is shown. It walks the sidebar's views and says what the dev node offers. A node with trace reads shows its
// traces and the failed filter; the populated trace, log detail and probe states are shown against the fixture provider
// in the browser checks instead.
async function showSidebar(app: DemoContext["app"]) {
  const toggle = app.getByTestId("sidebar-toggle")
  if (!(await app.getByTestId("nav-logs").isVisible()) && (await toggle.isVisible())) {
    await toggle.click()
    await app.getByTestId("nav-logs").waitFor()
  }
}

export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  await app.getByTestId("logs-pane").waitFor()
  await capture.wait(1500)

  const failedFilter = app.getByTestId("failed-filter")
  if (await failedFilter.isVisible()) {
    // A node that records traces opens on them.
    await app.getByTestId("logs-pane").hover()
    await capture.caption("Recorded calls, newest first, with their failures counted")
    await capture.wait(1800)
    await failedFilter.hover()
    await capture.caption("Filter the list to failed traces")
    await capture.wait(1800)
  } else {
    await app.getByTestId("logs-pane").hover()
    await capture.caption("This node's app logs, newest first, from Info up")
    await capture.wait(1800)
    const severity = app.getByTestId("severity-filter")
    if (await severity.isVisible()) {
      await severity.hover()
      await capture.caption("Show and Written By narrow the list; Find a log searches it")
      await capture.wait(1800)
    }
  }

  await showSidebar(app)
  await app.getByTestId("nav-traces").click()
  await capture.wait(900)
  if (await app.getByTestId("traces-unavailable").isVisible()) {
    await capture.caption("Traces need a node that records them; this one says so")
  } else {
    await capture.caption("Traces: each call, step by step")
  }
  await capture.wait(1800)

  await showSidebar(app)
  await app.getByTestId("nav-probes").click()
  await capture.wait(900)
  if (await app.getByTestId("probes-unavailable").isVisible()) {
    await capture.caption("Try It's sample probes need trace reads too")
  } else {
    await capture.caption("Try It runs harmless sample calls, one at a time")
  }
  await capture.wait(1800)

  await showSidebar(app)
  await app.getByTestId("nav-logs").click()
  await app.getByTestId("logs-pane").waitFor()
  await capture.caption("Back to Logs")
  await capture.wait(1500)
}
