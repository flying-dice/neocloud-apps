type Locator = {
  first(): Locator
  click(): Promise<void>
  hover(): Promise<void>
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

// A read-only walk through Pages on the shared dev preview: the server's status, a site when there is one, then Settings
// and Server Log. It only reads and navigates, so it never adds, changes or removes a site. Without a hosting provider
// (a stock node, such as dev) it shows the unavailable state instead of a site.
export default async function demo({ app, capture }: DemoContext) {
  await app.getByTestId("workspace").waitFor()
  const status = app.getByTestId("server-status")
  await status.waitFor()
  await status.hover()
  await capture.caption("Pages says whether this node is serving its sites")
  await capture.wait(1800)

  const site = app.getByTestId("open-site").first()
  if (await site.isVisible()) {
    await site.click()
    await app.getByTestId("detail-title").waitFor()
    await capture.caption("A site shows its addresses, its folder and whether it is on")
    await capture.wait(2200)
    const back = app.getByTestId("back-to-sites")
    if (await back.isVisible()) await back.click()
  } else {
    await capture.caption("Without a hosting provider Pages lists no sites and says why")
    await capture.wait(2200)
  }

  // The sidebar is an overlay below 900 pixels and docked beside the list above.
  const sections: [string, string][] = [
    ["nav-settings", "Settings show the Docker and the port for hostnames"],
    ["nav-log", "Server Log says where the node operator reads the log"],
    ["nav-sites", "Back to the sites"],
  ]
  for (const [section, text] of sections) {
    const toggle = app.getByTestId("sidebar-toggle")
    if (await toggle.isVisible()) await toggle.click()
    await app.getByTestId(section).click()
    await capture.caption(text)
    await capture.wait(1600)
  }
}
