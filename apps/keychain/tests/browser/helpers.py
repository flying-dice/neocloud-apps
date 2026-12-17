"""Locators, keyboard helpers and the settled-modal check shared by the browser checks."""

ACTIVE = """() => {
    const element = document.activeElement;
    return element?.dataset.testid || element?.closest('[data-testid]')?.dataset.testid || element?.id || element?.tagName;
}"""
IN_WORKSPACE = "() => !!document.activeElement?.closest('#workspace')"
# Outlasts Framework7's iOS modal transitions: a Popup or Popover takes 400 ms to open.
TRANSITION_MS = 450
OPEN_MODALS = "() => [...document.querySelectorAll('.modal-in, .backdrop-in')].map(element => element.className)"


def row(page, service, account):
    return page.get_by_test_id(f"item-{service}/{account}")


def tab_stops(page, presses):
    stops = []
    for _ in range(presses):
        page.keyboard.press("Tab")
        stops.append(page.evaluate(ACTIVE))
    return stops


def target_size(control):
    bounds = control.bounding_box()
    assert bounds and bounds["width"] >= 44 and bounds["height"] >= 44, bounds


def settled(page):
    """No modal or backdrop is left on screen once Framework7's transitions are over."""
    page.wait_for_timeout(TRANSITION_MS)
    still_open = page.evaluate(OPEN_MODALS)
    assert not still_open, still_open
