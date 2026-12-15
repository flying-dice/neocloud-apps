"""Window menus under quick, repeated use: no popover may outlive its menu or fire on a destroyed one (!7 note 20000)."""

from playwright.sync_api import expect

from launcher_fixture import URL, Fixture


def dismiss_and_reopen(page, menu, errors):
    """Dismiss the menu and reopen it straight away. A late opening callback must never run on a destroyed popover."""
    for _ in range(3):
        menu.press("Enter")
        expect(page.get_by_role("menu")).to_be_visible()
        page.keyboard.press("Escape")
        expect(menu).to_be_focused()
        expect(page.locator(".window-popover")).to_have_count(0)
    assert not errors, errors


def check_rapid_menus(browser):
    """Choosing from window menus in quick succession, with Close and reopening, raises no page error."""
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    fixture = Fixture(page)
    page.goto(URL)
    window = page.get_by_test_id("window-notes")
    menu = window.locator(".window-menu")
    # From the ••• button: choose the first layout or the next, close and reopen with Escape and Enter, Reload, or Close,
    # each pressed straight after the last, with a pause between keys of 0 to 105 ms that changes each round.
    choices = (["Enter"], ["ArrowRight", "Enter"], ["Escape"], ["Escape", "Enter", "Escape"], ["ArrowUp", "ArrowUp", "Enter"],
               ["ArrowUp", "Enter"])
    for pause in range(0, 12 * 15, 15):
        for keys in choices:
            if not window.count():
                page.get_by_test_id("home-notes").click()
                expect(window).to_be_visible()
            menu.focus()
            for key in ["Enter", *keys]:
                page.keyboard.press(key)
                page.wait_for_timeout(pause % 120)
    expect(page.locator(".window-popover")).to_have_count(0)
    assert not fixture.errors, fixture.errors
    page.close()
