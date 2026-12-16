"""The Home Screen grid keeps one icon in the Tab order as the registry changes under it, and Home reports the registry's
first load: progress, then the apps, or a failure with Try Again that keeps the last visit's windows."""

import re

from playwright.sync_api import expect

from launcher_fixture import REGISTRY, URL, Fixture, search_input

POLL, REQUEST_TIMEOUT = 20_000, 10_000   # the launcher's registry refresh and request deadline (ms)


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
    """A failed first load says so on a solid card, with all of Try Again in view, and keeps the saved windows. A stalled
    request gives up after its timeout. Try Again shares a request still in flight with the periodic refresh, and its
    answer brings back the apps and the windows."""
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    page.clock.install()
    fixture = Fixture(page)
    page.goto(URL)
    page.get_by_test_id("home-notes").click()
    window = page.get_by_test_id("window-notes")
    expect(window).to_be_visible()
    card = page.get_by_test_id("home-state")
    expect(card).to_be_hidden()

    held = []   # registry requests left unanswered once holding starts
    hold = False
    page.route("**/apps/apps/api/apps", lambda route: held.append(route) if hold else route.fulfill(status=503))
    page.reload()
    expect(card).to_have_attribute("data-state", "failed")
    expect(card).to_contain_text("Couldn’t Load Apps")
    expect(page.get_by_role("status")).to_contain_text("Open apps stay loaded")
    expect(page.locator(".search-entry")).to_be_visible()   # shown, but there is nothing to search yet
    expect(search_input(page)).to_be_disabled()
    expect(window).to_have_count(0)
    # Ctrl+K runs openSearch(), whose goHome() saves the desktop: before the windows are restored it must not forget them
    page.keyboard.press("Control+k")
    assert page.evaluate('JSON.parse(localStorage.getItem("neocloud:desktop"))[0].id') == "notes", "saved windows wait"
    surface = card.evaluate("el => getComputedStyle(el).backgroundColor")
    assert surface.startswith("rgb("), surface   # a solid card, not text on the wallpaper

    retry = page.get_by_test_id("home-retry")
    # the whole card, Try Again included, is in view without scrolling
    assert card.evaluate("""el => {
        const area = el.parentElement.getBoundingClientRect(), button = el.querySelector('.home-retry').getBoundingClientRect();
        return el.scrollHeight <= el.clientHeight && button.top >= area.top && button.bottom <= area.bottom;
    }"""), "Try Again is fully visible"
    expect(retry).to_be_in_viewport(ratio=1)

    hold = True
    retry.click()
    expect(card).to_have_attribute("data-state", "failed")   # a later attempt keeps the failure until it answers
    expect(retry).to_have_class(re.compile(r"\bdisabled\b"))
    page.clock.run_for(REQUEST_TIMEOUT)   # a registry that never answers releases Try Again
    expect(retry).not_to_have_class(re.compile(r"\bdisabled\b"))
    held[0].abort("aborted")   # release the timed-out request's intercepted route
    expect(card).to_have_attribute("data-state", "failed")
    page.clock.run_for(POLL - REQUEST_TIMEOUT - 1_000)   # just before the next poll
    retry.click()
    page.clock.run_for(2_000)   # the poll falls due while Try Again is in flight, and joins it
    assert len(held) == 2, f"the poll shares the request in flight: {len(held)} requests"
    held[-1].fulfill(json=fixture.registry)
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
