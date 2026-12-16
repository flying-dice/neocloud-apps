"""The Home Screen grid keeps one icon in the Tab order as the registry changes under it, and Home reports the registry's
first load: progress, then the apps, or a failure with Try Again that keeps the last visit's windows."""

import re

from playwright.sync_api import expect

from launcher_fixture import REGISTRY, URL, Fixture, search_input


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


def check_registry_states(browser):
    """A failed first load says so on a solid card and keeps the saved windows. Try Again shares a request still in
    flight with the periodic refresh, and its answer brings back the apps and the windows."""
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    page.clock.install()
    fixture = Fixture(page)
    page.goto(URL)
    page.get_by_test_id("home-notes").click()
    window = page.get_by_test_id("window-notes")
    expect(window).to_be_visible()
    card = page.get_by_test_id("home-state")
    expect(card).to_be_hidden()

    held = []
    page.route("**/apps/apps/api/apps", lambda route: route.fulfill(status=503) if not held else held.append(route))
    page.reload()
    expect(card).to_have_attribute("data-state", "failed")
    expect(card).to_contain_text("Couldn’t Load Apps")
    expect(page.get_by_role("status")).to_contain_text("Open apps stay loaded")
    expect(page.locator(".search-entry")).to_be_visible()   # shown, but there is nothing to search yet
    expect(search_input(page)).to_be_disabled()
    expect(window).to_have_count(0)
    page.keyboard.press("Control+k")   # going Home before the windows are restored must not forget them
    assert page.evaluate('JSON.parse(localStorage.getItem("neocloud:desktop"))[0].id') == "notes", "saved windows wait"
    surface = card.evaluate("el => getComputedStyle(el).backgroundColor")
    assert surface.startswith("rgb("), surface   # a solid card, not text on the wallpaper

    held.append(None)   # from now on, hold the registry's answers
    retry = page.get_by_test_id("home-retry")
    retry.click()
    expect(card).to_have_attribute("data-state", "failed")   # a later attempt keeps the failure until it answers
    expect(retry).to_have_class(re.compile(r"\bdisabled\b"))
    page.clock.run_for(20_000)   # the periodic refresh joins the request in flight
    assert len(held) == 2, f"one registry request in flight, not {len(held) - 1}"
    held[1].fulfill(json=fixture.registry)
    expect(card).to_be_hidden()
    expect(search_input(page)).to_be_enabled()
    expect(window).to_be_visible()   # the restored window, front as before
    expect(window).to_have_class(re.compile(r"\bfront\b"))
    assert not fixture.errors, fixture.errors
    page.close()


def check_registry_loading(browser):
    """Before the first answer Home shows progress, and Search waits for the apps."""
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    fixture = Fixture(page, hold_registry=True)
    page.goto(URL)
    card = page.get_by_test_id("home-state")
    expect(card).to_have_attribute("data-state", "loading")
    expect(card.locator(".preloader")).to_be_visible()
    expect(page.get_by_role("status")).to_have_text("Loading apps")
    expect(page.locator(".search-entry")).to_be_hidden()
    fixture.release_registry()
    expect(page.get_by_test_id("home-notes")).to_be_visible()
    expect(card).to_be_hidden()
    page.close()
