"""Exercise packaged Pages assets in a touch-enabled Chromium or WebKit context."""

import argparse
import json
from pathlib import Path
import re
import time
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from fixture import Pages, serve, site

ROOT = Path(__file__).resolve().parents[2]
# The review sizes: iPhone portrait and landscape, the two iPads and a desktop window.
REVIEW_SIZES = ((402, 874), (874, 402), (834, 1210), (1032, 1376), (1280, 900))
# The test id of the control that has focus, or of its nearest ancestor with one, or else its tag.
ACTIVE = """() => document.activeElement?.closest('[data-testid]')?.dataset.testid
    ?? document.activeElement?.tagName ?? null"""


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


class PagesBrowser(unittest.TestCase):
    def setUp(self):
        # A test named test_capable_* runs against the fixture provider that can also switch, edit and serve hostnames.
        # A test with _motion_ in its name runs with Framework7's transitions on; the others ask for reduced motion.
        self.fixture = Pages(capable=self._testMethodName.startswith("test_capable_"))
        motion = "no-preference" if "_motion_" in self._testMethodName else "reduce"
        self.url = self.enterContext(serve(options.public_dir, self.fixture))
        self.context = browser.new_context(has_touch=True, reduced_motion=motion, locale="en-US")
        self.addCleanup(self.context.close)
        self.page = self.context.new_page()
        self.page.set_default_timeout(5000)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("response", self.check_asset)
        origin = re.escape(f"http://{urlsplit(self.url).netloc}/")
        self.context.route(re.compile(rf"^(?!{origin})https?://"), self.reject_external)

    def tearDown(self):
        self.assertEqual([], self.errors)
        self.assertEqual([], self.fixture.unexpected)

    def check_asset(self, response):
        if response.status >= 400 and "/api/" not in response.url:
            self.errors.append(f"{response.status} {response.url}")

    def reject_external(self, route):
        self.errors.append(f"External request: {route.request.url}")
        route.abort()

    def open(self, width=1032, height=1376, theme="light", slashless=False):
        self.page.set_viewport_size(dict(width=width, height=height))
        self.page.emulate_media(color_scheme=theme)
        destination = self.url if slashless else self.url + "/"
        self.page.goto(destination)
        if width < 700:
            expect(self.target("pages-sidebar")).to_be_visible()
            expect(self.target("sidebar-toggle")).to_have_count(0)
            expect(self.target("sidebar-close")).to_have_count(0)
            self.target("nav-sites").tap()
        expect(self.page).to_have_url(re.compile(rf"^{re.escape(self.url)}/?$"))
        if self.fixture.provider == "reachable" and not self.fixture.health_error:
            expect(self.target("list-pane")).to_have_attribute("aria-busy", "false")

    def input(self, test_id, scope=None):
        host = self.target(test_id, scope)
        expect(host).to_be_visible()
        if host.evaluate("element => element.matches('input, textarea')"):
            return host
        return host.locator("input, textarea")

    def target(self, test_id, scope=None):
        return (self.page if scope is None else scope).get_by_test_id(test_id).filter(visible=True)

    def tab_through(self, limit, until=lambda reached: False):
        """Press Tab from the top of the page up to `limit` times, or until `until(reached)` holds: what each press
        reached."""
        self.page.evaluate("document.activeElement?.blur()")
        reached = []
        for _ in range(limit):
            self.page.keyboard.press("Tab")
            reached.append(self.page.evaluate(ACTIVE))
            if until(reached):
                break
        return reached

    def row(self, name):
        return self.target("site-row").filter(has_text=name)

    def remove_site(self):
        """Remove Site in the site's actions menu (a menu item has no test id)."""
        return self.page.get_by_role("menu").get_by_text("Remove Site", exact=True)

    def choose_remove(self):
        self.target("site-actions").tap()
        self.remove_site().tap()
        expect(self.target("confirmation")).to_be_visible()
        expect(self.page.get_by_role("menu")).to_have_count(0)

    def open_site(self, name):
        self.target("open-site", self.row(name)).tap()
        expect(self.target("site-detail")).to_contain_text(name)

    def capture(self, name):
        if options.screenshots:
            self.page.evaluate("document.fonts.ready")
            self.page.screenshot(
                path=options.screenshots / f"{options.browser}-{name}.png",
                animations="disabled",
            )

    def assert_toolbar_center(self, test_id):
        control = self.page.get_by_test_id(test_id)
        target = control.bounding_box()
        icon = control.locator(".icon").first.bounding_box()
        self.assertAlmostEqual(target["width"], 44, delta=0.5)
        self.assertAlmostEqual(target["height"], 44, delta=0.5)
        for axis, side in (("x", "width"), ("y", "height")):
            self.assertAlmostEqual(
                target[axis] + target[side] / 2,
                icon[axis] + icon[side] / 2,
                delta=2,
            )

    def no_overflow(self):
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"),
                             self.page.viewport_size["width"])
        viewport = self.page.locator('meta[name="viewport"]').get_attribute("content") or ""
        self.assertNotRegex(viewport, r"user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b")

    def assert_hit_area(self, control):
        """A control drawn under 44 pt answers presses across 44 pt, centred on it."""
        box = control.bounding_box()
        self.assertIsNotNone(box)
        x, middle = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        for y in (middle - 21, middle + 21):
            self.assertTrue(control.evaluate(
                "(element, [x, y]) => element.contains(document.elementFromPoint(x, y)) || document.elementFromPoint(x, y) === element",
                [x, y]), f"no hit at {y} for {box}")

    def assert_target_size(self, control):
        box = control.bounding_box()
        self.assertIsNotNone(box)
        self.assertGreaterEqual(box["width"], 44)
        self.assertGreaterEqual(box["height"], 44)

    def test_approved_layouts_in_both_appearances(self):
        for width, height in ((1032, 1376), (834, 1210), (402, 874), (360, 420)):
            backgrounds = {}
            for theme in ("light", "dark"):
                with self.subTest(width=width, theme=theme):
                    self.open(width, height, theme, slashless=theme == "dark")
                    site_list = self.target("site-list")
                    expect(site_list).to_be_visible()
                    expect(self.row("Design System")).to_be_visible()
                    expect(self.row("Handbook")).to_be_visible()
                    if width < 900:
                        self.assert_target_size(self.target("sidebar-toggle"))
                    else:
                        sidebar = self.target("pages-sidebar")
                        expect(sidebar).to_be_visible()
                        self.assertLess(sidebar.bounding_box()["x"], site_list.bounding_box()["x"])
                    self.open_site("Handbook")
                    detail = self.target("site-detail")
                    expect(detail).to_contain_text("/Sites/handbook")
                    if width >= 700:
                        expect(site_list).to_be_visible()
                        self.assertLess(site_list.bounding_box()["x"], detail.bounding_box()["x"])
                    else:
                        expect(site_list).to_have_count(0)
                        self.target("back-to-sites").tap()
                        expect(self.row("Handbook")).to_be_visible()
                    self.no_overflow()
                    backgrounds[theme] = site_list.evaluate(
                        """element => {
                            for (; element; element = element.parentElement) {
                                const color = getComputedStyle(element).backgroundColor;
                                if (color !== "rgba(0, 0, 0, 0)") return color;
                            }
                            return getComputedStyle(document.body).backgroundColor;
                        }"""
                    )
            if len(backgrounds) == 2:
                self.assertNotEqual(backgrounds["light"], backgrounds["dark"])

    def test_reference_workspace_and_toolbar_placement(self):
        release_notes = site(3, "Release Notes", "/Sites/release-notes", 8083)
        release_notes.update(enabled=False, served=False)
        self.fixture.sites[release_notes["id"]] = release_notes
        for name, width, height in (
            ("desktop", 1280, 900), ("ipad", 1032, 1352), ("tablet", 834, 1210),
            ("landscape", 874, 402), ("iphone", 402, 815),
        ):
            for theme in ("light", "dark"):
                with self.subTest(name=name, theme=theme):
                    self.open(width, height, theme, slashless=True)
                    expect(self.target("site-count")).to_have_text("3 sites")
                    if width < 900:
                        self.assert_toolbar_center("sidebar-toggle")
                        if width < 700:
                            add = self.target("compact-add-site").bounding_box()
                            self.assertGreaterEqual(add["y"], height - 90)
                            self.assertGreaterEqual(add["x"], width - 70)
                            self.assertAlmostEqual(add["y"], self.target("site-search").bounding_box()["y"], delta=1)
                        else:
                            self.assert_toolbar_center("compact-add-site")
                        expect(self.page.locator("#list .title-large #sites-title")).to_have_text("Sites")
                        expect(self.page.locator("#list .navbar-inner > .title")).to_have_text("Sites")
                    if width >= 700:
                        self.open_site("Handbook")
                    if name == "ipad":
                        sidebar = self.page.get_by_test_id("pages-sidebar").bounding_box()
                        detail = self.target("site-detail").bounding_box()
                        self.assertAlmostEqual(sidebar["width"], 210, delta=2)
                        self.assertAlmostEqual(detail["x"], 531, delta=2)
                    self.no_overflow()
                    self.capture(f"reference-{name}-{theme}")
                    if name == "iphone":
                        self.open_site("Handbook")
                        self.capture(f"reference-iphone-detail-{theme}")

    def test_phone_root_reopens_current_section_without_a_back_button(self):
        self.open(402, 874)
        for width, height in ((402, 874), (874, 402)):
            self.page.set_viewport_size(dict(width=width, height=height))
            self.target("sidebar-toggle").tap()
            expect(self.target("pages-sidebar")).to_be_visible()
            expect(self.page.get_by_test_id("sidebar-close")).to_have_count(0)
            self.target("nav-sites").tap()
            expect(self.target("pages-sidebar")).to_be_hidden()
            expect(self.target("sidebar-toggle")).to_be_visible()

    def test_focus_survives_resizing_between_desktop_tablet_and_phone(self):
        """A focused control that a resize hides hands focus to a visible one, both directions across 900 and 700, for a
        resized window and for the Launcher's resized app frame."""
        def focused_and_visible(locator):
            expect(locator).to_be_visible()
            expect(locator).to_be_focused()

        self.open(834, 1112)
        toggle, heading = self.target("sidebar-toggle"), self.page.get_by_test_id("pages-sidebar-title")
        resize = lambda width: self.page.set_viewport_size(dict(width=width, height=1112))
        # The closed overlay's trigger: the docked sidebar's heading on a desktop, the trigger again on a tablet or phone.
        for width in (1032, 1440):
            toggle.focus()
            resize(width)
            focused_and_visible(heading)
            resize(834)
            focused_and_visible(toggle)
        resize(402)
        focused_and_visible(toggle)
        resize(1032)
        focused_and_visible(heading)
        resize(402)
        focused_and_visible(toggle)
        # The open overlay's Back control, then Escape at a fixed width.
        resize(834)
        toggle.tap()
        close = self.target("sidebar-close")
        close.focus()
        resize(1032)
        focused_and_visible(heading)
        resize(834)
        focused_and_visible(toggle)
        toggle.tap()
        expect(self.target("pages-sidebar")).to_be_visible()
        self.page.keyboard.press("Escape")
        focused_and_visible(toggle)
        # The phone's detail Back: the site's heading beside the list, and the heading again on the phone.
        resize(402)
        self.open_site("Handbook")
        back = self.target("back-to-sites")
        back.focus()
        resize(1032)
        focused_and_visible(self.target("detail-title"))
        resize(402)
        focused_and_visible(self.target("detail-title"))
        back.tap()
        focused_and_visible(self.target("open-site", self.row("Handbook")))

        self.page.set_viewport_size(dict(width=1500, height=1112))
        self.page.set_content(f'<iframe src="{self.url}/" style="width: 834px; height: 1000px; border: 0"></iframe>')
        frame = self.page.frame_locator("iframe")
        frame_resize = lambda width: self.page.locator("iframe").evaluate(
            "(frame, width) => { frame.style.width = width + 'px'; }", width)
        toggle, heading = frame.get_by_test_id("sidebar-toggle"), frame.get_by_test_id("pages-sidebar-title")
        expect(frame.get_by_test_id("site-count")).to_have_text("2 sites")
        for _ in range(2):
            toggle.focus()
            frame_resize(1032)
            focused_and_visible(heading)
            frame_resize(402)
            focused_and_visible(toggle)
            frame_resize(834)
            focused_and_visible(toggle)

    def test_capable_first_read_draws_skeletons_in_the_rows_boxes(self):
        """While the first read is on its way Framework7's skeletons stand in for the status, the count, the rows and the
        open site, in the boxes the loaded rows then take."""
        held, holding = [], [True]

        def hold(route):
            if holding[0]:
                held.append(route)
            else:
                route.fallback()

        self.page.route("**/api/workspace/sites", hold)
        for width, height in ((402, 874), (1032, 1376)):
            with self.subTest(width=width):
                holding[0] = True
                self.page.set_viewport_size(dict(width=width, height=height))
                self.page.goto(self.url + "/")
                if width < 700:
                    self.target("nav-sites").tap()
                loading = self.target("sites-loading")
                expect(loading).to_have_attribute("aria-busy", "true")
                if width >= 700:
                    expect(self.target("server-status-loading")).to_be_visible()
                else:
                    expect(self.target("server-status-loading")).to_have_count(0)
                expect(self.page.get_by_test_id("loading-status")).to_have_text("Loading Pages")
                rows = loading.locator(".item-link")
                expect(rows).to_have_count(3)
                skeleton = [rows.nth(index).bounding_box() for index in range(3)]
                if width >= 900:
                    expect(self.target("detail-loading")).to_be_visible()
                    edit_box = self.page.get_by_test_id("edit-site-loading").bounding_box()
                self.capture(f"loading-{width}")
                holding[0] = False
                for route in held:
                    route.fallback()
                held.clear()
                expect(self.target("list-pane")).to_have_attribute("aria-busy", "false")
                expect(loading).to_have_count(0)
                loaded = [self.target("open-site", self.row(name)).bounding_box()
                          for name in ("Design System", "Handbook", "Release Notes")]
                for before, after in zip(skeleton, loaded):
                    for side in ("x", "y", "width", "height"):
                        self.assertAlmostEqual(before[side], after[side], delta=0.5, msg=f"{side} {before} {after}")
                if width >= 900:
                    # The first site has one address: the groups below it stay where their placeholders were.
                    self.assertAlmostEqual(edit_box["y"], self.target("edit-site").bounding_box()["y"], delta=0.5)

    def test_search_by_name_and_folder(self):
        self.open()
        search = self.target("site-search")
        if not search.count():
            self.target("search-toggle").tap()
        field = self.input("site-search")
        for query in ("HANDBOOK", "/Sites/handbook"):
            with self.subTest(query=query):
                field.fill(query)
                expect(self.row("Handbook")).to_be_visible()
                expect(self.row("Design System")).to_have_count(0)
        self.open_site("Handbook")
        field.fill("Design System")
        expect(self.row("Design System")).to_be_visible()
        expect(self.target("site-detail").get_by_role("heading", name="Handbook")).to_have_count(0)
        field.fill("No such site")
        expect(self.page.get_by_text(re.compile("No site matches", re.I))).to_be_visible()
        field.clear()
        expect(self.row("Design System")).to_be_visible()

    def test_keyboard_can_open_site_and_read_its_address(self):
        self.open()
        row = self.row("Handbook")
        control = self.target("open-site", row)
        self.assert_target_size(control)
        expect(control).to_have_accessible_name(re.compile("Handbook", re.I))
        expect(control).to_have_accessible_description("Site is On")
        for _ in range(30):
            self.page.keyboard.press("Tab")
            if control.evaluate("el => el.matches(':focus-within')"):
                break
        expect(control).to_be_visible()
        self.assertTrue(control.evaluate("el => el.matches(':focus-within')"))
        self.page.keyboard.press("Enter")
        detail = self.target("site-detail")
        expect(detail).to_be_visible()
        link = detail.get_by_role("link", name=re.compile("8082"))
        expect(link).to_have_attribute("href", re.compile(r"^http://127\.0\.0\.1:8082/?$"))
        self.assert_target_size(link)
        expect(detail.get_by_text("Serving", exact=True)).to_be_visible()
        expect(self.target("edit-site", detail)).to_be_disabled()
        self.context.route("http://127.0.0.1:8082/", lambda route: route.fulfill(
            status=200, content_type="text/html", body="<h1>Published Handbook</h1>"
        ))
        with self.page.expect_popup() as opened:
            link.tap()
        expect(opened.value).to_have_url("http://127.0.0.1:8082/")
        expect(opened.value.get_by_role("heading", name="Published Handbook")).to_be_visible()

    def test_site_state_is_read_only_in_list_and_detail(self):
        self.fixture.sites[2].update(enabled=False, served=False)
        self.fixture.sites.update({index: site(index, f"Sample {index}", f"/Sites/sample-{index}", 8080 + index)
                                   for index in range(3, 21)})
        for width, height in ((402, 815), (834, 1210), (1280, 900)):
            with self.subTest(width=width):
                self.open(width, height)
                enabled = self.target("site-state-1")
                disabled = self.target("site-state-2")
                expect(enabled).to_have_text("Site is On")
                expect(disabled).to_have_text("Site is Off")
                list_limits = self.target("list-state-limits")
                expect(list_limits).to_contain_text("can’t turn sites on or off")
                expect(list_limits).to_be_in_viewport()
                self.assertEqual(disabled.evaluate("element => element.tabIndex"), -1)
                # The passive state answers a press across 44 px centred on it, outside the row's link: a tap anywhere in
                # it, its edges included, opens nothing and leaves the selection alone.
                self.assert_hit_area(disabled)
                box = disabled.bounding_box()
                x, middle = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
                for y in (middle - 20, middle + 20):
                    self.page.touchscreen.tap(x, y)
                disabled.tap()
                detail = self.target("detail-site-state")
                if width < 700:
                    expect(detail).to_have_count(0)
                else:
                    expect(detail).to_have_text("On")
                self.open_site("Handbook")
                expect(detail).to_have_text("Off")
                detail_limits = self.target("detail-state-limits")
                expect(detail_limits).to_contain_text("switching sites on or off are unavailable")
                expect(detail_limits).to_be_in_viewport()
                detail.tap()
                expect(detail).to_have_text("Off")
                self.assertEqual(detail.evaluate("element => element.tabIndex"), -1)
        self.assertTrue(all(method == "GET" for method, _, _ in self.fixture.requests))

    def test_capable_provider_shows_the_approved_switches_hostnames_and_edit(self):
        """NEOC-615: a provider that can switch, edit and serve hostnames gets the card's controls (fixture only)."""
        for width, height in ((1032, 1376), (402, 874)):
            with self.subTest(width=width):
                self.open(width, height)
                if width < 700:
                    self.target("sidebar-toggle").tap()
                    expect(self.target("sidebar-toggle")).to_have_count(0)
                expect(self.target("server-status")).to_contain_text("Serving 2 sites")
                expect(self.target("server-status")).to_contain_text("Docker · This Mac")
                if width < 700:
                    self.target("nav-sites").tap()
                    expect(self.target("server-status")).to_have_count(0)
                expect(self.target("site-count")).to_have_text("3 sites")
                expect(self.target("list-state-limits")).to_have_count(0)
                expect(self.row("Design System")).to_contain_text("design.studio.local")
                expect(self.row("Release Notes")).to_contain_text("Off")
                switch = self.input("site-switch-3")
                expect(switch).not_to_be_checked()
                expect(switch).to_have_accessible_name("Serve Release Notes")
                expect(self.target("open-site", self.row("Release Notes"))).to_have_accessible_description("Site is Off")
                self.open_site("Handbook")
                detail = self.target("site-detail")
                for address in ("handbook.studio.local", "studio.local:8082"):
                    expect(detail.get_by_role("link", name=re.compile(re.escape(address)))).to_have_attribute(
                        "href", f"http://{address}/")
                expect(self.input("detail-switch")).to_be_checked()
                expect(self.target("edit-site")).to_be_enabled()
                expect(self.page.get_by_test_id("refresh-sites")).to_have_count(0)
                # Framework7's 64 x 28 iOS toggle and the card's 34 px Edit Site capsule, each a 44 px target.
                for test_id in ("detail-switch", "edit-site") + (("site-switch-1",) if width >= 700 else ()):
                    self.assert_hit_area(self.target(test_id))
                switch = self.target("detail-switch").bounding_box()
                self.assertEqual((round(switch["width"]), round(switch["height"])), (64, 28))
                expect(self.target("detail-state-limits")).to_have_count(0)
                self.no_overflow()
                if width < 700:
                    self.target("back-to-sites").tap()

        # Turning a site on is one change; a refusal puts the switch back and says why.
        self.fixture.switch_error = "Docker did not answer."
        self.target("site-switch-3").tap()
        expect(self.input("site-switch-3")).not_to_be_checked()
        self.fixture.switch_error = None
        self.target("site-switch-3").tap()
        self.target("sidebar-toggle").tap()
        expect(self.target("server-status")).to_contain_text("Serving 3 sites")
        self.target("nav-sites").tap()
        expect(self.row("Release Notes")).to_contain_text("release-notes")
        self.assertEqual(self.fixture.sites[3]["enabled"], True)

        # Edit Site keeps the values, offers hostnames and saves only on Save (story 005, decision 010).
        self.open_site("Handbook")
        self.target("edit-site").tap()
        editor = self.target("site-editor")
        expect(editor).to_contain_text("Edit Site")
        expect(self.input("field-hostnames", editor)).to_have_value("handbook.studio.local")
        self.input("field-name", editor).fill("Team Handbook")
        self.target("save-site", editor).tap()
        expect(editor).to_have_count(0)
        expect(self.target("site-detail").get_by_role("heading", name="Team Handbook")).to_be_visible()
        self.assertEqual([("PATCH", "/api/workspace/sites/3", {"enabled": True})] * 2 + [
            ("PATCH", "/api/workspace/sites/2", {"name": "Team Handbook", "folder": "/Sites/handbook", "port": 8082,
                                                 "hostnames": ["handbook.studio.local"]})],
            [entry for entry in self.fixture.requests if entry[0] == "PATCH"])

    def test_remote_app_origin_does_not_link_to_the_viewers_loopback(self):
        fixture_origin = f"http://{urlsplit(self.url).netloc}"
        virtual_origin = "http://pages.example.test"

        def reply(route):
            path = route.request.url.removeprefix(virtual_origin)
            route.fulfill(response=route.fetch(url=f"{fixture_origin}{path}"))

        self.context.route(f"{virtual_origin}/**", reply)
        self.url = self.url.replace(fixture_origin, virtual_origin)
        self.open()
        self.open_site("Handbook")
        address = self.target("site-address", self.target("site-detail"))
        expect(address).to_have_text("127.0.0.1:8082")
        expect(address).not_to_have_attribute("href", re.compile("."))
        expect(self.target("site-detail")).to_contain_text(re.compile("loopback|node", re.I))

    def test_missing_folder_stays_visible_without_counting_as_served(self):
        self.fixture.sites[2].update(served=False, index_matches=False, problem="The folder is not there.")
        self.open()
        expect(self.target("server-status")).to_contain_text("Serving 1 site")
        expect(self.row("Handbook")).to_contain_text("The folder is not there.")
        self.open_site("Handbook")
        expect(self.target("site-detail")).to_contain_text("The folder is not there.")

    def test_workspace_loads_and_publishes_without_a_code(self):
        self.open(402, 874)
        expect(self.row("Handbook")).to_be_visible()
        expect(self.target("access-code")).to_have_count(0)
        self.target(re.compile(r"^(compact-)?add-site$")).tap()
        editor = self.target("site-editor")
        self.input("field-name", editor).fill("Release Notes")
        self.input("field-folder", editor).fill("/Sites/release-notes")
        self.input("field-port", editor).fill("8083")
        self.target("save-site", editor).tap()
        expect(self.target("site-detail")).to_contain_text("Release Notes")
        self.choose_remove()
        self.target("confirm-action").tap()
        # The phone returns to the list once the site is gone; the detail screen alone hides the row.
        expect(self.target("site-list")).to_be_visible()
        expect(self.row("Release Notes")).to_have_count(0)
        self.assertEqual([
            ("POST", "/api/workspace/sites"), ("DELETE", "/api/workspace/sites/3")
        ], [(method, path) for method, path, _ in self.fixture.requests if method != "GET"])

    def test_provider_unavailable_then_retry(self):
        self.fixture.provider = "not-configured"
        self.open()
        expect(self.target("server-status")).to_contain_text("Hosting unavailable")
        expect(self.row("Handbook")).to_have_count(0)
        # With no sites search is unavailable: out of the Tab order, and Enter on it opens no field.
        search = self.target("search-toggle")
        expect(search).to_have_attribute("tabindex", "-1")
        search.focus()
        self.page.keyboard.press("Enter")
        expect(self.page.get_by_test_id("site-search")).to_have_count(0)
        self.fixture.provider = "reachable"
        self.target("retry-load").tap()
        expect(self.row("Handbook")).to_be_visible()
        expect(self.target("server-status")).to_contain_text("Serving 2 sites")

    def test_stock_log_and_settings_explain_provider_limits(self):
        self.fixture.provider = "not-configured"
        self.open(402, 874)
        expect(self.target("server-status")).to_contain_text("Hosting unavailable")
        expect(self.target("site-row")).to_have_count(0)
        for section, description in (
            ("nav-log", re.compile(r"log.*(unavailable|does not|provider)|no.*log", re.I)),
            ("nav-settings", re.compile(r"operator|approved", re.I)),
        ):
            self.target("sidebar-toggle").tap()
            self.target(section).tap()
            expect(self.page.get_by_text(description).filter(visible=True).first).to_be_visible()
            # The notice's Try Again is a button the width of its label, not a bar across the notice.
            notice, retry = self.target("notice").bounding_box(), self.target("retry-load").bounding_box()
            self.assertLess(retry["width"], notice["width"] / 2)

    def test_failed_load_recovers_with_one_try_again(self):
        self.fixture.health_error = "The node did not answer."
        self.open(402, 874)
        retry = self.target("retry-load")
        expect(retry).to_have_count(1)
        expect(self.page.get_by_text("The node did not answer.")).to_be_visible()
        expect(self.row("Handbook")).to_have_count(0)
        self.fixture.health_error = None
        retry.tap()
        expect(self.row("Handbook")).to_be_visible()
        expect(retry).to_have_count(0)

    def test_capable_refresh_on_focus_keeps_every_control_reachable(self):
        """Tabbing out of the page and back refreshes the list without disabling a control or dropping it from Tab."""
        controls = ["add-site", "site-switch-1", "site-switch-2", "site-switch-3", "site-actions", "detail-switch",
                    "edit-site"]
        reads = lambda: sum(1 for method, path, _ in self.fixture.requests if method == "GET" and path.endswith("/sites"))

        def walk(limit):
            reached = self.tab_through(limit, until=lambda reached: all(control in reached for control in controls))
            self.assertEqual([], [control for control in controls if control not in reached], f"Tab reached {reached}")

        self.open()
        self.open_site("Handbook")
        self.fixture.read_delay = 5
        # Tab through the page, out of it and back in (the window's focus starts a slow refresh), then on to every control.
        walk(80)
        # However the engine reports the return, the window's focus starts a read that answers slowly ...
        before = reads()
        self.page.evaluate("window.dispatchEvent(new Event('blur')); window.dispatchEvent(new Event('focus'))")
        for _ in range(100):
            if reads() > before:
                break
            self.page.wait_for_timeout(20)
        self.assertGreater(reads(), before, "the window's focus did not start a refresh")
        started = time.monotonic()
        # ... and while it is outstanding every control stays enabled and Tab reaches each one.
        for test_id in controls:
            expect(self.target(test_id)).to_be_enabled(timeout=100)
        expect(self.target("list-pane")).to_have_attribute("aria-busy", "false", timeout=100)
        walk(40)
        self.assertLess(time.monotonic() - started, self.fixture.read_delay, "the walk outlasted the read")
        self.fixture.read_delay = 0
        expect(self.row("Handbook")).to_be_visible()

    def test_failed_refresh_keeps_last_known_sites_and_retry_recovers(self):
        self.open()
        expect(self.row("Handbook")).to_be_visible()
        self.fixture.list_error = "The provider stopped answering."
        # The card draws no Refresh: the list is read again when the window comes back into focus (story 002).
        expect(self.page.get_by_test_id("refresh-sites")).to_have_count(0)
        self.page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(self.page.get_by_text("The provider stopped answering.")).to_be_visible()
        expect(self.row("Handbook")).to_be_visible()
        retry = self.page.get_by_role("button", name="Try Again", exact=True)
        expect(retry).to_have_count(1)
        self.fixture.list_error = None
        self.fixture.sites.pop(2)
        retry.tap()
        expect(self.row("Handbook")).to_have_count(0)
        expect(self.row("Design System")).to_be_visible()

    def test_publish_refusal_keeps_the_draft_then_adds_once(self):
        self.open(402, 874)
        add = self.target(re.compile(r"^(compact-)?add-site$"))
        add.tap()
        editor = self.target("site-editor")
        save = self.target("save-site", editor)
        expect(editor).to_be_visible()
        expect(save).to_be_disabled()
        self.input("field-name", editor).fill("Release Notes")
        self.input("field-folder", editor).fill("/Sites/release-notes")
        port = self.input("field-port", editor)
        port.fill("65536")
        expect(port).to_have_accessible_name("Port")
        expect(port).to_have_attribute("aria-invalid", "true")
        expect(port).to_have_accessible_description(re.compile("1 to 65535"))
        expect(save).to_be_disabled()
        port.fill("8083")
        self.fixture.publish_error = "The folder is not there."
        save.tap()
        expect(editor.get_by_text("The folder is not there.")).to_be_visible()
        expect(self.input("field-folder", editor)).to_have_attribute("aria-invalid", "true")
        expect(self.input("field-folder", editor)).to_have_accessible_description("The folder is not there.")
        expect(self.input("field-name", editor)).to_have_value("Release Notes")
        expect(self.input("field-folder", editor)).to_have_value("/Sites/release-notes")
        expect(port).to_have_value("8083")
        self.assertEqual([1, 2], list(self.fixture.sites))
        self.fixture.publish_error = None
        save.tap()
        expect(editor).to_have_count(0)
        expect(self.target("site-detail")).to_contain_text("Release Notes")
        self.assertEqual(
            [("POST", "/api/workspace/sites", {"name": "Release Notes", "folder": "/Sites/release-notes", "port": 8083})] * 2,
            [entry for entry in self.fixture.requests if entry[0] == "POST"],
        )
        self.assertEqual(3, len(self.fixture.sites))

    def test_cancel_add_requires_confirmation_only_after_typing(self):
        self.open(360, 420)
        add = self.target(re.compile(r"^(compact-)?add-site$"))
        editor = self.target("site-editor")
        add.tap()
        self.target("cancel-site", editor).tap()
        expect(editor).to_have_count(0)
        expect(self.target("confirmation")).to_have_count(0)

        add.tap()
        name = self.input("field-name", editor)
        name.fill("Unpublished draft")
        self.target("cancel-site", editor).tap()
        expect(self.target("confirmation")).to_contain_text("unsaved changes")
        self.target("cancel-confirmation").tap()
        expect(name).to_have_value("Unpublished draft")
        self.target("cancel-site", editor).tap()
        self.target("confirm-action").tap()
        expect(editor).to_have_count(0)
        self.assertFalse(any(entry[0] == "POST" for entry in self.fixture.requests))

    def test_remove_confirmation_and_retry_preserve_a_refused_site(self):
        self.open()
        self.open_site("Handbook")
        self.choose_remove()
        self.target("cancel-confirmation").tap()
        expect(self.row("Handbook")).to_be_visible()
        self.assertFalse(any(entry[0] == "DELETE" for entry in self.fixture.requests))
        self.choose_remove()
        self.fixture.remove_error = "The Pages provider is unavailable."
        self.target("confirm-action").tap()
        expect(self.page.get_by_text("The Pages provider is unavailable.", exact=True)).to_be_visible()
        expect(self.row("Handbook")).to_be_visible()
        self.assertIn(2, self.fixture.sites)
        self.fixture.remove_error = None
        self.target("retry-load").tap()
        confirm = self.target("confirm-action")
        if not confirm.count():
            self.choose_remove()
        confirm.tap()
        expect(self.row("Handbook")).to_have_count(0)
        self.assertEqual(["/api/workspace/sites/2", "/api/workspace/sites/2"],
                         [path for method, path, _ in self.fixture.requests if method == "DELETE"])
        self.assertIn(1, self.fixture.sites)


    def test_capable_review_sizes_keep_controls_inside_and_state_across_rotation(self):
        """The five review sizes in both appearances: the panes each width shows, every control inside the window
        (measured in one evaluation, so a layout change cannot land between finding a control and reading it), and the
        open site and search kept across a rotation."""
        shown = {402: ("list-pane",), 874: ("list-pane", "site-detail"), 834: ("list-pane", "site-detail"),
                 1032: ("pages-sidebar", "list-pane", "site-detail"), 1280: ("pages-sidebar", "list-pane", "site-detail")}
        controls = """() => [...document.querySelectorAll('#pages a[href], #pages button:not([tabindex="-1"]), #pages input')]
            .filter(node => node.checkVisibility({ visibilityProperty: true }))
            .map(node => { const box = node.getBoundingClientRect(); return [box.left, box.right, node.outerHTML.slice(0, 120)]; })"""
        for theme in ("light", "dark"):
            self.open(1032, 1376, theme)
            for width, height in REVIEW_SIZES:
                with self.subTest(theme=theme, width=width):
                    self.page.set_viewport_size(dict(width=width, height=height))
                    for pane in ("pages-sidebar", "list-pane", "site-detail"):
                        if pane in shown[width]:
                            expect(self.page.get_by_test_id(pane)).to_be_visible()
                        else:
                            expect(self.target(pane)).to_have_count(0)
                    expect(self.row("Handbook")).to_be_visible()
                    self.no_overflow()
                    for left, right, html in self.page.evaluate(controls):
                        self.assertGreaterEqual(left, -1, html)
                        self.assertLessEqual(right, width + 1, html)
                    self.capture(f"review-{width}x{height}-{theme}")
        # The open site and the search survive turning the iPad into a phone and back.
        self.page.set_viewport_size(dict(width=1032, height=1376))
        self.target("search-toggle").tap()
        # The field must stay distinct from the collection surface in the split view.
        assert self.input("site-search").evaluate("""field => getComputedStyle(field).backgroundColor !==
            getComputedStyle(field.closest('.page')).backgroundColor""")
        self.input("site-search").fill("hand")
        self.open_site("Handbook")
        self.page.set_viewport_size(dict(width=402, height=874))
        expect(self.target("detail-title")).to_have_text("Handbook")
        expect(self.target("site-list")).to_have_count(0)
        self.page.set_viewport_size(dict(width=1032, height=1376))
        expect(self.input("site-search")).to_have_value("hand")
        expect(self.target("open-site", self.row("Handbook"))).to_have_attribute("aria-current", "true")

    def test_capable_short_window_keeps_the_sheet_field_and_its_bar_in_view(self):
        """A software keyboard shortens the window (simulated here by a shorter viewport): the field being typed in and
        the sheet's Cancel and Add stay in view, and Return adds the site."""
        self.open(402, 874)
        self.target("compact-add-site").tap()
        editor = self.target("site-editor")
        expect(self.input("field-name", editor)).to_be_focused()
        self.input("field-name", editor).fill("Release Log")
        hostnames = self.input("field-hostnames", editor)
        hostnames.focus()
        self.page.set_viewport_size(dict(width=402, height=360))
        expect(hostnames).to_be_in_viewport(ratio=1)
        for test_id in ("cancel-site", "save-site"):
            expect(self.target(test_id, editor)).to_be_in_viewport(ratio=1)
        self.input("field-folder", editor).fill("/Sites/release-log")
        hostnames.fill("log.studio.local")
        hostnames.press("Enter")
        expect(editor).to_have_count(0)
        expect(self.target("detail-title")).to_have_text("Release Log")
        self.assertEqual(1, sum(1 for method, _, _ in self.fixture.requests if method == "POST"))

    def test_capable_motion_rapid_dismissal_of_menus_sheets_and_questions(self):
        """With Framework7's transitions on, a menu, sheet or question dismissed, replaced or reopened while it opens or
        closes leaves no popover, popup, dialog or backdrop behind, no late callback error, and focus on its control."""
        self.open(1032, 1376)
        self.open_site("Handbook")
        actions = self.target("site-actions")
        modals = self.page.locator(".popover, .popup, .dialog")
        backdrops = self.page.locator(".backdrop-in")
        # The menu, dismissed as fast as it opens, then left open across a breakpoint.
        for _ in range(3):
            actions.click()
            self.page.keyboard.press("Escape")
        expect(self.page.locator(".popover")).to_have_count(0)
        expect(actions).to_be_focused()
        actions.click()
        expect(self.page.get_by_role("menu")).to_be_visible()
        self.page.set_viewport_size(dict(width=834, height=1210))
        expect(self.page.locator(".popover")).to_have_count(0)
        self.page.set_viewport_size(dict(width=1032, height=1376))
        # The sheet, cancelled while it opens; while it closes the window behind stays inert, and afterwards it opens
        # afresh.
        add = self.target("add-site")
        add.click()
        self.page.keyboard.press("Escape")
        expect(self.page.locator(".popup")).to_have_count(0)
        expect(add).to_be_focused()
        add.click()
        editor = self.target("site-editor")
        expect(self.page.locator(".popup.modal-in")).to_have_count(1)
        self.input("field-name", editor).fill("Draft")
        self.target("cancel-site", editor).click()
        expect(self.target("confirmation")).to_be_visible()
        # Escape answers the question with its safe choice, the next asks again, the third answers that: one question
        # at a time, none left behind, and the draft stays.
        for _ in range(3):
            self.page.keyboard.press("Escape")
        expect(self.target("confirmation")).to_have_count(0)
        expect(self.page.locator(".dialog")).to_have_count(0)
        expect(self.input("field-name", editor)).to_have_value("Draft")
        self.target("cancel-site", editor).click()
        self.target("confirm-action").click()
        expect(self.page.locator(".popup.modal-out")).to_have_count(1)
        expect(self.target("workspace")).to_have_attribute("inert", "")
        expect(self.page.locator(".popup")).to_have_count(0)
        expect(add).to_be_focused()
        add.click()
        expect(self.page.locator(".popup")).to_have_count(1)
        expect(self.page.locator(".popup.modal-in")).to_have_count(1)
        expect(self.input("field-name", editor)).to_have_value("")
        self.page.keyboard.press("Escape")
        expect(modals).to_have_count(0)
        expect(add).to_be_focused()
        # Remove's question, dismissed at once: nothing is removed and focus returns to Site actions.
        self.choose_remove()
        self.page.keyboard.press("Escape")
        expect(modals).to_have_count(0)
        expect(backdrops).to_have_count(0)
        expect(actions).to_be_focused()
        self.page.wait_for_timeout(600)
        expect(modals).to_have_count(0)
        self.assertFalse(any(method in ("POST", "PATCH", "DELETE") for method, _, _ in self.fixture.requests))

    def test_capable_motion_sheet_cancelled_as_it_opens_leaves_no_popup(self):
        """Escape the moment Add Site asks for the sheet closes it at every point of its opening: before the sheet is in
        the page, once Framework7 has put it in but before a frame draws it (so no transition runs and no transitionend
        arrives), and while it slides in. Repeated quick cancellations leave no popup or backdrop, and focus on Add Site."""
        self.open(1032, 1376)
        add = self.target("add-site")
        popups = self.page.locator(".popup")
        escape = "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))"
        waits = {
            "same task": "",
            "before a frame": "for (let turn = 0; turn < 20; turn++) await Promise.resolve();",
            "first frame": "await new Promise(requestAnimationFrame);",
            "sliding in": "await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);",
        }
        for _ in range(3):
            for moment, wait in waits.items():
                with self.subTest(moment=moment):
                    add.evaluate(f"async control => {{ control.click(); {wait} {escape}; }}")
                    expect(popups).to_have_count(0)
                    expect(self.page.locator(".backdrop-in")).to_have_count(0)
                    expect(self.target("workspace")).not_to_have_attribute("inert", "")
                    expect(add).to_be_focused()
        # Afterwards the sheet still opens, and Escape cancels it from the keyboard, also when its slide away never
        # reports an end (no transition runs).
        for transition in ("", "none"):
            add.click()
            expect(self.page.locator(".popup.modal-in")).to_have_count(1)
            expect(self.input("field-name", self.target("site-editor"))).to_be_focused()
            self.page.locator(".popup").evaluate("(popup, transition) => { popup.style.transition = transition; }", transition)
            self.page.keyboard.press("Escape")
            expect(popups).to_have_count(0)
            expect(self.target("workspace")).not_to_have_attribute("inert", "")
            expect(add).to_be_focused()
        self.page.wait_for_timeout(600)
        expect(popups).to_have_count(0)
        self.assertFalse(any(method in ("POST", "PATCH", "DELETE") for method, _, _ in self.fixture.requests))

    def test_capable_motion_saving_focuses_the_saved_site_after_the_sheet_closes(self):
        """With the sheet's close transition on, the list is read again before the sheet has gone: the added or saved
        site's title still takes focus, once the window behind is no longer inert."""
        self.open(1032, 1376)
        self.target("add-site").click()
        editor = self.target("site-editor")
        self.input("field-name", editor).fill("Release Log")
        self.input("field-folder", editor).fill("/Sites/release-log")
        self.input("field-hostnames", editor).fill("log.studio.local")
        self.target("save-site", editor).click()
        expect(self.page.locator(".popup")).to_have_count(0)
        expect(self.target("detail-title")).to_have_text("Release Log")
        expect(self.target("detail-title")).to_be_focused()
        self.target("edit-site").click()
        editor = self.target("site-editor")
        self.input("field-name", editor).fill("Release Diary")
        self.target("save-site", editor).click()
        expect(self.page.locator(".popup")).to_have_count(0)
        expect(self.target("detail-title")).to_have_text("Release Diary")
        expect(self.target("detail-title")).to_be_focused()

    def test_capable_disabled_controls_leave_the_tab_order_and_enabled_ones_return_to_it(self):
        """Safari's default keyboard setting reaches only links, buttons and checkboxes that set a tabindex. Every enabled
        one sets it, the toggles' checkboxes included. While the provider is not answering, Add Site and Site actions
        leave the Tab order and Enter on one that keeps focus opens nothing; once it answers again both return. Space on
        a switch Tab reaches, drawn with a focus ring, turns its site on, and while it switches Tab passes every switch."""
        untabbable = """() => [...document.querySelectorAll('a[href], button, input[type=checkbox]')]
            .filter(el => !el.disabled && !el.hasAttribute('tabindex') && el.checkVisibility())
            .map(el => el.closest('[data-testid]')?.dataset.testid ?? el.outerHTML.slice(0, 80))"""
        switches = ["site-switch-1", "site-switch-2", "site-switch-3", "detail-switch"]
        self.open(1032, 1376)
        self.open_site("Handbook")
        add, actions = self.target("add-site"), self.target("site-actions")
        self.assertEqual([], self.page.evaluate(untabbable))
        # The provider stops answering: the last known sites stay, without Add Site or Site actions.
        self.fixture.list_error = "The provider stopped answering."
        self.page.evaluate("window.dispatchEvent(new Event('focus'))")
        expect(self.target("notice")).to_be_visible()
        for control in (add, actions):
            expect(control).to_have_attribute("aria-disabled", "true")
            expect(control).to_have_attribute("tabindex", "-1")
        reached = self.tab_through(40)
        self.assertEqual([], [test_id for test_id in ("add-site", "site-actions") if test_id in reached],
                         f"Tab reached {reached}")
        for control in (add, actions):
            control.focus()
            self.page.keyboard.press("Enter")
        self.page.wait_for_timeout(300)
        expect(self.page.locator(".popover, .popup")).to_have_count(0)
        self.fixture.list_error = None
        self.target("retry-load").tap()
        expect(self.target("notice")).to_have_count(0)
        for control in (add, actions):
            expect(control).to_have_attribute("tabindex", "0")
        self.assertEqual([], self.page.evaluate(untabbable))
        # Tab reaches the Off switch and draws its ring; Space turns it on, and while it switches the others wait.
        reached = self.tab_through(60, until=lambda reached: reached[-1] == "site-switch-3")
        self.assertEqual("site-switch-3", reached[-1], f"Tab reached {reached}")
        self.assertNotEqual("none", self.target("site-switch-3").evaluate("el => getComputedStyle(el).outlineStyle"))
        self.fixture.write_delay = 2
        self.page.keyboard.press("Space")
        for test_id in switches:
            expect(self.input(test_id)).to_be_disabled()
        reached = self.tab_through(40)
        self.assertEqual([], [test_id for test_id in switches if test_id in reached], f"Tab reached {reached}")
        expect(self.input("site-switch-3")).to_be_checked(timeout=5000)
        self.fixture.write_delay = 0
        self.assertEqual([("PATCH", "/api/workspace/sites/3")],
                         [(method, path) for method, path, _ in self.fixture.requests if method != "GET"])

    def test_notices_name_each_bundled_package_copy(self):
        """notices.txt names each package copy the bundle carries, dom7's nested ssr-window included, at its locked
        version, and nothing of the Fleet UI Kit."""
        notices = (options.public_dir / "notices.txt").read_text(encoding="utf-8")
        for path, chain in BUNDLED.items():
            name = path.rsplit("node_modules/", 1)[-1]
            entry = installed_package(ROOT, *chain)
            heading = f'{name} {entry["version"]} ({entry["license"]})'
        self.assertRegex(notices, rf"(?m)^{re.escape(heading)}$")
        self.assertNotIn("uikit", notices.lower())
        self.assertNotIn("phosphor", notices.lower())

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--browser-executable", type=Path)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("tests", nargs="*", help="Optional unittest test names")
    options = parser.parse_args()
    if not (options.public_dir / "index.html").is_file():
        parser.error("--public-dir must contain the extracted release's index.html")
    if options.screenshots:
        options.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = getattr(playwright, options.browser).launch(executable_path=options.browser_executable)
        unittest.main(argv=[__file__, "-v", *options.tests])
