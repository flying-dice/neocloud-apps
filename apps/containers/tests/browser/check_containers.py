"""Exercise the packaged Containers frontend at NeoCloud's application mount."""

import argparse
import json
import traceback
from collections.abc import Callable
from contextlib import contextmanager
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import (
    CODE, CONTAINER_ID, DESIGN_CONTAINERS, DUPLICATE, IMAGE, MOUNT, NAME, OFFLINE, RECIPE_REFUSAL, WRONG_CODE, ContainersAPI, serve,
)


DRAFT = "FROM alpine:3.20\nRUN printf 'browser acceptance'"
UPDATED = f"{DRAFT}\nLABEL purpose=test"
LOADING = re.compile(r"loading|checking|connecting|unlocking", re.I)
UNAVAILABLE = re.compile(r"unavailable|not supported|read.only", re.I)


def button(page, name):
    return page.get_by_role("button", name=name, exact=isinstance(name, str))


def row(page):
    return page.get_by_test_id("container-row").filter(has_text=NAME)


def activate(target, touch):
    expect(target).to_be_visible()
    if touch:
        bounds = target.bounding_box()
        assert bounds["height"] >= 44 and bounds["width"] >= 44, "Touch target is smaller than 44×44"
        target.tap()
    else:
        target.focus()
        target.press("Enter")


def assert_private(page):
    html = page.content()
    assert CODE not in html and WRONG_CODE not in html, "Access code leaked into HTML"
    assert page.evaluate("!localStorage.length && !sessionStorage.length"), "Unexpected browser storage"
    assert not page.context.cookies(), "Unexpected application cookies"


def assert_no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert page.evaluate("visualViewport.scale === 1")
    assert page.evaluate("""() => [...document.querySelectorAll('main, aside, nav')].every(
        element => !element.clientWidth || element.scrollWidth <= element.clientWidth + 1)""")
    viewport = page.locator("meta[name=viewport]").get_attribute("content")
    assert not re.search(r"user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\D|$)", viewport, re.I)


def wait_for_app(page):
    # Framework7 is ready and the app has attached its event handlers.
    page.wait_for_function("""() => {
        const workspace = document.querySelector("#workspace");
        return workspace && !workspace.inert && document.querySelector(".framework7-root");
    }""")


def open_app(page, url):
    page.goto(url)
    wait_for_app(page)


def choose_view(page, name, touch):
    """Logs and Details are a Framework7 strong segmented control: its tabs are drawn 24 or more high, as on the card,
    and 44 or more wide."""
    tab = page.get_by_test_id("inspector-views").get_by_role("tab", name=name)
    expect(tab).to_be_visible()
    if touch:
        bounds = tab.bounding_box()
        assert bounds["height"] >= 24 and bounds["width"] >= 44, "Segment is smaller than 44×24"
        tab.tap()
    else:
        tab.focus()
        tab.press("Enter")
    expect(tab).to_have_attribute("aria-selected", "true")


def inspect(page, touch=False):
    activate(row(page), touch)
    expect(page.get_by_test_id("container-details")).to_contain_text(re.compile("Restart policy", re.I))
    expect(page.get_by_text(IMAGE, exact=True).last).to_be_visible()
    expect(page.get_by_test_id("read-only-note")).to_contain_text(UNAVAILABLE)
    choose_view(page, "Logs", touch)
    expect(page.get_by_test_id("logs-unavailable")).to_contain_text(UNAVAILABLE)
    expect(page.get_by_test_id("logs-unavailable")).to_be_visible()
    choose_view(page, "Details", touch)


def inventory_access(page, url, api):
    open_app(page, url)
    expect(row(page)).to_be_visible()
    expect(page.get_by_test_id("access-code")).to_have_count(0)
    # The qualified provider neither creates containers nor changes Docker: the operator-configured state.
    expect(page.get_by_test_id("new-container")).to_have_count(0)
    expect(page.get_by_test_id("choose-docker")).to_have_count(0)
    expect(page.get_by_test_id("docker")).to_contain_text("Scoped to browser")
    expect(button(page, "Lock Docker")).to_have_count(0)
    expect(row(page)).to_contain_text("Running", ignore_case=True)
    expect(row(page)).to_contain_text(IMAGE)
    expect(row(page)).to_have_accessible_name(re.compile(f"{NAME}.*{re.escape(IMAGE)}.*running", re.I))
    inspect(page)
    assert ("GET", "/api/workspace/containers", False, False) in api.requests
    assert ("GET", f"/api/workspace/containers/{CONTAINER_ID}", False, False) in api.requests
    assert_private(page)
    page.reload()
    expect(row(page)).to_be_visible()
    assert all(not sent for _, _, _, sent in api.requests)


def docker_refusal(page, url, api):
    api.docker_reply.clear()
    api.offline = True
    open_app(page, url + "/")
    try:
        progress = page.get_by_test_id("loading-status")
        expect(progress).to_have_attribute("role", "status")
        expect(progress).to_have_text(LOADING)
        expect(page.get_by_test_id("inventory-loading")).to_have_attribute("aria-busy", "true")
        expect(row(page)).to_have_count(0)
    finally:
        api.docker_reply.set()
    expect(page.get_by_test_id("docker-status")).to_contain_text(OFFLINE)
    expect(page.get_by_test_id("docker-status")).to_be_visible()
    expect(row(page)).to_have_count(0)
    api.offline = False
    api.empty = True
    retry(page)
    expect(page.get_by_text(re.compile(r"no containers", re.I)).first).to_be_visible()
    api.empty = False
    retry(page)
    expect(row(page)).to_be_visible()


def retry(page):
    recovery = button(page, re.compile(r"^(retry|refresh)$", re.I))
    activate(recovery.first, False)


def navigate(page, name, touch=False):
    target = page.get_by_test_id("nav-" + name.lower())
    toggle = page.get_by_test_id("sidebar-toggle")
    # Under 900 the sidebar is an overlay, closed after each choice (it is still sliding away while it closes).
    if toggle.count() and toggle.get_attribute("aria-expanded") == "false":
        activate(toggle, touch)
    activate(target, touch)


def browse(page, url, api, *, touch, wide):
    open_app(page, url + "/")
    expect(row(page)).to_be_visible()
    search = page.get_by_test_id("container-search").locator("input")
    search.fill("filter-that-matches-nothing")
    expect(row(page)).to_have_count(0)
    expect(page.get_by_role("heading", name="No Matching Containers")).to_be_visible()
    expect(page.get_by_test_id("docker-status")).to_contain_text("filter-that-matches-nothing")
    search.fill("LONGSEGMENT")
    expect(row(page)).to_be_visible()
    inspect(page, touch)
    # The window reads the scope live, so a poll may follow the inspection.
    assert ("GET", f"/api/workspace/containers/{CONTAINER_ID}", False, False) in api.requests
    assert_no_overflow(page)
    if wide:
        expect(row(page)).to_be_visible()
    else:
        expect(row(page)).not_to_be_visible()
        activate(page.get_by_test_id("back-to-containers"), touch)
        expect(row(page)).to_be_visible()
        expect(row(page)).to_be_focused()
    for section in ("Images", "Volumes", "Networks"):
        navigate(page, section, touch)
        unavailable = page.get_by_test_id("unavailable-copy")
        expect(unavailable).to_be_visible()
        expect(unavailable).to_contain_text(section)
        expect(unavailable).to_contain_text(UNAVAILABLE)
    navigate(page, "Recipes", touch)
    expect(button(page, "New recipe")).to_be_visible()
    assert_no_overflow(page)
    assert_private(page)


def open_recipes(page, url):
    open_app(page, url + "/")
    navigate(page, "Recipes")
    expect(button(page, "New recipe")).to_be_visible()


def add_recipe(page, name, dockerfile):
    activate(button(page, "New recipe"), False)
    expect_sheet_named(page, "recipe-editor", "New recipe")
    expect(button(page, "Save recipe")).to_be_disabled()
    page.get_by_label("Image name", exact=True).fill(name)
    page.get_by_label("Dockerfile", exact=True).fill(dockerfile)
    activate(button(page, "Save recipe"), False)


def recipes_crud(page, url, api):
    open_recipes(page, url)
    empty = page.get_by_test_id("recipe-status")
    expect(empty.get_by_role("heading", name="No Recipes")).to_be_visible()
    expect(empty.get_by_role("button")).to_have_count(0)
    expect(button(page, "New recipe")).to_have_count(1)
    add_recipe(page, "workspace/acceptance:latest", DRAFT)
    edit = button(page, "Edit workspace/acceptance:latest")
    activate(edit, False)
    expect_sheet_named(page, "recipe-editor", "Edit recipe")
    dockerfile = page.get_by_label("Dockerfile", exact=True)
    expect(dockerfile).to_have_value(DRAFT)
    dockerfile.fill(UPDATED)
    activate(button(page, "Save recipe"), False)
    expect(dockerfile).not_to_be_visible()
    open_recipes(page, url)
    activate(edit, False)
    expect(dockerfile).to_have_value(UPDATED)
    # By test ID: the question's own Remove recipe stays in the page while its dialog closes.
    remove = page.get_by_test_id("remove-recipe")
    activate(remove, False)
    confirmation = page.get_by_test_id("confirmation")
    expect(confirmation).to_contain_text(re.compile(r"keep.*images|images.*remain", re.I))
    expect(confirmation).to_be_visible()
    activate(button(confirmation, "Cancel"), False)
    assert len(api.recipes) == 1
    activate(remove, False)
    activate(button(confirmation, re.compile(r"^remove", re.I)), False)
    expect(edit).to_have_count(0)
    assert not api.recipes


def canonical_conflict(page, url, api):
    open_recipes(page, url)
    add_recipe(page, "alpine", DRAFT)
    expect(button(page, "Edit alpine")).to_be_visible()
    alias = "docker.io/library/alpine:latest"
    add_recipe(page, alias, UPDATED)
    expect(page.get_by_test_id("recipe-name-error")).to_have_text(DUPLICATE)
    name = page.get_by_label("Image name", exact=True)
    dockerfile = page.get_by_label("Dockerfile", exact=True)
    expect(name).to_have_attribute("aria-invalid", "true")
    expect(name).to_have_value(alias)
    expect(dockerfile).to_have_value(UPDATED)
    activate(button(page, "Cancel"), False)
    activate(button(page, "Keep editing"), False)
    expect(dockerfile).to_have_value(UPDATED)
    assert len(api.recipes) == 1
    name.fill("workspace/distinct:latest")
    activate(button(page, "Save recipe"), False)
    expect(button(page, "Edit workspace/distinct:latest")).to_be_visible()
    assert len(api.recipes) == 2

    activate(button(page, "Edit workspace/distinct:latest"), False)
    expect_sheet_named(page, "recipe-editor", "Edit recipe")
    expect(name).to_have_value("workspace/distinct:latest")
    name.fill(alias)
    activate(button(page, "Save recipe"), False)
    expect(page.get_by_test_id("recipe-name-error")).to_have_text(DUPLICATE)
    expect(name).to_have_value(alias)
    expect(dockerfile).to_have_value(UPDATED)
    assert {record["name"] for record in api.recipes.values()} == {"alpine", "workspace/distinct:latest"}


def recipe_write_refusal(page, url, api):
    open_recipes(page, url)
    api.refuse_next_recipe = True
    add_recipe(page, "workspace/retry:latest", DRAFT)
    expect(page.get_by_test_id("recipe-error")).to_have_text(RECIPE_REFUSAL)
    expect(field(page, "recipe-name")).to_have_value("workspace/retry:latest")
    expect(field(page, "recipe-dockerfile")).to_have_value(DRAFT)
    activate(button(page, "Cancel"), False)
    activate(button(page, "Discard draft"), False)
    expect(page.get_by_test_id("recipe-editor")).not_to_be_visible()
    assert not api.recipes
    # A refused Remove keeps the editor open with its reason, and focus goes back to Remove recipe.
    add_recipe(page, "workspace/kept:latest", DRAFT)
    edit = button(page, "Edit workspace/kept:latest")
    activate(edit, False)
    api.refuse_next_recipe = True
    remove = page.get_by_test_id("remove-recipe")
    activate(remove, False)
    activate(page.get_by_test_id("confirmation").get_by_test_id("confirm-action"), False)
    expect(page.get_by_test_id("recipe-error")).to_have_text(RECIPE_REFUSAL)
    expect(page.get_by_test_id("confirmation")).to_have_count(0)
    expect(remove).to_be_focused()
    assert len(api.recipes) == 1


def card_fixture(page, url, api):
    """Provider-blocked states (NEOC-615) built against the fixture provider serving the approved card's data."""
    open_app(page, url + "/")
    expect(page.get_by_test_id("docker-status")).to_have_text("7 containers · 4 running")
    for testid, count in (("nav-containers", "7"), ("nav-stack-observability", "2"), ("nav-stack-workspace", "4"),
                          ("nav-images", "8"), ("nav-volumes", "5"), ("nav-networks", "3"), ("nav-recipes", "2")):
        expect(page.get_by_test_id(testid)).to_contain_text(count)
    expect(page.get_by_test_id("sidebar")).to_contain_text("Compose Stacks")
    gateway = page.get_by_test_id("container-row").filter(has_text="app-gateway")
    expect(gateway).to_contain_text("Up 6 hours · 8443 → 443/tcp")
    activate(gateway, False)
    expect(page.get_by_test_id("inspector-views").get_by_role("tab", name="Logs")).to_have_attribute("aria-selected", "true")
    logs = page.get_by_test_id("logs")
    expect(logs).to_contain_text("09:48:43 WARN Retrying upstream connection")
    expect(page.get_by_test_id("logs-live")).to_be_visible()
    expect(page.get_by_test_id("detail-stack")).to_have_text("Workspace")
    expect(page.get_by_test_id("read-only-note")).to_have_count(0)
    warn = logs.get_by_text("WARN", exact=True)
    assert warn.evaluate("element => getComputedStyle(element).color") != logs.evaluate("element => getComputedStyle(element).color")
    stop = page.get_by_test_id("action-toggle")
    expect(stop).to_have_accessible_name("Stop")
    activate(stop, False)
    expect(page.get_by_test_id("detail-state")).to_contain_text("Stopped")
    expect(stop).to_have_accessible_name("Start")
    expect(page.get_by_test_id("action-restart")).to_be_disabled()
    expect(page.get_by_test_id("logs-live")).to_have_count(0)
    expect(page.get_by_test_id("docker-status")).to_have_text("7 containers · 3 running")
    activate(stop, False)
    expect(page.get_by_test_id("detail-state")).to_contain_text("Running")
    activate(page.get_by_test_id("action-restart"), False)
    expect(gateway).to_contain_text("Up Less than a second")
    metrics = page.get_by_test_id("container-row").filter(has_text="metrics")
    switch = page.locator("li", has=metrics).get_by_test_id("row-switch")
    expect(switch.locator("input")).not_to_be_checked()
    expect(switch.locator("input")).to_have_accessible_name("Run metrics")
    switch.click()
    expect(metrics).to_contain_text("Running")
    expect(switch.locator("input")).to_be_checked()
    activate(page.get_by_test_id("nav-stack-observability"), False)
    expect(page.get_by_test_id("container-row")).to_have_count(2)
    expect(page.get_by_test_id("section-label")).to_have_text("Observability")
    activate(page.get_by_test_id("nav-images"), False)
    expect(page.get_by_test_id("resource-list").locator("li")).to_have_count(8)
    expect(page.get_by_test_id("resource-list")).to_contain_text("caddy:2.9")
    activate(page.get_by_test_id("nav-recipes"), False)
    expect(page.get_by_test_id("recipe-row")).to_have_count(2)
    field = page.get_by_test_id("recipe-search").locator("input")
    field.fill("no-such-recipe-xyz")
    expect(page.get_by_test_id("recipe-no-results")).to_be_visible()
    expect(page.get_by_test_id("new-recipe")).to_be_visible()
    field.fill("")
    expect(page.get_by_test_id("recipe-row")).to_have_count(2)
    gateway_id = design_id("app-gateway")
    metrics_id = design_id("metrics")
    changes = [(method, path) for method, path, _, _ in api.requests if method != "GET"]
    assert changes == [("POST", f"/api/workspace/containers/{gateway_id}/stop"), ("POST", f"/api/workspace/containers/{gateway_id}/start"),
                       ("POST", f"/api/workspace/containers/{gateway_id}/restart"), ("POST", f"/api/workspace/containers/{metrics_id}/start")], changes


# No "Loading …" words drawn while data loads: only a visually hidden status (1 x 1) may say it.
NO_LOADING_WORDS = """() => [...document.querySelectorAll('body *')]
  .filter((el) => !el.children.length && /loading|reading/i.test(el.textContent))
  .every((el) => { const r = el.getBoundingClientRect(); return r.width <= 1 && r.height <= 1; })"""


# The words a placeholder region draws: text that is neither in the skeleton font nor transparent.
SHOWN_WORDS = """(selector) => [...document.querySelectorAll(selector)].flatMap((root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), shown = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const style = getComputedStyle(node.parentElement);
    if (node.textContent.trim() && style.fontFamily !== "skeleton" && style.color !== "rgba(0, 0, 0, 0)"
        && node.parentElement.checkVisibility({ visibilityProperty: true })) shown.push(node.textContent.trim());
  }
  return shown;
})"""


# Each row's status line: the font its words are set in and how many lines it takes.
ROW_LINE_METRICS = """(testid) => [...document.querySelectorAll(`[data-testid="${testid}"] .ct-wrap`)].map((line) => {
  const style = getComputedStyle(line.firstElementChild ?? line);
  return { text: line.textContent, lines: Math.round(line.getBoundingClientRect().height / parseFloat(style.lineHeight)),
           font: [style.fontFamily, style.fontSize, style.fontWeight, style.letterSpacing, style.wordSpacing].join(" | ") };
})"""


def hold(page, pattern):
    """Holds the requests matching pattern until release() lets them through (to the context's same-origin route)."""
    held, released = [], []
    page.route(pattern, lambda route: route.fallback() if released else held.append(route))

    def release():
        for _ in range(250):
            if held:
                break
            page.wait_for_timeout(20)
        else:
            raise AssertionError(f"No request matched {pattern} within 5 seconds")
        released.append(True)
        for route in held:
            route.fallback()
    return release


def skeletons(page, url, api):
    """The inventory, the inspector, the logs and a resource list draw skeletons while they load, never a spinner. The
    placeholders draw no words, and each lands in the box its loaded row or header takes."""
    release = hold(page, "**/api/workspace/containers")
    release_recipes = hold(page, "**/api/recipes")
    page.goto(url + "/")
    loading = page.get_by_test_id("inventory-loading")
    expect(loading).to_have_attribute("aria-busy", "true")
    status = page.get_by_test_id("loading-status")
    expect(status).to_have_text("Loading Containers")
    assert not loading.get_by_role("status").count(), "The status must stay outside the busy region"
    expect(loading.get_by_test_id("skeleton-row")).to_have_count(5)
    assert page.evaluate(NO_LOADING_WORDS), "A Loading line is drawn"
    search = page.get_by_test_id("inventory").locator(".ct-search").bounding_box()
    assert not page.evaluate(SHOWN_WORDS, "[data-testid=inventory-loading]"), "A placeholder row draws words"
    placeholders = [skeleton.bounding_box() for skeleton in loading.get_by_test_id("skeleton-row").all()]
    first, second = placeholders[:2]
    placeholder_lines = page.evaluate(ROW_LINE_METRICS, "skeleton-row")
    release()
    expect(loading).to_have_count(0)
    expect(status).to_have_text("")
    gateway = page.get_by_test_id("container-row").filter(has_text="app-gateway")
    expect(gateway).to_be_visible()
    landed = gateway.bounding_box()
    assert abs(first["y"] - landed["y"]) <= 1 and abs(first["x"] - landed["x"]) <= 1, (first, landed)
    next_row = page.get_by_test_id("container-row").nth(1).bounding_box()
    assert abs(second["y"] - next_row["y"]) <= 1, ("second row", second, next_row)
    # Every placeholder is its loaded row's height (on the phone with its state pill), and its status line is set in that
    # line's font, so it wraps the same way with any platform's font metrics.
    loaded = page.get_by_test_id("container-row")
    for index, skeleton in enumerate(placeholders):
        box = loaded.nth(index).bounding_box()
        assert abs(skeleton["y"] - box["y"]) <= 1 and abs(skeleton["height"] - box["height"]) <= 1, ("row", index, skeleton, box)
    landed_lines = page.evaluate(ROW_LINE_METRICS, "container-row")[:len(placeholder_lines)]
    assert [line["font"] for line in placeholder_lines] == [line["font"] for line in landed_lines], (placeholder_lines, landed_lines)
    assert [line["lines"] for line in placeholder_lines] == [line["lines"] for line in landed_lines], (placeholder_lines, landed_lines)
    assert abs(search["y"] - page.get_by_test_id("inventory").locator(".ct-search").bounding_box()["y"]) <= 1
    gateway_id = design_id("app-gateway")
    release = hold(page, f"**/api/workspace/containers/{gateway_id}")
    activate(gateway, False)
    inspector = page.get_by_test_id("inspector-body")
    expect(inspector).to_have_attribute("aria-busy", "true")
    inspecting = page.get_by_test_id("inspect-loading-status")
    expect(inspecting).to_have_text("Loading Container")
    assert page.evaluate(NO_LOADING_WORDS), "A Loading line is drawn"
    shown = page.evaluate(SHOWN_WORDS, "[data-testid=inspector-body] :is(.ct-placeholder, .skeleton-text)")
    assert not shown, ("The inspector's placeholder draws words", shown)
    # The placeholder lays out the view that will load: Recent output lands where its placeholder was.
    heading = page.get_by_test_id("logs-heading-placeholder").bounding_box()
    release_logs = hold(page, f"**/api/workspace/containers/{gateway_id}/logs*")
    release()
    expect(inspector).not_to_have_attribute("aria-busy", "true")
    expect(page.get_by_test_id("logs-loading")).to_have_attribute("aria-busy", "true")
    expect(inspecting).to_have_text("Reading the container’s output")
    landed = page.locator("#logs-title").bounding_box()
    assert abs(heading["y"] - landed["y"]) <= 1, (heading, landed)
    assert page.evaluate(NO_LOADING_WORDS), "A Reading line is drawn"
    release_logs()
    expect(page.get_by_test_id("logs")).to_contain_text("Retrying upstream connection")
    expect(inspecting).to_have_text("")
    release = hold(page, "**/api/workspace/images*")
    # On the phone the inspector replaces the list: back to it, then the places in the sidebar overlay.
    back = page.get_by_test_id("back-to-containers")
    if back.is_visible():
        activate(back, False)
    navigate(page, "Images")
    expect(page.get_by_test_id("loading-status")).to_have_text("Loading Images")
    expect(page.get_by_test_id("skeleton-row")).to_have_count(4)
    assert page.evaluate(NO_LOADING_WORDS), "A Loading line is drawn"
    placeholder = page.get_by_test_id("skeleton-row").first
    before = placeholder.bounding_box()
    release()
    resources = page.get_by_test_id("resource-list").locator("li")
    expect(resources).to_have_count(8)
    after = resources.first.bounding_box()
    assert abs(before["y"] - after["y"]) <= 1, (before, after)

    navigate(page, "Recipes")
    expect(placeholder).to_be_visible()
    before = placeholder.locator(".ct-tile").bounding_box()
    release_recipes()
    recipe = page.get_by_test_id("recipe-row").first
    expect(recipe).to_be_visible()
    after = recipe.locator(".ct-tile").bounding_box()
    assert before["width"] == after["width"] == 24, (before, after)
    assert all(abs(before[key] - after[key]) <= 1 for key in ("x", "y")), (before, after)
    assert_no_overflow(page)


def long_docker_host(page, url, api):
    """A remote Docker with a long host name stays inside the sidebar's foot, cut short, at the narrowest three-pane width."""
    api.endpoint = "tcp://" + "a" * 60 + ".example.test:2376"
    open_app(page, url + "/")
    expect(page.get_by_test_id("docker-in-use")).to_contain_text("a" * 20)
    sidebar = page.get_by_test_id("sidebar").bounding_box()
    for testid in ("docker", "docker-in-use"):
        box = page.get_by_test_id(testid).bounding_box()
        assert box["x"] + box["width"] <= sidebar["x"] + sidebar["width"] + 0.5, (testid, box, sidebar)
    assert_no_overflow(page)


def scoped_skeletons(page, url, api):
    """The qualified provider: its rows have no status line and its inspector a read-only note; both land in their boxes."""
    release = hold(page, "**/api/workspace/containers")
    page.goto(url + "/")
    placeholder = page.get_by_test_id("skeleton-row").first
    expect(placeholder).to_be_visible()
    box = placeholder.bounding_box()
    release()
    expect(row(page)).to_be_visible()
    landed = row(page).bounding_box()
    assert abs(box["y"] - landed["y"]) <= 1 and abs(box["height"] - landed["height"]) <= 1, (box, landed)
    release = hold(page, f"**/api/workspace/containers/{CONTAINER_ID}")
    activate(row(page), False)
    expect(page.get_by_test_id("inspect-loading-status")).to_have_text("Loading Container")
    views = page.get_by_test_id("inspector-views-placeholder").bounding_box()
    release()
    expect(page.get_by_test_id("read-only-note")).to_be_visible()
    loaded = page.get_by_test_id("inspector-views").bounding_box()
    assert abs(views["y"] - loaded["y"]) <= 1, (views, loaded)


def head_geometry(page, url, api):
    """The panes' heads as the card places them, in Framework7's bars: the window's name at the bar's leading edge, the
    place right under the bar with the search under it, and beside the sidebar the inspector's title level with the list's
    (the hidden statuses must not unseat them)."""
    open_app(page, url + "/")
    expect(page.get_by_test_id("docker-status")).to_have_text("7 containers · 4 running")
    inventory = page.get_by_test_id("inventory")
    bar = inventory.locator(".navbar").bounding_box()
    title = page.locator("#inventory-title").bounding_box()
    place = page.locator(".ct-place-bar").bounding_box()
    search = inventory.locator(".ct-search").bounding_box()
    phone = page.viewport_size["width"] < 700
    title_band = 52 if phone else 0
    if not phone:
        assert abs(title["y"] + title["height"] / 2 - (bar["y"] + bar["height"] / 2)) <= 1, (title, bar)
    assert abs(place["y"] - (bar["y"] + bar["height"] + title_band)) <= 1 and search["y"] >= place["y"] + place["height"] - 1, (bar, place, search)
    assert abs(title["x"] - bar["x"] - 16) <= 1, (title, bar)
    if phone:
        # The phone keeps the large heading below the toolbar and above the place row.
        assert bar["height"] == 54 and bar["y"] + bar["height"] <= title["y"]
        assert title["y"] + title["height"] <= place["y"]
        assert page.locator("#inventory-title").evaluate("el => parseFloat(getComputedStyle(el).fontSize)") >= 34
        add = page.get_by_test_id("new-container").bounding_box()
        assert add["height"] == 44 and abs(add["y"] - search["y"]) <= 1, (add, search)
        assert add["y"] >= page.viewport_size["height"] - 90 and add["x"] >= page.viewport_size["width"] - 70
        expect(page.get_by_test_id("docker-place")).to_be_visible()
    else:
        add = page.get_by_test_id("new-container").bounding_box()
        assert abs(add["y"] + add["height"] / 2 - (place["y"] + place["height"] / 2)) <= 1, (add, place)
        activate(page.get_by_test_id("container-row").first, False)
        expect(page.get_by_test_id("inspector-views")).to_be_visible()
        inspector = page.locator("#inspector-title").bounding_box()
        assert abs(inspector["y"] - title["y"]) <= 1, (inspector, title)


DESKTOP, TABLET, PHONE = {"width": 1280, "height": 800}, {"width": 834, "height": 1194}, {"width": 393, "height": 852}


def resize(page, size):
    page.set_viewport_size(size)
    # The breakpoint handler moves focus once Svelte has drawn the new layout, a frame after the media query changes.
    page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")


def expect_visible_focus(target):
    expect(target).to_be_focused()
    expect(target).to_be_visible()


def focus_on_resize(page, url, api):
    """Keyboard focus survives a resize across the 700 and 900 layouts, both ways."""
    open_app(page, url + "/")
    gateway = page.get_by_test_id("container-row").filter(has_text="app-gateway")
    activate(gateway, False)
    expect(page.get_by_test_id("logs")).to_be_visible()
    gateway.focus()
    for size in (TABLET, DESKTOP):
        resize(page, size)
        expect_visible_focus(gateway)
    resize(page, PHONE)
    expect_visible_focus(page.locator("#inspector-title"))
    for size in (TABLET, DESKTOP, PHONE):
        resize(page, size)
        expect_visible_focus(page.locator("#inspector-title"))
    back = page.get_by_test_id("back-to-containers")
    back.focus()
    resize(page, TABLET)
    expect_visible_focus(page.locator("#inspector-title"))
    resize(page, DESKTOP)
    nav = page.get_by_test_id("nav-images")
    nav.focus()
    resize(page, TABLET)
    expect_visible_focus(page.get_by_test_id("sidebar-toggle"))
    resize(page, DESKTOP)
    expect_visible_focus(page.get_by_test_id("sidebar-title"))
    search = page.get_by_test_id("container-search").locator("input")
    search.focus()
    for size in (TABLET, DESKTOP, TABLET, DESKTOP):
        resize(page, size)
        expect(search).to_be_focused()
    assert_no_overflow(page)


def field(page, testid):
    return page.get_by_test_id(testid).locator("input, textarea")


def create_container(page, url, api):
    """New Container (stories 007, 011) against the fixture provider: field checks, a Docker refusal, then the new row."""
    open_app(page, url + "/")
    expect(page.get_by_test_id("docker-status")).to_have_text("7 containers · 4 running")
    activate(page.get_by_test_id("new-container"), False)
    sheet = page.get_by_test_id("create-sheet")
    expect(sheet).to_be_visible()
    submit = page.get_by_test_id("create-submit")
    expect(submit).to_be_disabled()
    expect(page.get_by_test_id("create-error-image")).to_have_count(0)
    field(page, "create-image").fill("Nginx 1.27")
    expect(page.get_by_test_id("create-error-image")).to_contain_text("isn’t an image name Docker accepts")
    expect(submit).to_be_disabled()
    field(page, "create-image").fill("nginx:1.29")
    field(page, "create-name").fill("app-gateway")
    expect(page.get_by_test_id("create-error-name")).to_contain_text("“app-gateway” already exists")
    field(page, "create-name").fill("w")
    expect(page.get_by_test_id("create-error-name")).to_contain_text("at least 2 characters")
    field(page, "create-name").fill("web")
    field(page, "create-command").fill("sh -c 'echo hi")
    expect(page.get_by_test_id("create-error-command")).to_have_text("The command has an opening quote with no closing quote.")
    expect(submit).to_be_disabled()
    field(page, "create-command").fill("nginx -g 'daemon off;'")
    page.get_by_test_id("create-add-env").click()
    field(page, "create-env-0-name").fill("NGINX_HOST")
    field(page, "create-env-0-value").fill("example.test")
    expect(field(page, "create-env-0-value")).to_have_attribute("type", "password")
    page.get_by_test_id("create-show-values").click()
    expect(field(page, "create-env-0-value")).to_have_attribute("type", "text")
    page.get_by_test_id("create-add-ports").click()
    page.get_by_test_id("create-add-ports").click()
    field(page, "create-ports-0-host").fill("8443")
    field(page, "create-ports-0-container").fill("80")
    field(page, "create-ports-1-host").fill("8443")
    field(page, "create-ports-1-container").fill("81")
    expect(page.get_by_test_id("create-error-ports")).to_have_text("Port 2 of 2: host port 8443/tcp is already used by port 1.")
    page.get_by_role("button", name="Remove port 2").click()
    page.get_by_test_id("create-add-labels").click()
    expect(submit).to_be_enabled()
    submit.click()
    banner = page.get_by_test_id("create-banner")
    expect(banner).to_have_text("Couldn’t create “web”: Bind for 0.0.0.0:8443 failed: port is already allocated")
    expect(field(page, "create-name")).to_have_value("web")
    field(page, "create-ports-0-host").fill("8081")
    submit.click()
    expect(sheet).to_be_hidden()
    web = page.get_by_test_id("container-row").filter(has=page.locator(".item-title").get_by_text("web", exact=True))
    expect(web).to_contain_text("8081 → 80/tcp")
    expect(web).to_have_attribute("aria-current", "true")
    expect(page.get_by_test_id("inspector")).to_contain_text("nginx:1.29")
    expect(page.get_by_test_id("docker-status")).to_have_text("8 containers · 5 running")
    assert api.created[-1] == {
        "image": "nginx:1.29", "name": "web", "command": ["nginx", "-g", "daemon off;"], "env": ["NGINX_HOST=example.test"],
        "ports": [{"host_port": 8081, "container_port": 80, "protocol": "tcp"}], "publish_all": False, "mounts": [],
        "network": "bridge", "restart_policy": {"name": "no"}, "labels": {}, "start": True,
    }, api.created[-1]
    assert len(api.created) == 2


def expect_sheet_named(page, testid, name):
    """A sheet's bar shows its title, and the dialog takes its accessible name from that heading."""
    sheet = page.get_by_test_id(testid)
    expect(sheet.locator(".navbar .title h2")).to_have_text(name)
    expect(sheet).to_have_accessible_name(name)


def create_on_phone(page, url, api):
    """On a phone the card puts New Container in the title bar; an untouched form closes without asking."""
    open_app(page, url + "/")
    expect(page.get_by_test_id("docker-place")).to_contain_text("This Node")
    activate(page.get_by_test_id("new-container"), True)
    expect(page.get_by_test_id("create-sheet")).to_be_visible()
    expect_sheet_named(page, "create-sheet", "New Container")
    assert page.evaluate("document.getElementById('create').scrollWidth <= document.getElementById('create').clientWidth")
    activate(page.get_by_test_id("create-cancel"), True)
    expect(page.get_by_test_id("create-sheet")).to_be_hidden()
    expect(page.get_by_test_id("new-container")).to_be_focused()
    assert not api.created


def choose_docker(page, url, api):
    """Choose Another Docker (story 018) against the fixture provider, which keeps the chosen address."""
    open_app(page, url + "/")
    in_use = page.get_by_test_id("docker-in-use")
    expect(in_use).to_have_text("Docker on This Node")
    choose = page.get_by_test_id("choose-docker")
    expect(choose).to_have_text("Choose Another Docker…")
    activate(choose, False)
    expect_sheet_named(page, "connect-sheet", "Choose Docker")
    address = field(page, "docker-address")
    address.fill("http://build-host.example.test")
    expect(page.get_by_test_id("docker-address-error")).to_have_text("The address is not one Docker can be reached at.")
    expect(page.get_by_test_id("connect-submit")).to_be_disabled()
    address.fill("tcp://build-host.example.test:2376")
    expect(page.get_by_test_id("docker-address-error")).to_have_count(0)
    page.get_by_test_id("connect-submit").click()
    expect(page.get_by_test_id("connect-sheet")).to_be_hidden()
    expect(in_use).to_have_text("Docker on build-host.example.test")
    assert api.endpoint == "tcp://build-host.example.test:2376"
    activate(choose, False)
    expect(address).to_have_value("tcp://build-host.example.test:2376")
    address.fill("")
    address.press("Enter")
    expect(in_use).to_have_text("Docker on This Node")


REVIEW_SIZES = ((402, 874), (874, 402), (834, 1210), (1032, 1376), (1280, 900))
# The prototype's breakpoints either side of 700 and 900, and its 360 × 420 minimum.
BREAKPOINT_SIZES = ((699, 900), (700, 900), (899, 900), (900, 900), (360, 420))
ACTIVE = "() => document.activeElement?.closest('[data-testid]')?.dataset.testid ?? document.activeElement?.id ?? ''"
MODALS = ".popover, .popup, .dialog"


def design_id(name):
    """The id of the approved card's container called name."""
    return next(record["id"] for record in DESIGN_CONTAINERS if record["name"] == name)


def gateway_row(page):
    return page.get_by_test_id("container-row").filter(has_text="app-gateway")


def review_sizes(page, url, api):
    """The five review sizes and the prototype's breakpoints: the panes each width shows, every control inside the
    window (measured in one evaluation, so a layout change cannot land between finding a control and reading it), and the
    open container and search kept across a rotation."""
    open_app(page, url + "/")
    activate(gateway_row(page), False)
    expect(page.get_by_test_id("logs")).to_be_visible()
    controls = """() => [...document.querySelectorAll('#workspace a[href], #workspace button:not([tabindex="-1"]), #workspace input')]
        .filter(node => !node.closest('[inert]') && node.checkVisibility({ visibilityProperty: true }))
        .map(node => { const box = node.getBoundingClientRect(); return [box.left, box.right, node.outerHTML.slice(0, 120)]; })"""
    for width, height in REVIEW_SIZES + BREAKPOINT_SIZES:
        resize(page, {"width": width, "height": height})
        if width >= 900:
            expect(page.get_by_test_id("sidebar")).to_be_visible()
        else:
            expect(page.get_by_test_id("sidebar")).not_to_be_visible()
        if width >= 700:
            expect(gateway_row(page)).to_be_visible()
            expect(gateway_row(page)).to_have_attribute("aria-current", "true")
        expect(page.get_by_test_id("inspector")).to_contain_text("app-gateway")
        assert_no_overflow(page)
        for left, right, html in page.evaluate(controls):
            assert left >= -1 and right <= width + 1, (width, height, left, right, html)
    # The open container and the search survive turning the iPad into a phone, onto its side and back.
    resize(page, {"width": 1032, "height": 1376})
    field(page, "container-search").fill("gate")
    expect(page.get_by_test_id("container-row")).to_have_count(1)
    resize(page, {"width": 402, "height": 874})
    expect(page.get_by_test_id("inspector")).to_contain_text("app-gateway")
    expect(page.get_by_test_id("back-to-containers")).to_be_visible()
    resize(page, {"width": 874, "height": 402})
    expect(gateway_row(page)).to_have_attribute("aria-current", "true")
    resize(page, {"width": 1032, "height": 1376})
    expect(field(page, "container-search")).to_have_value("gate")
    expect(gateway_row(page)).to_have_attribute("aria-current", "true")
    expect(page.get_by_test_id("inspector-views").get_by_role("tab", name="Logs")).to_have_attribute("aria-selected", "true")


def short_window(page, url, api):
    """A software keyboard shortens the window (simulated by a shorter viewport): the field being typed in and the
    sheet's Cancel and Create stay in view, and Return creates the container (Enter on a switch does not)."""
    open_app(page, url + "/")
    activate(page.get_by_test_id("new-container"), True)
    sheet = page.get_by_test_id("create-sheet")
    expect(field(page, "create-image")).to_be_focused()
    field(page, "create-image").fill("nginx:1.29")
    # Enter on a sheet's switch is not Return in a field: the form is ready, but nothing is created.
    start_now = page.get_by_test_id("create-start-now").locator("input")
    start_now.focus()
    start_now.press("Enter")
    expect(start_now).to_be_checked()
    expect(sheet).to_be_visible()
    assert not api.created, api.created
    host = field(page, "create-hostname")
    host.focus()
    resize(page, {"width": 402, "height": 360})
    expect(host).to_be_in_viewport(ratio=1)
    for testid in ("create-cancel", "create-submit"):
        expect(page.get_by_test_id(testid)).to_be_in_viewport(ratio=1)
    host.fill("web.example.test")
    host.press("Enter")
    expect(sheet).to_have_count(0)
    expect(page.locator("#inspector-title")).to_be_focused()
    assert len(api.created) == 1 and api.created[0]["hostname"] == "web.example.test", api.created


def escape_in(control, wait):
    """Focus and press the control and, after `wait` (JavaScript), Escape: all in the page, so no Playwright round trip
    lands between them."""
    escape = "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))"
    control.evaluate(f"async control => {{ control.focus(); control.click(); {wait} {escape}; }}")


OPENING_MOMENTS = {
    "same task": "",
    "before a frame": "for (let turn = 0; turn < 20; turn++) await Promise.resolve();",
    "first frame": "await new Promise(requestAnimationFrame);",
    "sliding in": "await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);",
}


@contextmanager
def at(moment):
    """Names the opening point a failing check inside it was at."""
    try:
        yield
    except AssertionError as error:
        raise AssertionError(f"{moment}: {error}") from error


def rapid_dismissal(page, url, api):
    """With Framework7's transitions on, a menu, sheet or question dismissed, replaced or reopened while it opens or
    closes leaves no popover, popup, dialog or backdrop behind, no late callback error, and focus on its control. A sheet
    cancelled at each point of its opening closes; one whose slide away never reports an end still closes."""
    open_app(page, url + "/")
    activate(gateway_row(page), False)
    expect(page.get_by_test_id("logs")).to_be_visible()
    more = page.get_by_test_id("detail-more")
    popovers, popups, backdrops = page.locator(".popover"), page.locator(".popup"), page.locator(".backdrop-in")
    # The More menu, dismissed as fast as it opens, then left open across a breakpoint.
    for _ in range(3):
        more.click()
        page.keyboard.press("Escape")
    expect(popovers).to_have_count(0)
    expect(more).to_be_focused()
    for moment, wait in OPENING_MOMENTS.items():
        with at(f"More, {moment}"):
            escape_in(more, wait)
            expect(popovers).to_have_count(0)
            expect(more).to_be_focused()
    more.click()
    expect(page.get_by_role("menu")).to_be_visible()
    expect(page.get_by_test_id("menu-toggle")).to_be_focused()
    resize(page, TABLET)
    expect(popovers).to_have_count(0)
    resize(page, {"width": 1032, "height": 1376})
    # New Container and Choose Docker, cancelled at every point of their opening.
    for testid in ("new-container", "choose-docker"):
        opener = page.get_by_test_id(testid)
        for _ in range(2):
            for moment, wait in OPENING_MOMENTS.items():
                with at(f"{testid}, {moment}"):
                    escape_in(opener, wait)
                    expect(popups).to_have_count(0)
                    expect(backdrops).to_have_count(0)
                    expect(page.get_by_test_id("workspace")).not_to_have_attribute("inert", "")
                    expect(opener).to_be_focused()
    # Afterwards the sheet opens, and Escape closes it, also when its slide away never reports an end.
    add = page.get_by_test_id("new-container")
    for transition in ("", "none"):
        add.click()
        expect(page.locator(".popup.modal-in")).to_have_count(1)
        expect(field(page, "create-image")).to_be_focused()
        popups.evaluate("(popup, transition) => { popup.style.transition = transition; }", transition)
        page.keyboard.press("Escape")
        expect(popups).to_have_count(0)
        expect(page.get_by_test_id("workspace")).not_to_have_attribute("inert", "")
        expect(add).to_be_focused()
    # The Restart Policy menu, dismissed as it opens inside the sheet, then chosen from the keyboard.
    add.click()
    expect(page.locator(".popup.modal-in")).to_have_count(1)
    restart = page.get_by_test_id("create-restart")
    for moment, wait in OPENING_MOMENTS.items():
        with at(f"Restart Policy, {moment}"):
            escape_in(restart, wait)
            expect(popovers).to_have_count(0)
            expect(popups).to_have_count(1)
            expect(restart).to_be_focused()
    restart.click()
    expect(page.get_by_role("menuitemradio", name="No")).to_be_focused()
    expect(page.get_by_role("menuitemradio", name="No")).to_have_attribute("aria-checked", "true")
    page.keyboard.press("End")
    page.keyboard.press("Enter")
    expect(popovers).to_have_count(0)
    expect(restart).to_be_focused()
    expect(restart).to_contain_text("On Failure")
    # Escape answers the Discard question with its safe choice, the next asks again, the third answers that: one
    # question at a time, none left behind, and the values stay.
    field(page, "create-image").fill("nginx:1.29")
    page.get_by_test_id("create-cancel").click()
    expect(page.get_by_test_id("confirmation")).to_be_visible()
    expect(page.get_by_test_id("cancel-confirmation")).to_be_focused()
    for _ in range(3):
        page.keyboard.press("Escape")
    expect(page.get_by_test_id("confirmation")).to_have_count(0)
    expect(page.locator(".dialog")).to_have_count(0)
    expect(field(page, "create-image")).to_have_value("nginx:1.29")
    expect(page.get_by_test_id("create-cancel")).to_be_focused()
    page.get_by_test_id("create-cancel").click()
    page.get_by_test_id("confirm-action").click()
    expect(page.locator(".popup.modal-out")).to_have_count(1)
    expect(page.get_by_test_id("workspace")).to_have_attribute("inert", "")
    expect(popups).to_have_count(0)
    expect(add).to_be_focused()
    add.click()
    expect(page.locator(".popup.modal-in")).to_have_count(1)
    expect(field(page, "create-image")).to_have_value("")
    page.keyboard.press("Escape")
    expect(page.locator(MODALS)).to_have_count(0)
    expect(add).to_be_focused()
    # A recipe's Remove question, dismissed at once: nothing is removed and focus returns to Remove recipe.
    activate(page.get_by_test_id("nav-recipes"), False)
    page.get_by_test_id("edit-recipe").first.click()
    remove = page.get_by_test_id("remove-recipe")
    expect(remove).to_be_visible()
    remove.click()
    page.keyboard.press("Escape")
    expect(page.locator(".dialog")).to_have_count(0)
    expect(remove).to_be_focused()
    page.keyboard.press("Escape")
    expect(page.locator(MODALS)).to_have_count(0)
    expect(backdrops).to_have_count(0)
    expect(page.get_by_test_id("edit-recipe").first).to_be_focused()
    page.wait_for_timeout(600)
    expect(page.locator(MODALS)).to_have_count(0)
    assert not [request for request in api.requests if request[0] != "GET"], api.requests
    assert len(api.recipes) == 2


def tab_through(page, limit, until=lambda reached: False):
    """Press Tab from the top of the page up to `limit` times, or until `until(reached)` holds: what each press reached."""
    page.evaluate("document.activeElement?.blur()")
    reached = []
    for _ in range(limit):
        page.keyboard.press("Tab")
        reached.append(page.evaluate(ACTIVE))
        if until(reached):
            break
    return reached


# Safari's default keyboard setting reaches only links, buttons and checkboxes that set a tabindex.
UNTABBABLE = """() => [...document.querySelectorAll('a[href], button, input[type=checkbox]')]
    .filter(el => !el.disabled && !el.hasAttribute('tabindex') && el.checkVisibility())
    .map(el => el.closest('[data-testid]')?.dataset.testid ?? el.outerHTML.slice(0, 80))"""
# A control a keyboard can reach inside a region drawn as unavailable (hidden from assistive technology) or behind a
# modal.
HIDDEN_REACHABLE = """() => [...document.querySelectorAll('a[href], button, input, textarea')]
    .filter(el => !el.disabled && el.tabIndex >= 0 && el.closest('[aria-hidden="true"]') && !el.closest('[inert]'))
    .map(el => el.outerHTML.slice(0, 80))"""


def keyboard_and_disabled(page, url, api):
    """Every enabled link, button and checkbox sets a tabindex, the run switches' checkboxes included, and none sits
    in a region drawn as unavailable. While a container changes state, the switches, More, Stop and Restart leave the Tab
    order and Enter on one that keeps focus does nothing; once Docker answers they return. Create stays out of the Tab
    order until the form is ready. A switch Tab reaches draws a focus ring and Space runs its container."""
    release = hold(page, "**/api/workspace/containers")
    page.goto(url + "/")
    expect(page.get_by_test_id("inventory-loading")).to_be_visible()
    assert page.evaluate(HIDDEN_REACHABLE) == [], page.evaluate(HIDDEN_REACHABLE)
    reached = tab_through(page, 30)
    assert "skeleton-row" not in reached, reached
    release()
    activate(gateway_row(page), False)
    expect(page.get_by_test_id("logs")).to_be_visible()
    assert page.evaluate(UNTABBABLE) == [], page.evaluate(UNTABBABLE)
    assert page.evaluate(HIDDEN_REACHABLE) == [], page.evaluate(HIDDEN_REACHABLE)
    gateway_id = design_id("app-gateway")
    release = hold(page, f"**/api/workspace/containers/{gateway_id}/stop")
    activate(page.get_by_test_id("action-toggle"), False)
    busy = ("row-switch", "detail-more", "action-toggle", "action-restart")
    expect(page.get_by_test_id("row-switch").first.locator("input")).to_be_disabled()
    for testid in ("action-toggle", "action-restart"):
        expect(page.get_by_test_id(testid)).to_be_disabled()
    expect(page.get_by_test_id("detail-more")).to_have_attribute("aria-disabled", "true")
    expect(page.get_by_test_id("detail-more")).to_have_attribute("tabindex", "-1")
    reached = tab_through(page, 60)
    assert not [testid for testid in busy if testid in reached], reached
    page.get_by_test_id("detail-more").focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(300)
    expect(page.locator(".popover")).to_have_count(0)
    release()
    expect(page.get_by_test_id("detail-state")).to_contain_text("Stopped")
    expect(page.get_by_test_id("action-restart")).to_be_disabled()
    expect(page.get_by_test_id("detail-more")).to_have_attribute("tabindex", "0")
    assert page.evaluate(UNTABBABLE) == [], page.evaluate(UNTABBABLE)
    # Tab reaches the metrics switch and draws its ring; Space runs it.
    metrics = page.locator("li", has=page.get_by_test_id("container-row").filter(has_text="metrics")).get_by_test_id("row-switch")
    reached = tab_through(page, 80, until=lambda reached: page.evaluate(
        "() => document.activeElement?.getAttribute('aria-label')") == "Run metrics")
    expect(metrics.locator("input")).to_be_focused()
    assert metrics.evaluate("el => getComputedStyle(el).outlineStyle") != "none"
    page.keyboard.press("Space")
    expect(metrics.locator("input")).to_be_checked()
    # Create joins the Tab order once the form is ready.
    activate(page.get_by_test_id("new-container"), False)
    submit = page.get_by_test_id("create-submit")
    expect(submit).to_have_attribute("aria-disabled", "true")
    expect(submit).to_have_attribute("tabindex", "-1")
    assert page.evaluate(UNTABBABLE) == [], page.evaluate(UNTABBABLE)
    field(page, "create-image").fill("nginx:1.29")
    expect(submit).to_have_attribute("tabindex", "0")
    assert page.evaluate(UNTABBABLE) == [], page.evaluate(UNTABBABLE)
    changes = [(method, path) for method, path, _, _ in api.requests if method != "GET"]
    metrics_id = design_id("metrics")
    assert changes == [("POST", f"/api/workspace/containers/{gateway_id}/stop"),
                       ("POST", f"/api/workspace/containers/{metrics_id}/start")], changes


ROOT = Path(__file__).resolve().parents[2]


def installed_package(app, *chain):
    """The package.json of the installed copy at the end of the chain, resolved as Node does: the first name from the
    app, each next one from the real location of the one before. Nested copies (dom7's own ssr-window) fall out of that."""
    where = app.resolve()
    for name in chain:
        for directory in (where, *where.parents):
            base = directory if directory.name == "node_modules" else directory / "node_modules"
            if (base / name / "package.json").is_file():
                where = (base / name).resolve()
                break
        else:
            raise AssertionError(f"{name} is not installed for {app}")
    return json.loads((where / "package.json").read_text(encoding="utf-8"))


BUNDLED = {
    "framework7": ("framework7",), "framework7-svelte": ("framework7-svelte",), "framework7-icons": ("framework7-icons",),
    "svelte": ("svelte",), "dom7": ("framework7", "dom7"), "ssr-window": ("framework7", "ssr-window"),
    "dom7/node_modules/ssr-window": ("framework7", "dom7", "ssr-window"),
    "path-to-regexp": ("framework7", "path-to-regexp"), "clsx": ("svelte", "clsx"),
}


def assert_notices(public_dir):
    """notices.txt names each package copy the bundle carries, dom7's nested ssr-window included, at its locked
    version, and nothing of the Fleet UI Kit or its Phosphor glyphs."""
    notices = (public_dir / "notices.txt").read_text(encoding="utf-8")
    for path, chain in BUNDLED.items():
        entry = installed_package(ROOT, *chain)
        heading = f'{path.rsplit("node_modules/", 1)[-1]} {entry["version"]} ({entry["license"]})'
        assert re.search(rf"(?m)^{re.escape(heading)}$", notices), heading
    assert "uikit" not in notices.lower() and "phosphor" not in notices.lower()


def run_case(browser, public, width, height, theme, touch, check: Callable):
    api = ContainersAPI(capable=check in (card_fixture, create_container, create_on_phone, choose_docker, skeletons, focus_on_resize,
                                          long_docker_host, head_geometry, review_sizes, short_window, rapid_dismissal,
                                          keyboard_and_disabled))
    context = browser.new_context(viewport={"width": width, "height": height}, color_scheme=theme, has_touch=touch)
    context.set_default_timeout(4000)
    page = context.new_page()
    errors, bad_assets, foreign = [], [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: bad_assets.append(response.url)
            if response.status >= 400 and "/api/" not in response.url else None)
    try:
        with serve(public, api) as url:
            origin = url.removesuffix(MOUNT)

            def same_origin(route):
                if route.request.url.startswith(origin + "/"):
                    route.continue_()
                else:
                    foreign.append("cross-origin request")
                    route.abort()

            def no_websocket(socket):
                foreign.append("websocket")
                socket.close()

            context.route("**/*", same_origin)
            context.route_web_socket("**/*", no_websocket)
            check(page, url, api)
        assert not (api.unexpected or errors or bad_assets or foreign), (api.unexpected, errors, bad_assets, foreign)
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--executable", type=Path)
    parser.add_argument("--only", help="run only the cases whose label contains this text")
    args = parser.parse_args()
    for relative in ("index.html", "notices.txt"):
        if not (args.public_dir / relative).is_file():
            parser.error(f"the extracted public directory is missing {relative}")
    for pattern in ("assets/*.js", "assets/*.css"):
        if len(list(args.public_dir.glob(pattern))) != 1:
            parser.error(f"the extracted public directory needs one {pattern}")
    fingerprints = (CODE, WRONG_CODE, NAME, CONTAINER_ID)
    for asset in args.public_dir.rglob("*"):
        if asset.is_file():
            data = asset.read_bytes()
            assert not any(marker.encode() in data for marker in fingerprints), f"Fixture data found in {asset.name}"
    cases = [
        ("slashless-direct-inventory", 1032, 800, "light", False, inventory_access),
        ("card-fixture-provider", 1032, 1376, "light", False, card_fixture),
        ("card-fixture-create-container", 1032, 1376, "light", False, create_container),
        ("card-fixture-create-on-phone", 393, 852, "dark", True, create_on_phone),
        ("card-fixture-choose-docker", 1032, 1376, "dark", False, choose_docker),
        ("card-fixture-skeletons-desktop", 1280, 800, "light", False, skeletons),
        ("card-fixture-skeletons-tablet-dark", 1032, 1376, "dark", False, skeletons),
        ("card-fixture-skeletons-narrowest-three-pane", 900, 1000, "light", False, skeletons),
        ("card-fixture-skeletons-phone-dark", 402, 874, "dark", False, skeletons),
        ("card-fixture-focus-on-resize", 1280, 800, "light", False, focus_on_resize),
        ("card-fixture-long-docker-host", 900, 616, "light", False, long_docker_host),
        ("card-fixture-head-geometry-phone", 402, 874, "light", True, head_geometry),
        ("card-fixture-head-geometry-ipad", 1032, 1376, "light", False, head_geometry),
        ("scoped-skeletons", 834, 600, "light", False, scoped_skeletons),
        ("loading-refusal-recovery", 1032, 800, "dark", False, docker_refusal),
        ("recipe-crud", 1032, 800, "light", False, recipes_crud),
        ("recipe-write-refusal-and-discard", 1032, 800, "light", False, recipe_write_refusal),
        ("canonical-recipe-conflict-and-draft", 820, 1000, "dark", False, canonical_conflict),
        ("wide-keyboard-light", 1032, 1376, "light", False,
         lambda page, url, api: browse(page, url, api, touch=False, wide=True)),
        ("medium-touch-light", 820, 1180, "light", True,
         lambda page, url, api: browse(page, url, api, touch=True, wide=True)),
        ("minimum-touch-dark", 360, 420, "dark", True,
         lambda page, url, api: browse(page, url, api, touch=True, wide=False)),
        ("card-fixture-review-sizes-light", 1032, 1376, "light", False, review_sizes),
        ("card-fixture-review-sizes-dark", 1032, 1376, "dark", True, review_sizes),
        ("card-fixture-software-keyboard", 402, 874, "light", True, short_window),
        ("card-fixture-rapid-dismissal", 1032, 1376, "light", False, rapid_dismissal),
        ("card-fixture-keyboard-and-disabled", 1032, 1376, "dark", False, keyboard_and_disabled),
    ]
    assert_notices(args.public_dir)
    failures = []
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch(executable_path=args.executable)
        try:
            for label, *case in cases:
                if args.only and args.only not in label:
                    continue
                try:
                    run_case(browser, args.public_dir, *case)
                    print(f"PASS {label}", flush=True)
                except Exception as failure:
                    failures.append(f"{label}: {failure}")
                    traceback.print_exc()
        finally:
            browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
