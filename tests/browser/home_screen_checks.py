"""The Home Screen grid keeps one icon in the Tab order as the registry changes under it."""

from playwright.sync_api import expect

from launcher_fixture import REGISTRY, URL, Fixture


def check_tab_stop_after_refresh(browser):
    """The arrow keys move the grid's Tab stop. A refresh that drops that icon moves the stop to one still shown."""
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    page.clock.install()
    fixture = Fixture(page)
    page.goto(URL)
    notes, tasks = page.get_by_test_id("home-notes"), page.get_by_test_id("home-tasks")
    notes.focus()
    page.keyboard.press("ArrowRight")
    expect(tasks).to_be_focused()
    expect(tasks).to_have_attribute("tabindex", "0")
    expect(notes).to_have_attribute("tabindex", "-1")
    fixture.registry = REGISTRY[:1]
    page.clock.run_for(20_000)   # the launcher reloads the registry every 20 seconds
    expect(tasks).to_have_count(0)
    expect(notes).to_have_attribute("tabindex", "0")
    assert not fixture.errors, fixture.errors
    page.close()
