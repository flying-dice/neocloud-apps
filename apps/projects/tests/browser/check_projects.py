"""Exercise the packaged Projects workspace with Chromium or WebKit."""

import argparse
from pathlib import Path
import re
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from workspace import Workspace, serve


class ProjectsBrowser(unittest.TestCase):
    def setUp(self):
        self.workspace = Workspace()
        self.url = self.enterContext(serve(options.public_dir, self.workspace))
        self.context = browser.new_context(has_touch=True, reduced_motion="reduce",
                                           locale="en-US", timezone_id="UTC")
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
        self.assertEqual([], self.workspace.unexpected)

    def check_asset(self, response):
        if response.status >= 400 and "/api/" not in response.url:
            self.errors.append(f"{response.status} {response.url}")

    def reject_external(self, route):
        self.errors.append(f"External request: {route.request.url}")
        route.abort()

    def open(self, width=1032, height=1376, theme="light"):
        self.page.set_viewport_size(dict(width=width, height=height))
        self.page.emulate_media(color_scheme=theme)
        self.page.goto(self.url + "/")

    def button(self, name, scope=None):
        if isinstance(name, str):
            name = re.compile(f"^{re.escape(name)}$", re.I)
        scope = self.page if scope is None else scope
        return scope.get_by_role("button", name=name).filter(visible=True)

    def menu_item(self, name):
        return self.page.get_by_role("menuitem", name=name, exact=True)

    def field(self, name):
        return self.page.get_by_role("textbox", name=name, exact=True).filter(visible=True)

    def lane(self, status):
        return self.page.get_by_test_id(f"lane-{status}")

    def tab(self, name):
        self.page.get_by_test_id(f"project-view-{name.lower()}").tap()

    def row(self, text, scope=None):
        return self.button(re.compile(rf"^{re.escape(text)}"), scope)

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
        icon = control.locator("i.icon").bounding_box()
        self.assertAlmostEqual(target["width"], 44, delta=0.5)
        self.assertAlmostEqual(target["height"], 44, delta=0.5)
        for axis, side in (("x", "width"), ("y", "height")):
            self.assertAlmostEqual(
                target[axis] + target[side] / 2,
                icon[axis] + icon[side] / 2,
                delta=2,
            )

    def long_press(self, locator):
        """A touch held 600 ms in place: the card's and the project row's menu on touch."""
        box = locator.bounding_box()
        point = dict(clientX=box["x"] + box["width"] / 2, clientY=box["y"] + box["height"] / 2,
                     pointerType="touch", isPrimary=True, pointerId=7, bubbles=True)
        locator.dispatch_event("pointerdown", point)
        self.page.wait_for_timeout(600)
        locator.dispatch_event("pointerup", point)

    def no_overflow(self):
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"),
                             self.page.viewport_size["width"])

    def edit_brief(self):
        self.tab("Pages")
        self.row("Design brief").tap()
        self.button("Edit").tap()
        return self.field("Text")

    def test_reference_board_and_toolbar_placement(self):
        self.workspace.use_approved_board()
        for name, width, height in (
            ("desktop", 1280, 900), ("ipad", 1032, 1352), ("tablet", 834, 1210),
            ("landscape", 874, 402), ("iphone", 402, 815),
        ):
            for theme in ("light", "dark"):
                with self.subTest(name=name, theme=theme):
                    self.open(width, height, theme)
                    expect(self.page.get_by_test_id("project-title")).to_have_text("Site refresh")
                    board = self.page.get_by_test_id("project-board")
                    expect(self.lane("todo")).to_be_visible()
                    if width < 900:
                        self.assert_toolbar_center("sidebar-toggle")
                        if width >= 700:
                            self.assert_toolbar_center("compact-add")
                        else:
                            self.assert_lower_right("compact-add")
                    if name == "ipad":
                        sidebar = self.page.get_by_test_id("projects-sidebar").bounding_box()
                        self.assertAlmostEqual(sidebar["width"], 220, delta=1)
                        self.assertAlmostEqual(board.bounding_box()["x"], 220, delta=1)
                    if name == "iphone":
                        lane = self.lane("todo").bounding_box()
                        self.assertAlmostEqual(lane["x"], 17, delta=1)
                        self.assertAlmostEqual(lane["width"], width * .78, delta=1)
                    self.no_overflow()
                    self.capture(f"reference-{name}-{theme}")

    def test_fleet_layout_and_board_order(self):
        for width, height in ((1032, 1376), (834, 1210), (402, 874), (360, 420)):
            backgrounds = {}
            for theme in ("light", "dark"):
                with self.subTest(width=width, theme=theme):
                    self.open(width, height, theme)
                    board = self.page.get_by_test_id("project-board")
                    expect(board).to_be_visible()
                    expect(self.page.get_by_test_id("project-title")).to_contain_text("Website")
                    expect(self.lane("todo").get_by_test_id(re.compile("^issue-card-"))).to_have_count(2)
                    self.assertEqual(
                        ["issue-card-WEB-2", "issue-card-WEB-1"],
                        self.lane("todo").get_by_test_id(re.compile("^issue-card-")).evaluate_all(
                            "(cards) => cards.map(card => card.dataset.testid)"
                        ),
                    )
                    expect(self.lane("doing").get_by_test_id("issue-card-WEB-3")).to_be_visible()
                    expect(self.lane("done").get_by_text("No Issues")).to_be_visible()
                    sidebar = self.page.get_by_test_id("projects-sidebar")
                    if width >= 900:
                        expect(sidebar).to_be_visible()
                        self.assertLess(sidebar.bounding_box()["x"], board.bounding_box()["x"])
                    else:
                        expect(self.button("Project list")).to_be_visible()
                    client, scroll = board.evaluate("(board) => [board.clientWidth, board.scrollWidth]")
                    if width < 640:
                        self.assertGreater(scroll, client)
                        board_box = board.bounding_box()
                        next_lane = self.lane("doing").bounding_box()
                        right_edge = board_box["x"] + board_box["width"]
                        self.assertLess(next_lane["x"], right_edge, "The next lane should peek")
                        self.assertGreater(next_lane["x"] + next_lane["width"], right_edge)
                    elif width >= 900:
                        self.assertLessEqual(scroll, client + 1)
                    self.no_overflow()
                    backgrounds[theme] = self.lane("todo").evaluate(
                        "(lane) => getComputedStyle(lane).backgroundColor"
                    )
                    pane = board.evaluate("el => getComputedStyle(el.closest('.page')).backgroundColor")
                    self.assertNotEqual(pane, backgrounds[theme], "Grouped lanes must stand out from the board")
                    card = self.page.get_by_test_id("open-issue-WEB-1")
                    expect(card).to_have_accessible_name(
                        re.compile(r"WEB-1.*Refine navigation.*Low.*Task.*To Do")
                    )
                    # Framework7's iOS theme draws the workspace; no Fleet UI Kit element is left.
                    self.assertTrue(self.page.evaluate(
                        "() => document.documentElement.classList.contains('ios') && !!document.querySelector('.framework7-root')"))
                    self.assertEqual(0, self.page.evaluate(
                        "() => [...document.querySelectorAll('*')].filter(el => el.localName.startsWith('ui-')).length"))
            if len(backgrounds) == 2:
                self.assertNotEqual(backgrounds["light"], backgrounds["dark"])

    def test_card_geometry_at_ipad_width(self):
        """The approved card at 1032: a 220 sidebar, Add Issue at the top right, a 32 pt capsule view selector, three
        lanes on the white pane in grouped islands, pills in the priority and accent tones and assigned project colours."""
        self.workspace.use_approved_board()
        for theme in ("light", "dark"):
            with self.subTest(theme=theme):
                self.open(1032, 1352, theme)
                expect(self.page.get_by_test_id("project-title")).to_have_text("Site refresh")
                add = self.page.get_by_test_id("wide-add")
                expect(add).to_be_visible()
                box = add.bounding_box()
                # P1: no "…" buttons the card does not draw, and Add Issue's trailing edge 27 pt in from the window.
                self.assertAlmostEqual(1032 - (box["x"] + box["width"]), 27, delta=2)
                self.assertGreaterEqual(box["height"], 44)
                expect(self.page.get_by_test_id("project-menu")).to_have_count(0)
                expect(self.page.get_by_test_id(re.compile("^issue-actions-"))).to_have_count(0)
                self.assertEqual(0, self.page.locator('[data-testid="project-board"] [aria-label^="Move"]').count())
                tabs = self.page.get_by_test_id("project-tabs").bounding_box()
                self.assertAlmostEqual(tabs["height"], 32, delta=0.5)
                self.assertAlmostEqual(tabs["x"], 246, delta=1)
                lanes = [self.lane(status).bounding_box() for status in ("todo", "doing", "done")]
                self.assertAlmostEqual(lanes[0]["x"], 238, delta=1)
                for lane in lanes:
                    self.assertAlmostEqual(lane["width"], 250, delta=1)
                colors = self.page.evaluate("""() => {
                    const color = selector => getComputedStyle(document.querySelector(selector)).color;
                    const bg = selector => getComputedStyle(document.querySelector(selector)).backgroundColor;
                    return {
                        pane: bg('[aria-label="Project workspace"]'), lane: bg('[data-testid="lane-todo"]'),
                        card: bg('[data-testid="open-issue-WEB-17"]'),
                        high: color('[data-testid="issue-card-WEB-17"] .pj-tag[data-tone="red"]'),
                        task: color('[data-testid="issue-card-WEB-17"] .pj-tag[data-tone="tint"]'),
                        component: color('[data-testid="project-UI"] .pj-project-glyph'),
                        onboarding: color('[data-testid="project-ONB"] .pj-project-glyph'),
                    };
                }""")
                self.assertNotEqual(colors["pane"], colors["lane"])
                self.assertEqual(colors["pane"], colors["card"])
                self.assertNotEqual(colors["high"], colors["task"])
                self.assertEqual(len({colors["task"], colors["component"], colors["onboarding"]}), 3)
                self.no_overflow()

    def test_add_issue_spaces_its_plus_as_the_card_does(self):
        """The card's Add Issue at 1032: a small plus, then a clear gap before the label, the label 46 in from the
        button's leading edge."""
        self.workspace.use_approved_board()
        self.open(1032, 1352)
        add = self.page.get_by_test_id("wide-add")
        expect(add).to_have_accessible_name("Add Issue")
        button = add.bounding_box()
        plus = add.locator("i.icon").bounding_box()
        label = add.locator(".pj-add-label").bounding_box()
        self.assertLessEqual(plus["height"], 14)
        self.assertAlmostEqual(label["x"] - (plus["x"] + plus["width"]), 10, delta=1)
        self.assertAlmostEqual(label["x"] - button["x"], 46, delta=2.5)

    def test_loading_draws_the_board_in_place(self):
        """Framework7's skeleton instead of a "Loading projects…" line: one busy region per pane with one status, the
        placeholders hidden from assistive technology, and the real lanes landing in the skeleton's boxes."""
        held = []
        hold = lambda route: held.append(route)
        self.page.route("**/api/workspace", hold)
        self.addCleanup(self.page.unroute, "**/api/workspace", hold)
        for width in (1032, 402):
            with self.subTest(width=width):
                held.clear()
                self.open(width, 874)
                loading = self.page.get_by_test_id("workspace-loading")
                expect(loading).to_have_attribute("aria-busy", "true")
                expect(loading.get_by_role("status")).to_have_text("Loading the board")
                expect(self.page.get_by_text("Loading projects…")).to_have_count(0)
                for placeholder in loading.locator(":scope > :not([role=status])").all():
                    self.assertEqual("true", placeholder.get_attribute("aria-hidden"))
                if width >= 900:
                    expect(self.page.get_by_test_id("projects-loading").get_by_role("status")).to_have_text("Loading projects")
                skeleton_lane = loading.locator(".pj-lane").first.bounding_box()
                skeleton_views = loading.locator(".pj-view-skeleton").bounding_box()
                for _ in range(50):
                    if held:
                        break
                    self.page.wait_for_timeout(100)
                self.assertTrue(held, "The workspace request was not held")
                held.pop(0).continue_()
                expect(self.page.get_by_test_id("project-title")).to_have_text("Website")
                expect(loading).to_have_count(0)
                lane = self.lane("todo").bounding_box()
                views = self.page.get_by_test_id("project-tabs").bounding_box()
                for key in ("x", "width"):
                    self.assertAlmostEqual(skeleton_lane[key], lane[key], delta=1)
                    self.assertAlmostEqual(skeleton_views[key], views[key], delta=1)
                self.assertAlmostEqual(skeleton_views["height"], views["height"], delta=0.5)
                self.no_overflow()

    def test_failed_first_load_leaves_no_skeleton(self):
        """A first load that fails replaces both panes' skeletons with the failure, with no placeholder count left."""
        self.workspace.refuse_load = True
        self.open(1032, 874)
        expect(self.page.get_by_text("Workspace unavailable.")).to_be_visible()
        expect(self.page.get_by_test_id("projects-loading")).to_have_count(0)
        expect(self.page.get_by_test_id("workspace-loading")).to_have_count(0)
        expect(self.page.locator(".skeleton-text, .skeleton-block")).to_have_count(0)
        expect(self.page.get_by_test_id("retry-projects")).to_be_visible()

    def assert_compact_bar(self, plus):
        """Only an open project gets navigation and add buttons. The title stays centred."""
        bar = self.page.locator(".pj-main .navbar")
        expect(bar).to_be_visible()
        expect(bar.locator(".left")).to_have_count(1 if plus else 0)
        expect(bar.get_by_test_id("sidebar-toggle")).to_have_count(1 if plus else 0)
        phone = self.page.viewport_size["width"] < 700
        expect(bar.locator(".right")).to_have_count(int(plus and not phone))
        expect(self.page.get_by_test_id("compact-add")).to_have_count(int(plus))
        if plus:
            self.assert_toolbar_center("sidebar-toggle")
            if phone:
                self.assert_lower_right("compact-add")
            else:
                self.assert_toolbar_center("compact-add")
        box, title = bar.bounding_box(), bar.locator(".pj-bar-title").bounding_box()
        self.assertAlmostEqual(title["x"] + title["width"] / 2, box["x"] + box["width"] / 2, delta=1)

    def test_compact_bar_has_no_empty_slot_without_a_project(self):
        """Loading, an empty workspace and a failed first load leave no routes to an empty list."""
        held = []
        hold = lambda route: held.append(route)
        for width, height in ((402, 874), (834, 1210)):
            with self.subTest(width=width, state="loading"):
                held.clear()
                self.page.route("**/api/workspace", hold)
                try:
                    self.open(width, height)
                    expect(self.page.get_by_test_id("workspace-loading")).to_be_visible()
                    self.assert_compact_bar(plus=False)
                finally:
                    for route in held:
                        route.continue_()
                    self.page.unroute("**/api/workspace", hold)
            with self.subTest(width=width, state="board"):
                self.open(width, height)
                expect(self.page.get_by_test_id("project-title")).to_have_text("Website")
                self.assert_compact_bar(plus=True)
            with self.subTest(width=width, state="failed"):
                self.workspace.refuse_load = True
                try:
                    self.open(width, height)
                    expect(self.page.get_by_text("Workspace unavailable.").first).to_be_visible()
                    self.assert_compact_bar(plus=False)
                finally:
                    self.workspace.refuse_load = False
        self.workspace.use_no_projects()
        for width, height in ((402, 874), (834, 1210)):
            with self.subTest(width=width, state="empty"):
                self.open(width, height)
                expect(self.page.get_by_test_id("new-project-empty")).to_be_visible()
                self.assert_compact_bar(plus=False)
                self.no_overflow()
                self.capture(f"compact-empty-{width}")

    def assert_lower_right(self, test_id):
        button = self.page.locator(".toolbar-bottom").get_by_test_id(test_id)
        expect(button).to_be_visible()
        box = button.bounding_box()
        self.assertAlmostEqual(box["height"], 44, delta=0.5)
        self.assertAlmostEqual(box["width"], 44, delta=0.5)
        self.assertGreaterEqual(box["x"], self.page.viewport_size["width"] - 70)
        self.assertGreaterEqual(box["y"], self.page.viewport_size["height"] - 90)

    def test_create_first_project_outside_empty_state(self):
        self.workspace.use_no_projects()
        for width, height in ((1032, 1376), (1280, 900), (834, 1210), (402, 874)):
            with self.subTest(width=width):
                self.open(width, height)
                expect(self.page.locator(".pj-main .nc-empty")).to_be_visible()
                expect(self.page.locator(".nc-empty").get_by_role("button")).to_have_count(0)
                if width < 900:
                    self.assert_lower_right("new-project-empty")
                button = self.page.get_by_test_id("new-project-empty" if width < 900 else "new-project")
                expect(button).to_have_accessible_name("New project")
                self.capture(f"empty-{width}")
                button.tap()
                expect(self.field("Name")).to_be_visible()
                self.button("Cancel").tap()
                expect(button).to_be_focused()

    def test_closing_an_issue_or_a_new_issue_returns_focus_to_its_opener(self):
        """The issue detail and the creation sheet hand focus back to the card or the add button that opened them."""
        for width, add in ((1032, "wide-add"), (402, "compact-add")):
            with self.subTest(width=width):
                self.open(width, 874)
                card = self.page.get_by_test_id("open-issue-WEB-1")
                card.focus()
                self.page.keyboard.press("Enter")
                expect(self.page.get_by_role("dialog", name="WEB-1")).to_be_visible()
                self.page.keyboard.press("Escape")
                expect(self.page.get_by_test_id("editor")).to_be_hidden()
                expect(card).to_be_focused()
                self.page.get_by_test_id(add).click()
                expect(self.page.get_by_role("dialog", name="New Issue")).to_be_visible()
                expect(self.field("Title")).to_be_focused()
                self.page.get_by_test_id("editor-cancel").click()
                expect(self.page.get_by_test_id(add)).to_be_focused()

    def test_focus_follows_the_workspace_across_widths(self):
        """Focus a breakpoint hides moves to what took its place: the opener at 834, the sidebar heading at 1032, and
        back, for a resized window and for the Launcher's resized app frame."""
        self.open(834, 1112)
        toggle = self.page.get_by_test_id("sidebar-toggle")
        heading = self.page.get_by_test_id("projects-sidebar-title")
        toggle.focus()
        self.page.set_viewport_size(dict(width=1032, height=1112))
        expect(heading).to_be_focused()
        self.page.set_viewport_size(dict(width=834, height=1112))
        expect(toggle).to_be_focused()

        self.page.set_viewport_size(dict(width=1200, height=1112))
        self.page.set_content(f'<iframe src="{self.url}/" style="width: 834px; height: 1000px; border: 0"></iframe>')
        frame = self.page.frame_locator("iframe")
        resize = lambda width: self.page.locator("iframe").evaluate("(frame, width) => { frame.style.width = width + 'px'; }", width)
        toggle, heading = frame.get_by_test_id("sidebar-toggle"), frame.get_by_test_id("projects-sidebar-title")
        expect(frame.get_by_test_id("project-title")).to_contain_text("Website")
        for _ in range(3):
            toggle.focus()
            expect(toggle).to_be_focused()
            resize(1032)
            expect(heading).to_be_focused()
            resize(834)
            expect(toggle).to_be_visible()
            expect(toggle).to_be_focused()

    def test_rapid_dismissal_of_transient_controls(self):
        """Menus, the sheet and the alert dismissed or replaced while they open or close, with Framework7's transitions
        on: no late callback clears the next control's state or throws, and each opens again from its control."""
        self.page.emulate_media(reduced_motion="no-preference")
        self.open(1032, 874)
        card = self.page.get_by_test_id("open-issue-WEB-1")
        expect(card).to_be_visible()
        for _ in range(3):
            card.focus()
            self.page.keyboard.press("Shift+F10")
            self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("menu")).to_have_count(0)
        expect(card).to_be_focused()
        # One menu replaced by another before the first has settled.
        card.press("Shift+F10")
        self.page.get_by_test_id("open-issue-WEB-2").press("Shift+F10")
        expect(self.page.get_by_role("dialog", name="WEB-2 actions")).to_be_visible()
        expect(self.page.get_by_test_id("menu")).to_have_count(1)
        self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("menu")).to_have_count(0)
        # The sheet closed while it opens, then opened again while it closes.
        for _ in range(3):
            card.focus()
            self.page.keyboard.press("Enter")
            self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("editor")).to_have_count(0)
        expect(card).to_be_focused()
        card.press("Enter")
        self.page.keyboard.press("Escape")
        card.press("Enter")
        expect(self.page.get_by_role("dialog", name="WEB-1")).to_be_visible()
        expect(self.page.get_by_test_id("field-title")).to_be_focused()
        self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("editor")).to_have_count(0)
        # The alert dismissed as it opens, and a menu opened over a closing alert.
        card.press("Shift+F10")
        self.menu_item("Delete Issue").press("Enter")
        expect(self.page.get_by_test_id("dialog")).to_be_visible()
        self.page.keyboard.press("Escape")
        card.press("Shift+F10")
        expect(self.page.get_by_role("dialog", name="WEB-1 actions")).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("dialog")).to_have_count(0)
        expect(self.page.get_by_test_id("menu")).to_have_count(0)
        self.page.wait_for_timeout(600)
        expect(self.page.locator(".popover-backdrop.backdrop-in, .popup-backdrop.backdrop-in, .dialog-backdrop.backdrop-in")).to_have_count(0)
        self.assertEqual("todo", self.workspace.issues[1]["status"])

    def test_taps_on_toolbar_actions_open_what_they_name(self):
        """A tap that opens a pane or a sheet stays there: its click does not land on what opened under the finger."""
        self.open(402, 874)
        self.page.get_by_test_id("sidebar-toggle").tap()
        expect(self.page.get_by_test_id("projects-sidebar-title")).to_be_visible()
        self.page.wait_for_timeout(300)
        expect(self.page.get_by_test_id("sidebar-back")).to_have_count(0)
        expect(self.page.get_by_test_id("projects-sidebar-title")).to_be_focused()
        self.page.get_by_test_id("project-WEB").tap()
        expect(self.page.get_by_test_id("sidebar-toggle")).to_be_visible()
        self.page.wait_for_timeout(300)
        expect(self.page.get_by_test_id("projects-sidebar-title")).to_be_hidden()
        self.page.get_by_test_id("open-issue-WEB-1").tap()
        self.page.wait_for_timeout(300)
        expect(self.page.get_by_role("dialog", name="WEB-1")).to_be_visible()
        expect(self.page.get_by_test_id("field-title")).to_be_focused()
        self.assertEqual("todo", self.workspace.issues[1]["status"])

    def test_status_picker_and_drag_move_an_issue(self):
        """Decision 007: the issue's Status picker and dragging both move a card, and the move offers Undo."""
        self.open()
        self.page.get_by_test_id("open-issue-WEB-1").click()
        self.page.get_by_test_id("field-status").get_by_role("radio", name="In Progress").click()
        self.button("Save").click()
        expect(self.lane("doing").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        expect(self.page.get_by_role("status").filter(has_text="Moved to In Progress")).to_be_visible()
        self.page.get_by_test_id("issue-card-WEB-1").drag_to(self.lane("done"))
        expect(self.lane("done").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        self.assertEqual("done", self.workspace.issues[1]["status"])

    def test_keyboard_moves_an_issue_through_its_status_picker(self):
        """Decision 007 by keyboard alone: Tab to the card, open it, choose In Progress in Status, and save."""
        self.open()
        card = self.page.get_by_test_id("open-issue-WEB-1")
        card.focus()
        self.page.keyboard.press("Enter")
        expect(self.page.get_by_test_id("field-title")).to_be_focused()
        status = self.page.get_by_test_id("field-status")
        # The picker is one Tab stop, its checked segment; the arrow keys move the choice.
        self.page.keyboard.press("Tab")
        expect(status.get_by_role("radio", name="To Do")).to_be_focused()
        self.page.keyboard.press("ArrowRight")
        expect(status.get_by_role("radio", name="In Progress")).to_have_attribute("aria-checked", "true")
        expect(status.get_by_role("radio", name="In Progress")).to_be_focused()
        self.page.keyboard.press("ControlOrMeta+s")
        expect(self.lane("doing").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        expect(self.page.get_by_role("status").filter(has_text="Moved to In Progress")).to_be_visible()
        self.assertEqual("doing", self.workspace.issues[1]["status"])

    def test_card_menu_deletes_an_issue(self):
        """Story 009 from the card's menu (a secondary click), and from the issue's own Delete."""
        self.open()
        self.page.get_by_test_id("open-issue-WEB-1").click(button="right")
        self.menu_item("Delete Issue").click()
        expect(self.page.get_by_text("It cannot be brought back.")).to_be_visible()
        self.page.get_by_test_id("confirm-delete").click()
        expect(self.page.get_by_test_id("issue-card-WEB-1")).to_have_count(0)
        expect(self.page.get_by_test_id("project-title")).to_be_focused()
        self.page.get_by_test_id("open-issue-WEB-2").click()
        self.page.get_by_test_id("editor-delete").click()
        self.page.get_by_test_id("confirm-delete").click()
        expect(self.page.get_by_test_id("issue-card-WEB-2")).to_have_count(0)

    def test_keyboard_confirms_and_cancels_a_delete(self):
        """The delete alert's Cancel and Delete are buttons that Enter and Space press, with focus starting on Cancel."""
        self.open()
        card = self.page.get_by_test_id("open-issue-WEB-1")
        card.press("Shift+F10")
        self.menu_item("Delete Issue").press("Enter")
        dialog = self.page.get_by_role("alertdialog")
        cancel, remove = dialog.get_by_role("button", name="Cancel"), dialog.get_by_role("button", name="Delete")
        expect(cancel).to_be_focused()
        expect(self.page.get_by_test_id("workspace")).to_have_attribute("inert", "")
        self.page.keyboard.press("Shift+Tab")
        expect(remove).to_be_focused()
        self.page.keyboard.press("Tab")
        expect(cancel).to_be_focused()
        self.page.keyboard.press("Space")
        expect(dialog).to_have_count(0)
        expect(card).to_be_focused()
        card.press("Shift+F10")
        self.menu_item("Delete Issue").press("Enter")
        expect(cancel).to_be_focused()
        self.page.keyboard.press("Tab")
        expect(remove).to_be_focused()
        self.page.keyboard.press("Enter")
        expect(self.page.get_by_test_id("issue-card-WEB-1")).to_have_count(0)
        self.assertNotIn(1, self.workspace.issues)

    def test_undo_and_announcements_from_the_keyboard(self):
        """Each result is written into one live region that stays in the page, so it is announced; the toast's Undo is
        a button that Enter presses."""
        self.open()
        announcer = self.page.get_by_test_id("announcer")
        expect(announcer).to_have_attribute("role", "status")
        expect(announcer).to_have_text("")
        expect(self.page.get_by_test_id("toast")).to_have_count(0)
        self.page.get_by_test_id("open-issue-WEB-1").press("Shift+F10")
        self.menu_item("Move to In Progress").press("Enter")
        expect(self.lane("doing").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        expect(announcer).to_have_text("Moved to In Progress")
        expect(self.page.get_by_test_id("toast")).not_to_have_attribute("role", "status")
        undo = self.page.get_by_test_id("undo-move")
        expect(undo).to_have_role("button")
        undo.focus()
        self.page.keyboard.press("Enter")
        expect(self.lane("todo").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        self.assertEqual("todo", self.workspace.issues[1]["status"])
        expect(announcer).to_have_text("Moved to To Do")

    def test_enter_submits_a_form_only_when_it_can_be_saved(self):
        """Enter in a field submits the sheet's form as Add does, and does nothing while Add is unavailable."""
        self.open()
        self.page.get_by_test_id("new-project").click()
        name, key = self.field("Name"), self.field("Key")
        name.fill("Field Study")
        key.fill("FST")
        key.press("Enter")
        expect(self.page.get_by_test_id("project-title")).to_contain_text("Field Study")
        self.assertIn("FST", [project["key"] for project in self.workspace.projects.values()])
        self.page.get_by_test_id("wide-add").click()
        title = self.page.get_by_test_id("field-title")
        expect(title).to_be_focused()
        expect(self.page.get_by_test_id("editor-save")).to_have_class(re.compile(r"\bdisabled\b"))
        count = len(self.workspace.issues)
        title.press("Enter")
        expect(self.page.get_by_test_id("editor")).to_be_visible()
        self.assertEqual(count, len(self.workspace.issues))
        title.fill("Survey the site")
        title.press("Enter")
        expect(self.page.get_by_test_id("issue-card-FST-1")).to_be_visible()

    def test_keyboard_focus_is_visible(self):
        """Framework7 removes the outline from links: cards, rows, bar items and the view selector draw the accent
        ring inside their box, where a card's rounded clip cannot cut it off."""
        for width, theme in ((1032, "light"), (402, "dark")):
            with self.subTest(width=width, theme=theme):
                self.open(width, 874, theme)
                expect(self.page.get_by_test_id("project-title")).to_have_text("Website")
                controls = ["open-issue-WEB-1", "project-view-board"]
                controls += ["project-WEB"] if width >= 900 else ["sidebar-toggle", "compact-add"]
                self.page.keyboard.press("Tab")  # a key press first, so script focus counts as keyboard focus
                for test_id in controls:
                    control = self.page.get_by_test_id(test_id)
                    control.focus()
                    self.assertTrue(control.evaluate("element => element.matches(':focus-visible')"), test_id)
                    # Framework7's buttons transition every property, so the ring grows in over 100 ms.
                    expect(control).to_have_css("outline-style", "solid")
                    expect(control).to_have_css("outline-width", "2px")
                    expect(control).to_have_css("outline-offset", "-2px")
                self.capture(f"focus-{width}-{theme}")

    def test_mount_without_trailing_slash_loads_packaged_modules(self):
        self.page.goto(self.url)
        expect(self.page.get_by_test_id("project-title")).to_contain_text("Website")
        expect(self.page.get_by_test_id("project-board")).to_be_visible()

    def test_page_markdown_contains_long_code_without_page_overflow(self):
        code = "const path = " + "long" * 80
        self.workspace.pages[1]["body"] = f"## Scope\n\n```js\n{code}\n```"
        self.open(360, 420)
        self.tab("Pages")
        self.row("Design brief").tap()
        expect(self.page.get_by_role("heading", name="Scope", exact=True)).to_be_visible()
        block = self.page.locator("pre").filter(visible=True)
        expect(block).to_contain_text(code)
        width, client = block.evaluate("(block) => [block.scrollWidth, block.clientWidth]")
        self.assertGreater(width, client)
        self.no_overflow()

    def test_long_parent_title_leaves_the_reader_actions_in_the_bar(self):
        parent = "Release " + "checklist" * 11 + " for spring 1"
        self.assertEqual(120, len(parent))
        self.workspace.pages[1]["title"] = parent
        self.workspace.pages[2] = self.workspace.page(2, 1, "Open questions", parent_id=1)
        self.open(360, 740)
        self.tab("Pages")
        self.row("Open questions").tap()
        bar = self.page.locator(".popup .navbar-inner").filter(visible=True).bounding_box()
        for test_id in ("reader-back", "edit-page", "page-actions"):
            box = self.page.get_by_test_id(test_id).bounding_box()
            self.assertGreaterEqual(box["x"], bar["x"], test_id)
            self.assertLessEqual(box["x"] + box["width"], bar["x"] + bar["width"] + 0.5, test_id)
        back = self.page.get_by_test_id("reader-back")
        self.assertGreaterEqual(back.bounding_box()["width"], 44)
        label = back.locator("span")
        expect(label).to_have_text(parent)
        self.assertGreater(*label.evaluate("(label) => [label.scrollWidth, label.clientWidth]"))
        expect(self.page.locator("#editor-title")).to_be_visible()
        self.no_overflow()
        self.page.get_by_test_id("edit-page").tap()
        expect(self.field("Title")).to_have_value("Open questions")

    def test_dirty_editor_can_keep_or_discard_changes(self):
        self.open(402, 874)
        draft = self.edit_brief()
        draft.fill("Keep me until I choose")
        expect(self.page.get_by_test_id("workspace")).to_have_attribute("inert", "")
        editor = self.page.get_by_test_id("editor")
        for direction in ("Tab", "Shift+Tab"):
            for _ in range(8):
                self.page.keyboard.press(direction)
                self.assertTrue(editor.evaluate("el => el.contains(document.activeElement)"))
        self.button("Cancel").tap()
        self.menu_item("Keep Editing").tap()
        expect(draft).to_have_value("Keep me until I choose")
        self.button("Cancel").tap()
        self.menu_item("Discard Changes").tap()
        expect(draft).to_have_count(0)
        expect(self.page.get_by_test_id("page-body")).to_have_text("The first draft")

    def test_compact_keyboard_opens_project_and_touch_switches_views(self):
        self.open(360, 420)
        self.button("Project list").press("Enter")
        self.page.get_by_test_id("project-STU").press("Enter")
        expect(self.page.get_by_test_id("project-title")).to_contain_text("Studio")
        self.page.get_by_test_id("project-view-board").press("ArrowRight")
        expect(self.page.get_by_test_id("project-view-issues")).to_be_focused()
        expect(self.page.get_by_text("No Issues", exact=True)).to_be_visible()
        self.tab("Pages")
        expect(self.page.get_by_text("No Pages", exact=True)).to_be_visible()
        self.no_overflow()
        self.page.set_viewport_size({"width": 402, "height": 874})
        for view in ("Issues", "Pages"):
            self.tab(view)
            empty = self.page.locator(".pj-listing .nc-empty")
            expect(empty.get_by_role("button")).to_have_count(0)
            box = empty.bounding_box()
            bottom = self.page.locator(".pj-main .toolbar-bottom").bounding_box()["y"]
            self.assertAlmostEqual(box["y"] + box["height"], bottom, delta=2)
            self.assert_lower_right("compact-add")

    def test_project_key_refusal_then_create_and_delete(self):
        self.open()
        expect(self.page.get_by_test_id("project-title")).to_have_text("Website")
        self.page.get_by_test_id("new-project").tap()
        name, key = self.field("Name"), self.field("Key")
        name.fill("Field Study")
        self.button("Cancel").tap()
        self.menu_item("Keep Editing").tap()
        expect(name).to_have_value("Field Study")
        key.fill("WEB")
        self.button("Add").press("Enter")
        expect(self.page.get_by_text("That project key is already used.")).to_be_visible()
        expect(name).to_have_value("Field Study")
        key.fill("FST")
        self.button("Add").press("Enter")
        expect(self.page.get_by_test_id("project-title")).to_contain_text("Field Study")
        # Story 003 without a More button: the project's own row opens its menu (here from the keyboard).
        expect(self.page.get_by_test_id("project-menu")).to_have_count(0)
        self.page.get_by_test_id("project-FST").press("Shift+F10")
        expect(self.page.get_by_role("dialog", name="Project actions")).to_be_visible()
        self.menu_item("Delete Project").tap()
        expect(self.page.get_by_text(re.compile("issues and .*pages are deleted"))).to_be_visible()
        self.button(re.compile(r"^(OK|Delete)$", re.I)).tap()
        expect(self.page.get_by_test_id("project-title")).to_contain_text("Website")
        expect(self.page.get_by_test_id("project-FST")).to_have_count(0)

    def test_touch_move_undo_and_reload(self):
        """Story 006 without an actions button: a long press on the card opens its menu, and so does Shift+F10."""
        self.open(402, 874)
        self.long_press(self.page.get_by_test_id("open-issue-WEB-1"))
        expect(self.page.get_by_role("dialog", name="WEB-1 actions")).to_be_visible()
        expect(self.page.get_by_test_id("editor")).to_be_hidden()
        self.assertEqual("todo", self.workspace.issues[1]["status"])
        self.menu_item("Move to In Progress").tap()
        moved = self.lane("doing").get_by_test_id("issue-card-WEB-1")
        expect(moved).to_be_visible()
        expect(self.page.get_by_role("status").filter(has_text="Moved to In Progress")).to_be_visible()
        self.button("Undo").tap()
        expect(self.lane("todo").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        self.page.get_by_test_id("open-issue-WEB-1").press("Shift+F10")
        expect(self.page.get_by_role("dialog", name="WEB-1 actions")).to_be_visible()
        expect(self.menu_item("Move to In Progress")).to_be_focused()
        self.page.keyboard.press("ArrowDown")
        expect(self.menu_item("Move to Done")).to_be_focused()
        self.page.keyboard.press("Enter")
        expect(self.lane("done").get_by_test_id("issue-card-WEB-1")).to_be_visible()
        self.page.reload()
        self.tab("Issues")
        expect(self.row("Refine navigation")).to_contain_text("Done")

    def test_issue_create_edit_and_key_is_never_reused(self):
        self.open()
        def add():
            self.button("Add issue").first.tap()
        add()
        self.field("Title").fill("Check mobile navigation")
        self.button("Add").tap()
        expect(self.lane("todo").get_by_test_id("issue-card-WEB-4")).to_contain_text("Check mobile navigation")
        self.tab("Issues")
        self.row("Check mobile navigation").tap()
        self.field("Title").fill("Check keyboard navigation")
        self.field("Description").fill("Walk through the keyboard changes.")
        self.button("Save").tap()
        self.row("Check keyboard navigation").tap()
        expect(self.field("Description")).to_have_value("Walk through the keyboard changes.")
        self.button("Delete").tap()
        expect(self.page.get_by_text(re.compile(r"Delete .*Check keyboard navigation"))).to_be_visible()
        self.button(re.compile(r"^(OK|Delete)$", re.I)).last.tap()
        expect(self.row("Check keyboard navigation")).to_have_count(0)
        add()
        self.field("Title").fill("Check remaining work")
        self.button("Add").tap()
        expect(self.row("Check remaining work")).to_contain_text("WEB-5")

    def test_subpage_and_cascade(self):
        self.open()
        self.tab("Pages")
        self.row("Design brief").tap()
        self.button("New Page Under It").tap()
        self.field("Title").fill("Open questions")
        self.button("Add").tap()
        self.field("Text").fill("Confirm the release order.")
        self.button("Save").tap()
        self.page.get_by_test_id("reader-back").tap()
        self.page.get_by_test_id("reader-back").tap()
        expect(self.row("Design brief")).to_contain_text(re.compile("1 subpage"))
        expect(self.row("Open questions")).to_contain_text("Confirm the release order.")
        self.page.reload()
        self.tab("Pages")
        self.row("Open questions").tap()
        expect(self.page.get_by_test_id("page-body")).to_have_text("Confirm the release order.")
        self.page.get_by_test_id("reader-back").tap()
        self.button("Page actions").tap()
        self.menu_item("Delete Page").tap()
        expect(self.page.get_by_text(re.compile("pages under it are deleted"))).to_be_visible()
        self.button(re.compile(r"^(OK|Delete)$", re.I)).last.tap()
        expect(self.page.get_by_text("No Pages", exact=True)).to_be_visible()

    def test_failed_page_save_preserves_long_draft_and_retry_persists(self):
        self.open(360, 420)
        draft = self.edit_brief()
        text = "unbroken" * 200
        draft.fill(text)
        self.workspace.refuse_save = True
        self.button("Save").tap()
        expect(self.page.get_by_text("Save unavailable. Your draft is still here.")).to_be_visible()
        expect(draft).to_have_value(text)
        self.no_overflow()
        width, client = draft.evaluate("(field) => [field.scrollWidth, field.clientWidth]")
        self.assertLessEqual(width, client + 1)
        viewport = self.page.locator('meta[name="viewport"]').get_attribute("content")
        self.assertNotRegex(viewport, r"user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b")
        self.workspace.refuse_save = False
        self.button("Save").tap()
        expect(draft).to_have_count(0)
        self.page.reload()
        self.tab("Pages")
        self.row("Design brief").tap()
        expect(self.page.get_by_test_id("page-body")).to_have_text(text)

    def test_agent_conflict_keeps_local_text_until_explicit_save(self):
        self.open()
        draft = self.edit_brief()
        draft.fill("My draft")
        self.workspace.pages[1].update(body="Agent draft", revision=2)
        expect(self.page.get_by_text(re.compile("changed elsewhere"))).to_be_visible(timeout=8500)
        expect(draft).to_have_value("My draft")
        self.button("Save").tap()
        expect(self.page.get_by_test_id("page-body")).to_have_text("My draft")

    def test_agent_write_during_save_requires_a_second_save(self):
        self.open()
        draft = self.edit_brief()
        draft.fill("My draft")
        self.workspace.concurrent_body = "Agent draft"
        self.button("Save").tap()
        expect(self.page.get_by_text(re.compile("Review this draft"))).to_be_visible()
        expect(draft).to_have_value("My draft")
        self.assertEqual(self.workspace.pages[1]["body"], "Agent draft")
        self.button("Save").tap()
        expect(self.page.get_by_test_id("page-body")).to_have_text("My draft")

    def test_retry_failed_workspace_load(self):
        self.workspace.refuse_load = True
        self.open(360, 420)
        expect(self.page.get_by_text("Workspace unavailable.")).to_be_visible()
        retry = self.button("Try Again")
        expect(retry).to_have_count(1)
        self.workspace.refuse_load = False
        retry.tap()
        expect(self.page.get_by_test_id("project-title")).to_contain_text("Website")
        expect(retry).to_have_count(0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--browser-executable", type=Path)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("tests", nargs="*")
    options = parser.parse_args()
    if options.screenshots:
        options.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = getattr(playwright, options.browser).launch(executable_path=options.browser_executable)
        test_names = [f"ProjectsBrowser.{name}" if name.startswith("test_") else name
                      for name in options.tests]
        unittest.main(argv=[__file__, "-v", *test_names])
