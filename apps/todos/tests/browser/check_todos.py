"""Exercise the packaged Todos UI in a browser. See README.md in this directory."""

import argparse
from datetime import datetime, timezone
from pathlib import Path
import re
import sys
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from board import Board, DEPOSIT, NOTES, REVIEW, TODAY, item, serve


DEVICE = {"desktop": (1280, 900), "ipad-13": (1032, 1376), "ipad-11": (834, 1210), "iphone": (402, 874),
          "minimum": (360, 420), "below-minimum": (340, 400)}


class BrowserChecks(unittest.TestCase):
    def setUp(self):
        self.board = Board()
        self.url = self.enterContext(serve(public_dir, self.board))
        self.context = browser.new_context(timezone_id="UTC", locale="en-US", reduced_motion="reduce",
                                           has_touch=touch)
        self.addCleanup(self.context.close)
        self.page = self.context.new_page()
        self.page.clock.set_fixed_time(datetime(2026, 12, 3, 12, tzinfo=timezone.utc))
        self.page.set_default_timeout(3500)
        self.external = []
        self.errors = []
        origin = re.escape(f"http://{urlsplit(self.url).netloc}/")
        self.context.route(re.compile(rf"^(?!{origin})https?://"), self.reject_external)
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        # Refused API calls are part of the checks; responses are checked below.
        self.page.on("console", lambda message: self.errors.append(message.text)
                     if message.type == "error" and not message.text.startswith("Failed to load resource") else None)
        self.page.on("response", lambda response: self.errors.append(f"{response.status} {response.url}")
                     if response.status >= 400 and "/api/" not in response.url else None)

    def tearDown(self):
        self.assertEqual(self.external, [], "The packaged UI requested external assets")
        self.assertEqual(self.errors, [], "The browser reported a script or asset error")

    def reject_external(self, route):
        self.external.append(route.request.url)
        route.abort()

    def open(self, device="ipad-13", theme="light"):
        self.resize(device)
        self.page.emulate_media(color_scheme=theme)
        self.page.goto(self.url)

    def test_slashless_mount_loads_packaged_assets(self):
        self.resize("ipad-13")
        query_and_fragment = "?from=mount-check#board-title"
        served_assets = set()
        request_paths = []
        self.page.on("request", lambda request: request_paths.append(urlsplit(request.url).path))
        self.page.on("response", lambda response: served_assets.add(response.url) if response.ok else None)
        with self.page.expect_response(lambda response: response.url == self.url + "api/board" and response.ok):
            response = self.page.goto(self.url.rstrip("/") + query_and_fragment)
        self.assertTrue(response.ok)
        expect(self.page).to_have_url(self.url + query_and_fragment)
        expect(self.page.get_by_test_id("todos-open-2")).to_be_visible()
        assets = {urlsplit(url).path.rsplit("/", 1)[-1] for url in served_assets if "/assets/" in url}
        self.assertTrue(any(name.endswith(".js") for name in assets) and any(name.endswith(".css") for name in assets), served_assets)
        mount = urlsplit(self.url).path
        self.assertEqual(request_paths[0], mount.rstrip("/"))
        self.assertTrue(all(path.startswith(mount) for path in request_paths[1:]), request_paths)

    def resize(self, device):
        width, height = DEVICE[device]
        self.page.set_viewport_size(dict(width=width, height=height))

    def button(self, name):
        return self.page.get_by_role("button", name=name, exact=isinstance(name, str))

    def textbox(self, name):
        return self.page.get_by_role("textbox", name=name, exact=True)

    def row(self, title):
        return self.button(re.compile("^" + re.escape(title)))

    def menu_item(self, name):
        return self.page.get_by_role("menuitem", name=name, exact=True)

    def checkbox(self, title, done=False):
        return self.page.get_by_role("checkbox", name=("Restore " if done else "Complete ") + title)

    def scope(self, name):
        return self.button(re.compile(r"^(?:\d+\s+)?" + re.escape(name) + r"(?:\s+\d+)?$"))

    def activate(self, control):
        if touch:
            control.tap()
        else:
            control.click()

    def board_request(self, method, route, **fields):
        return self.page.expect_response(lambda r: r.url == self.url + "api/" + route
                                         and r.request.method == method and r.ok and
                                         all(r.request.post_data_json.get(key) == value for key, value in fields.items()))

    def capture(self, name):
        if screenshots:
            self.page.mouse.move(0, 0)
            self.page.evaluate("document.fonts.ready")
            self.page.screenshot(path=screenshots / (name + ".png"), animations="disabled")

    def assert_no_overflow(self):
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), self.page.viewport_size["width"])

    def settled_focus(self, timeout=3000):
        # The layout settles over a frame or two after a resize: the same visible control holds focus for 300 ms.
        held, last = 0, None
        for _ in range(timeout // 50):
            current = self.page.evaluate("""() => {
                const element = document.activeElement;
                if (!element || element === document.body) return null;
                const rect = element.getBoundingClientRect();
                const shown = rect.width > 0 && rect.height > 0 && !element.closest('[hidden], [inert]')
                    && getComputedStyle(element).visibility !== 'hidden';
                return shown ? element.id || element.dataset.testid || element.outerHTML.slice(0, 80) : null;
            }""")
            held = held + 1 if current and current == last else 0
            last = current
            if held >= 6:
                return current
            self.page.wait_for_timeout(50)
        self.fail(f"no visible control kept focus at {self.page.viewport_size}: {last}")

    def test_focus_survives_resizing_across_layouts(self):
        self.open("desktop")
        row = self.page.get_by_test_id("todos-open-2")
        expect(row).to_be_visible()
        row.focus()
        for device in ("ipad-13", "ipad-11"):
            self.resize(device)
            self.settled_focus()
            # While the todo is still shown it keeps focus, so keyboard navigation resumes there.
            expect(row).to_be_focused()
        for device in ("iphone", "ipad-11", "ipad-13", "desktop"):
            with self.subTest(device=device):
                self.resize(device)
                self.settled_focus()
                # The board stays in view on the phone too (no todo was opened), so the row keeps focus.
                expect(row).to_be_focused()
        before = self.settled_focus()
        self.page.keyboard.press("Tab")
        self.assertNotEqual(self.settled_focus(), before, "Tab did not move focus on after the resizes")

    def test_loading_draws_skeletons(self):
        held, holding = [], [True]
        self.page.route(re.compile(r"/api/board$"), lambda route: held.append(route) if holding[0] else route.continue_())
        self.open("ipad-13")
        skeleton = self.page.get_by_test_id("todos-loading")
        expect(skeleton).to_be_visible()
        expect(skeleton).to_have_attribute("aria-busy", "true")
        placeholders = self.page.get_by_test_id("todos-loading-row")
        expect(placeholders).to_have_count(3)
        expect(self.page.get_by_test_id("todos-loading-status")).to_have_text("Loading")
        expect(self.page.get_by_test_id("todos-lists-loading-row")).to_have_count(3)
        # The placeholders take the boxes of Today's rows (a list name and a due day each), so nothing moves on arrival.
        tops = [placeholders.nth(index).bounding_box()["y"] for index in range(3)]
        self.capture("loading")
        holding[0] = False
        for route in held:
            route.continue_()
        expect(self.row(REVIEW)).to_be_visible()
        rows = [self.page.get_by_test_id(f"todos-row-{index}").bounding_box()["y"] for index in (1, 2)]
        self.assertLessEqual(abs(rows[0] - tops[0]), 1, (rows, tops))
        self.assertLessEqual(abs(rows[1] - tops[1]), 6, (rows, tops))
        expect(skeleton).to_have_count(0)
        expect(self.page.get_by_test_id("todos-lists-loading")).to_have_count(0)
        expect(self.page.get_by_test_id("todos-loading-status")).to_have_text("")

    def test_loading_placeholders_go_when_the_first_read_fails(self):
        self.page.route(re.compile(r"/api/board$"), lambda route: route.fulfill(status=503, body="{}"))
        self.open("iphone")
        expect(self.page.get_by_text("Todos Didn’t Load")).to_be_visible()
        for testid in ("todos-loading", "todos-lists-loading"):
            expect(self.page.get_by_test_id(testid)).to_have_count(0)
        expect(self.page.get_by_test_id("todos-loading-status")).to_have_text("")

    def test_appearances_and_panes(self):
        for device, (width, height) in DEVICE.items():
            for theme in ("light", "dark"):
                with self.subTest(device=device, theme=theme):
                    self.open(device, theme)
                    expect(self.row(REVIEW)).to_be_visible()
                    check = self.checkbox(DEPOSIT).bounding_box()
                    self.assertGreaterEqual(min(check["width"], check["height"]), 44)
                    composer = self.textbox("New todo").bounding_box()
                    self.assertGreater(composer["y"], height * .80)
                    add = self.page.get_by_test_id("todos-add").bounding_box()
                    self.assertGreaterEqual(composer["height"], 44)
                    self.assertAlmostEqual(composer["y"], add["y"], delta=2)
                    self.assertLess(composer["x"] + composer["width"], add["x"])
                    sidebar_control = self.scope("Scheduled")
                    expect(sidebar_control).to_have_count(1 if width >= 900 else 0)
                    if width < 900:
                        expect(self.button("Lists")).to_be_visible()
                    if width >= 700:
                        self.row(REVIEW).click()
                        expect(self.row(REVIEW)).to_have_attribute("aria-current", "true")
                        editor = self.textbox("Title")
                        expect(editor).to_have_value(REVIEW)
                        expect(self.textbox("Notes")).to_have_value(NOTES)
                        self.assertLess(check["x"] + check["width"], editor.bounding_box()["x"])
                        if width >= 900:
                            box = sidebar_control.bounding_box()
                            self.assertLessEqual(box["x"] + box["width"], check["x"])
                    else:
                        expect(self.textbox("Title")).to_have_count(0)
                    self.assert_no_overflow()
                    self.capture(device + "-" + theme)

    def test_reference_pane_and_completion_geometry(self):
        for name, width, height in (
            ("desktop", 1280, 900), ("ipad", 1032, 1352),
            ("tablet", 834, 1210), ("iphone", 402, 815), ("landscape", 874, 402),
        ):
            for theme in ("light", "dark"):
                with self.subTest(name=name, theme=theme):
                    self.page.set_viewport_size(dict(width=width, height=height))
                    self.page.emulate_media(color_scheme=theme)
                    self.page.goto(self.url)
                    control = self.page.get_by_test_id("todos-completion-1")
                    expect(control).to_be_visible()
                    target = control.bounding_box()
                    ring = self.page.get_by_test_id("todos-completion-mark-1").bounding_box()
                    self.assertEqual((target["width"], target["height"]), (44, 44))
                    for axis, side in (("x", "width"), ("y", "height")):
                        self.assertAlmostEqual(
                            target[axis] + target[side] / 2,
                            ring[axis] + ring[side] / 2,
                            delta=1,
                        )
                    if width < 900:
                        toggle = self.page.get_by_test_id("todos-show-lists")
                        icon = toggle.locator(".icon")
                        target = toggle.bounding_box()
                        glyph = icon.bounding_box()
                        self.assertAlmostEqual(target["width"], 44, delta=1)
                        self.assertAlmostEqual(target["height"], 44, delta=1)
                        for axis, side in (("x", "width"), ("y", "height")):
                            self.assertAlmostEqual(
                                target[axis] + target[side] / 2,
                                glyph[axis] + glyph[side] / 2,
                                delta=2,
                            )
                    if width >= 700:
                        self.activate(self.page.get_by_test_id("todos-open-2"))
                        expect(self.textbox("Title")).to_have_value(REVIEW)
                    if name == "ipad":
                        library = self.page.get_by_test_id("todos-library").bounding_box()
                        board = self.page.get_by_test_id("todos-list").bounding_box()
                        self.assertAlmostEqual(library["width"], 270, delta=1)
                        self.assertAlmostEqual(board["width"], 390, delta=1)
                        # The card's Lists and Today panes share the plain surface beside the grouped Todo pane,
                        # and the smart lists sit on the canvas fill.
                        surface = lambda test_id: self.page.get_by_test_id(test_id).evaluate("e => getComputedStyle(e).backgroundColor")
                        self.assertEqual(surface("todos-library"), surface("todos-list"))
                        self.assertNotEqual(surface("todos-workspace"), surface("todos-list"))
                        tile = self.scope("Scheduled").evaluate("e => getComputedStyle(e).backgroundColor")
                        self.assertEqual(tile, surface("todos-workspace"))
                    elif name == "tablet":
                        # The card's 390 of 1032, scaled to the window (product owner, 13 December).
                        board = self.page.get_by_test_id("todos-list").bounding_box()
                        self.assertAlmostEqual(board["width"], width * 390 / 1032, delta=1)
                    self.assert_no_overflow()
                    self.capture(f"reference-{name}-{theme}")

    def test_keyboard_focus_follows_lists_across_breakpoint(self):
        self.open("ipad-11")
        expect(self.page.get_by_test_id("todos-open-2")).to_be_visible()
        opener = self.page.get_by_test_id("todos-show-lists")
        back = self.page.get_by_test_id("todos-library-back")
        heading = self.page.get_by_test_id("todos-library").get_by_role("heading", name="Lists", exact=True)

        opener.press("Enter")
        expect(heading).to_be_focused()
        back.press("Enter")
        expect(opener).to_be_focused()

        self.resize("ipad-13")
        expect(heading).to_be_focused()
        self.resize("ipad-11")
        expect(opener).to_be_focused()

        detail = self.page.get_by_test_id("todos-detail").get_by_role("heading", level=2)
        back = self.page.get_by_test_id("todos-detail-back")
        for destination in ("ipad-11", "ipad-13"):
            self.open("iphone")
            self.row(REVIEW).press("Enter")
            expect(detail).to_be_focused()
            back.focus()
            self.resize(destination)
            expect(detail).to_be_focused()

    def test_tab_order_follows_each_pane_top_to_bottom(self):
        self.open("ipad-13")
        expect(self.page.get_by_test_id("todos-open-2")).to_be_visible()
        # The board: its rows, then the composer at its foot
        self.page.locator(".td-todos").locator("a, button").last.focus()
        self.page.keyboard.press("Tab")
        expect(self.textbox("New todo")).to_be_focused()
        # Lists: the smart lists and My Lists, then New List at its foot
        self.page.locator(".td-my-lists").locator("a").last.focus()
        self.page.keyboard.press("Tab")
        expect(self.page.get_by_test_id("todos-new-list")).to_be_focused()

    def test_only_the_phone_draws_collapsed_copies_of_the_pane_headings(self):
        self.open("iphone")
        bar = self.page.locator(".td-board .navbar-inner")
        heading = bar.locator("#board-title")
        expect(heading).to_be_visible()
        expect(bar.locator(':scope > .title > [aria-hidden="true"]')).to_have_text(heading.inner_text())
        self.resize("ipad-13")
        expect(bar.locator(":scope > .title")).to_have_count(0)
        expect(heading).to_be_visible()
        # Lists on the phone: the bar's copy holds all of its title text and is hidden from assistive technology
        self.resize("iphone")
        self.button("Lists").click()
        lists_bar = self.page.locator(".td-lists .navbar-inner")
        expect(lists_bar.locator("#lists-title")).to_be_visible()
        expect(lists_bar.locator(":scope > .title")).to_have_text("Lists")
        expect(lists_bar.locator(':scope > .title > [aria-hidden="true"]')).to_have_text("Lists")

    def test_layout_breakpoints(self):
        self.open()
        self.row(REVIEW).click()
        for width in (900, 899, 700, 699, 900):
            self.page.set_viewport_size(dict(width=width, height=800))
            with self.subTest(width=width):
                expect(self.scope("Scheduled")).to_have_count(int(width >= 900))
                expect(self.textbox("Title")).to_have_value(REVIEW)
                expect(self.textbox("New todo")).to_have_count(int(width >= 700))
                self.assert_no_overflow()

    def test_smart_list_and_flag_symbols_render(self):
        """Each glyph is a Framework7 Icons ligature drawn from the bundled font, in its tint for the appearance."""
        tints = {"light": {"Today": "rgb(0, 122, 255)", "Scheduled": "rgb(255, 59, 48)", "All": "rgb(88, 86, 214)",
                           "Flagged": "rgb(255, 149, 0)", "Completed": "rgb(52, 199, 89)"},
                 "dark": {"Today": "rgb(10, 132, 255)", "Scheduled": "rgb(255, 69, 58)", "All": "rgb(94, 92, 230)",
                          "Flagged": "rgb(255, 159, 10)", "Completed": "rgb(48, 209, 88)"}}
        glyph = """icon => {
            const style = getComputedStyle(icon);
            const box = icon.getBoundingClientRect();
            return { color: style.color, font: style.fontFamily, square: box.width <= parseFloat(style.fontSize) * 1.5,
                     loaded: document.fonts.check(`${style.fontSize} "Framework7 Icons"`) };
        }"""
        for theme in ("light", "dark"):
            self.open(theme=theme)
            for name, tint in tints[theme].items():
                with self.subTest(theme=theme, symbol=name):
                    drawn = self.scope(name).locator(".icon").evaluate(glyph)
                    self.assertEqual(drawn["color"], tint)
                    self.assertIn("Framework7 Icons", drawn["font"])
                    # An unknown ligature would draw its name as a word, far wider than one glyph.
                    self.assertTrue(drawn["square"] and drawn["loaded"], drawn)
            flag = self.page.get_by_test_id("todos-row-1").locator(".td-flag").evaluate(glyph)
            self.assertEqual(flag["color"], tints[theme]["Flagged"], f"Flag ignored its {theme} appearance tint")
            self.assertTrue(flag["square"], flag)
            expect(self.page.get_by_test_id("todos-row-2").locator(".td-flag")).to_have_count(0)

    def test_compact_navigation_and_resize(self):
        self.open("iphone")
        self.activate(self.button("Lists"))
        self.activate(self.scope("Work"))
        composer = self.textbox("New todo")
        composer.fill("Still typing")
        self.row(REVIEW).press("Enter")
        expect(self.textbox("Title")).to_have_value(REVIEW)
        expect(composer).not_to_be_visible()
        self.resize("ipad-11")
        expect(composer).to_have_value("Still typing")
        expect(self.textbox("Title")).to_have_value(REVIEW)
        self.resize("minimum")
        self.activate(self.button("Back"))
        expect(composer).to_have_value("Still typing")
        self.resize("ipad-11")
        self.activate(self.button("Lists"))
        self.activate(self.scope("Home"))
        expect(self.row("Sort the toolbox")).to_be_visible()
        expect(self.textbox("Title")).not_to_be_visible()
        self.assert_no_overflow()

    def test_add_edit_complete_restore_delete_and_undo(self):
        self.open()
        composer = self.textbox("New todo")
        expect(self.button("Add todo")).to_be_disabled()
        composer.fill("Collect the keys")
        composer.press("Enter")
        self.row("Collect the keys").click()
        self.assertEqual(self.board.todos[-1]["due"], TODAY)
        self.textbox("Title").fill("Collect both keys")
        expect(self.row("Collect both keys")).to_be_visible()
        with self.board_request("PUT", "todos/6"):
            self.textbox("Notes").fill("Bring the receipt")
        self.activate(self.checkbox("Collect both keys"))
        expect(self.textbox("Notes")).not_to_be_visible()
        self.scope("Completed").click()
        self.checkbox("Collect both keys", done=True).press("Space")
        self.scope("Today").click()
        self.row("Collect both keys").click()
        expect(self.textbox("Notes")).to_have_value("Bring the receipt")
        self.button("Delete Todo").click()
        expect(self.row("Collect both keys")).not_to_be_visible()
        expect(self.page.get_by_role("status").filter(has=self.button("Undo Delete"))).to_contain_text("Todo deleted")
        self.button("Undo Delete").press("Enter")
        expect(self.page.get_by_role("status").filter(has_text="Deletion undone")).to_be_visible()
        self.row("Collect both keys").click()
        expect(self.textbox("Notes")).to_have_value("Bring the receipt")

    def test_last_row_clears_composer_with_undo(self):
        self.board.todos.extend(item(i, 2, f"Task {i}", due=TODAY) for i in range(6, 30))
        self.open("minimum")
        self.row(REVIEW).click()
        self.button("Delete Todo").click()
        expect(self.button("Undo Delete")).to_be_visible()
        board = self.page.get_by_test_id("todos-list")
        scroller = board.locator(".page-content")
        scroller.evaluate("el => el.scrollTop = el.scrollHeight")
        last = board.locator('[data-testid^="todos-open-"]').last
        expect(last).to_be_in_viewport(ratio=0.99)
        box = last.bounding_box()
        self.assertLessEqual(box["y"] + box["height"], board.locator("footer").bounding_box()["y"] + 1)

    def test_due_calendar_touch_targets_and_navigation(self):
        for width, height in ((360, 420), (402, 815), (1032, 1352)):
            with self.subTest(width=width):
                self.page.set_viewport_size(dict(width=width, height=height))
                self.page.goto(self.url)
                self.activate(self.page.get_by_test_id("todos-open-2"))
                self.activate(self.page.get_by_test_id("todos-edit-due"))
                calendar = self.page.get_by_test_id("todos-due-calendar")
                month = calendar.locator(".current-month-value")
                prev_month = calendar.locator(".calendar-prev-month-button")
                next_month = calendar.locator(".calendar-next-month-button")
                current = calendar.locator(".calendar-month-current")
                days = current.locator(".calendar-day:not(.calendar-day-prev):not(.calendar-day-next)")
                expect(month).to_have_text(re.compile("^December( 2026)?$"))
                expect(days).to_have_count(31)
                expect(current.locator(".calendar-day-selected")).to_have_attribute("data-date", "2026-11-3")
                for control in [prev_month, next_month, *days.all()]:
                    box = control.bounding_box()
                    self.assertGreaterEqual(min(box["width"], box["height"]), 44, control)
                self.assertTrue(calendar.evaluate("element => element.scrollWidth <= element.clientWidth"))
                self.assertTrue(calendar.evaluate("""element => {
                    const sheet = element.closest(".popup");
                    return sheet.scrollWidth <= sheet.clientWidth;
                }"""))
                self.assert_no_overflow()
                month.scroll_into_view_if_needed()
                self.capture(f"calendar-{width}x{height}")

                self.activate(next_month)
                expect(month).to_have_text(re.compile("^January( 2027)?$"))
                self.activate(prev_month)
                expect(month).to_have_text(re.compile("^December( 2026)?$"))
                last_day = current.locator('.calendar-day[data-date="2026-11-31"]')
                last_day.scroll_into_view_if_needed()
                self.activate(last_day)
                expect(last_day).to_have_class(re.compile(r"\bcalendar-day-selected\b"))
                expect(self.page.get_by_test_id("todos-due-sheet")).to_contain_text("Due: Dec 31, 2026")
                # The keyboard reaches the days through one Tab stop on the chosen day; the arrows move it.
                last_day.focus()
                self.page.keyboard.press("ArrowLeft")
                self.page.keyboard.press("ArrowUp")
                expect(current.locator('.calendar-day[data-date="2026-11-23"]')).to_be_focused()
                self.page.keyboard.press("Enter")
                expect(self.page.get_by_role("button", name="Wednesday, December 23, 2026")).to_have_attribute("aria-pressed", "true")
                expect(self.page.get_by_test_id("todos-due-sheet")).to_contain_text("Due: Dec 23, 2026")
                self.activate(last_day)
                if width == 360:
                    self.capture(f"calendar-{width}x{height}-end")
                    # Save sits in the sheet's bar and stores the chosen day.
                    save = self.page.get_by_test_id("todos-due-save")
                    box = save.bounding_box()
                    self.assertGreaterEqual(box["height"], 34)
                    # Let the follow-up board read finish before the next viewport navigates away.
                    with self.board_request("GET", "board"), self.board_request("PUT", "todos/2", due="2026-12-31"):
                        self.activate(save)
                    expect(self.textbox("New todo")).to_be_visible()
                    self.assertEqual(self.board.todos[1]["due"], "2026-12-31")
                    self.board.todos[1]["due"] = TODAY

    def test_clear_date_leaves_no_day_chosen(self):
        self.open("ipad-13")
        calendar = self.page.get_by_test_id("todos-due-calendar").locator(".calendar-month-current")
        sheet = self.page.get_by_test_id("todos-due-sheet")
        self.row(REVIEW).click()
        self.page.get_by_test_id("todos-edit-due").click()
        expect(calendar.locator(".calendar-day-selected")).to_have_count(1)
        self.page.get_by_test_id("todos-due-clear").click()
        expect(sheet).to_contain_text("Due: None")
        expect(calendar.locator(".calendar-day-selected")).to_have_count(0)
        expect(calendar.locator('[aria-pressed="true"]')).to_have_count(0)
        # With no day chosen, the days' one Tab stop is today
        expect(calendar.locator('.calendar-day[tabindex="0"]')).to_have_attribute("data-date", "2026-11-3")
        self.page.get_by_test_id("todos-due-cancel").click()
        expect(sheet).to_be_hidden()
        # A todo without a due day opens Due Day with no day chosen
        self.scope("Home").click()
        self.row("Sort the toolbox").click()
        self.page.get_by_test_id("todos-edit-due").click()
        expect(sheet).to_contain_text("Due: None")
        expect(calendar.locator(".calendar-day-selected")).to_have_count(0)

    def test_edit_draft_flag_and_due_day(self):
        self.open("iphone")
        self.row(REVIEW).click()
        notes = self.textbox("Notes")
        self.board.fail = ("PUT", "todos/2")
        notes.fill("Keep the amended checklist")
        expect(self.button("Retry")).to_be_visible()
        expect(notes).to_have_value("Keep the amended checklist")
        self.assertEqual(self.board.todos[1]["notes"], NOTES)
        self.board.fail = None
        with self.board_request("GET", "board"):
            self.button("Retry").click()
        expect(notes).to_have_value("Keep the amended checklist")
        flag = self.page.get_by_role("switch", name="Flagged")
        with self.board_request("PUT", "todos/2", flagged=True):
            with self.board.hold_board_reads() as refresh_started:
                with self.board_request("PUT", "todos/2", notes="Finish the amended checklist"):
                    notes.fill("Finish the amended checklist")
                # If a follow-up read is issued, interact while it is still in flight.
                refresh_started.wait(1)
                flag.press("Space")
        self.assertTrue(self.board.todos[1]["flagged"])
        self.button(re.compile(r"^Due\b")).click()
        dialog = self.page.get_by_role("dialog")
        dialog.get_by_role("button", name="Tomorrow", exact=True).click()
        dialog.get_by_role("button", name="Save", exact=True).click()
        expect(self.textbox("New todo")).to_be_visible()
        expect(self.row(REVIEW)).not_to_be_visible()
        self.assertEqual(self.board.todos[1]["due"], "2026-12-04")
        self.button("Lists").click()
        self.scope("Flagged").click()
        self.row(REVIEW).click()
        expect(notes).to_have_value("Finish the amended checklist")
        expect(flag).to_be_checked()

    def test_delete_and_undo_preserve_the_last_typed_edit(self):
        self.open("iphone")
        self.row(REVIEW).click()
        self.textbox("Notes").fill("Include the contacts before rollout.")
        self.button("Delete Todo").click()
        self.button("Undo Delete").click()
        self.row(REVIEW).click()
        expect(self.textbox("Notes")).to_have_value("Include the contacts before rollout.")
        self.page.reload()
        self.row(REVIEW).click()
        expect(self.textbox("Notes")).to_have_value("Include the contacts before rollout.")

    def test_refused_pending_edit_preserves_todo_during_delete(self):
        self.open("iphone")
        self.row(REVIEW).click()
        self.board.fail = ("PUT", "todos/2")
        self.textbox("Notes").fill("Reschedule the review.")
        self.button("Delete Todo").click()
        expect(self.button("Retry")).to_be_visible()
        expect(self.textbox("Notes")).to_have_value("Reschedule the review.")
        self.assertTrue(any(t["title"] == REVIEW for t in self.board.todos))
        self.assertEqual(self.board.removed, {})
        self.board.fail = None
        with self.board_request("PUT", "todos/2", notes="Reschedule the review."):
            self.button("Retry").click()
        expect(self.button("Undo Delete")).not_to_be_visible()
        self.assertTrue(any(t["title"] == REVIEW for t in self.board.todos))

    def assert_modal_focus(self, dialog):
        expect(self.page.get_by_test_id("todos-workspace")).to_have_attribute("inert", "")
        for direction in ("Tab", "Shift+Tab"):
            for _ in range(5):
                self.page.keyboard.press(direction)
                self.assertTrue(dialog.evaluate("el => el.contains(document.activeElement)"), direction)

    def test_list_creation_and_named_deletion(self):
        self.open()
        self.button(re.compile("New List$")).click()
        name = self.textbox("List name")
        expect(self.button("Add")).to_be_disabled()
        add = self.page.get_by_test_id("todos-add-list")
        cancel = self.page.get_by_test_id("todos-new-list-cancel")
        expect(add).to_have_attribute("tabindex", "-1")
        cancel.press("Tab")
        expect(name).to_be_focused()
        name.press("Shift+Tab")
        expect(cancel).to_be_focused()
        self.assert_modal_focus(self.page.get_by_test_id("todos-new-list-sheet"))
        name.fill("work")
        expect(add).to_have_attribute("tabindex", "0")
        cancel.press("Tab")
        expect(add).to_be_focused()
        self.button("Add").click()
        expect(self.page.get_by_text("A list with this name already exists.")).to_be_visible()
        name.fill("Travel")
        self.button("Add").click()
        expect(self.scope("Travel")).to_be_visible()
        self.textbox("New todo").fill("Pack lunch")
        self.textbox("New todo").press("Enter")
        expect(self.row("Pack lunch")).to_be_visible()
        self.assertEqual(self.board.todos[-1]["list"], self.board.lists[-1]["id"])
        self.button("List actions").click()
        self.menu_item("Delete List").click()
        dialog = self.page.get_by_role("alertdialog")
        expect(dialog).to_contain_text("Travel")
        self.assert_modal_focus(dialog)
        expect(dialog.get_by_role("button", name="Cancel")).to_be_focused()
        dialog.get_by_role("button", name="Cancel").click()
        expect(dialog).to_have_count(0)
        expect(self.button("List actions")).to_be_focused()
        expect(self.row("Pack lunch")).to_be_visible()
        self.button("List actions").click()
        self.menu_item("Delete List").click()
        dialog.get_by_role("button", name="Delete", exact=True).click()
        expect(self.scope("Travel")).to_have_count(0)
        expect(self.row("Sort the toolbox")).to_be_visible()
        expect(self.row("Pack lunch")).to_have_count(0)

    def test_new_list_colour_menu_and_escape(self):
        self.open()
        opener = self.page.get_by_test_id("todos-new-list")
        opener.click()
        name = self.textbox("List name")
        expect(name).to_be_focused()
        colour = self.page.get_by_test_id("todos-list-colour")
        # The fourth list takes the rotation's fourth colour (decision 010).
        expect(colour).to_have_attribute("aria-label", "Colour, Yellow")
        colour.press("Enter")
        menu = self.page.get_by_role("dialog", name="Colour")
        expect(menu).to_be_visible()
        expect(self.page.get_by_role("menuitemradio", name="Yellow")).to_be_focused()
        expect(self.page.get_by_role("menuitemradio", name="Yellow")).to_have_attribute("aria-checked", "true")
        self.page.keyboard.press("ArrowDown")
        self.page.keyboard.press("Enter")
        expect(menu).to_have_count(0)
        expect(colour).to_have_attribute("aria-label", "Colour, Green")
        expect(colour).to_be_focused()
        # Escape closes the colour menu alone, then the sheet; focus returns to New List.
        colour.press("Enter")
        self.page.keyboard.press("Escape")
        expect(menu).to_have_count(0)
        expect(self.page.get_by_test_id("todos-new-list-sheet")).to_be_visible()
        name.fill("Garden")
        name.press("Enter")
        expect(self.scope("Garden")).to_be_visible()
        self.assertEqual(self.board.lists[-1], dict(id=4, name="Garden", colour="green"))
        expect(self.page.get_by_role("heading", name="Garden", level=1)).to_be_focused()
        opener.click()
        expect(self.textbox("List name")).to_be_focused()
        self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("todos-new-list-sheet")).to_have_count(0)
        expect(opener).to_be_focused()

    def test_rapid_dismissal_of_transient_controls(self):
        """The menu, the sheets and the alert dismissed or replaced while they open or close, with Framework7's
        transitions on: no late callback clears the next control's state or throws, and each opens again."""
        self.page.emulate_media(reduced_motion="no-preference")
        self.resize("ipad-13")
        self.page.goto(self.url)
        self.scope("Work").click()
        more = self.button("List actions")
        for _ in range(3):
            more.press("Enter")
            self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("todos-menu")).to_have_count(0)
        expect(more).to_be_focused()
        # The menu replaced by the alert before it has settled, and the alert dismissed as it opens.
        more.press("Enter")
        self.page.keyboard.press("Enter")
        expect(self.page.get_by_role("alertdialog")).to_be_visible()
        self.page.keyboard.press("Escape")
        more.press("Enter")
        expect(self.page.get_by_role("dialog", name="Work")).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(self.page.get_by_role("alertdialog")).to_have_count(0)
        expect(self.page.get_by_test_id("todos-menu")).to_have_count(0)
        # The sheet closed while it opens, then opened again while it closes, then switched to the other form.
        self.row(REVIEW).click()
        due = self.page.get_by_test_id("todos-edit-due")
        for _ in range(3):
            due.press("Enter")
            self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("todos-due-sheet")).to_have_count(0)
        due.press("Enter")
        self.page.keyboard.press("Escape")
        due.press("Enter")
        sheet = self.page.get_by_test_id("todos-due-sheet")
        expect(sheet).to_be_visible()
        sheet.get_by_role("button", name="Tomorrow", exact=True).click()
        expect(sheet).to_contain_text("Due: Tomorrow")
        self.page.keyboard.press("Escape")
        self.page.get_by_test_id("todos-new-list").click()
        expect(self.page.get_by_test_id("todos-new-list-sheet")).to_be_visible()
        expect(self.textbox("List name")).to_be_focused()
        self.page.keyboard.press("Escape")
        expect(self.page.get_by_test_id("todos-new-list-sheet")).to_have_count(0)
        self.page.wait_for_timeout(700)
        expect(self.page.locator(".popover-backdrop.backdrop-in, .popup-backdrop.backdrop-in, .dialog-backdrop.backdrop-in")).to_have_count(0)
        expect(self.page.locator(".popup, .popover, .dialog")).to_have_count(0)
        self.assertEqual(len(self.board.lists), 3)
        self.assertEqual(self.board.todos[1]["due"], TODAY)

    def test_first_list_on_minimum_screen(self):
        self.board.lists.clear()
        self.board.todos.clear()
        self.board.lists_created = 0
        self.open("minimum")
        expect(self.page.get_by_text("Add a list to keep todos in.")).to_be_visible()
        expect(self.textbox("New todo")).not_to_be_visible()
        self.button("New List").click()
        self.textbox("List name").fill("First list")
        self.button("Add").press("Enter")
        expect(self.textbox("New todo")).to_be_visible()
        expect(self.page.get_by_text("No Todos", exact=True)).to_be_visible()
        expect(self.button("List actions")).not_to_be_visible()
        self.assert_no_overflow()

    def test_retry_retains_draft_and_restores_connection(self):
        self.board.fail = ("GET", "board")
        self.open("iphone", "dark")
        expect(self.page.get_by_text("Todos Didn’t Load")).to_be_visible()
        self.board.fail = None
        self.button("Try Again").click()
        composer = self.textbox("New todo")
        composer.fill("Print the travel itinerary")
        self.board.fail = ("POST", "todos")
        composer.press("Enter")
        expect(self.button("Retry")).to_be_visible()
        expect(composer).to_have_value("Print the travel itinerary")
        self.capture("iphone-save-failure-dark")
        self.board.fail = None
        with self.board_request("GET", "board"):
            self.button("Retry").click()
        expect(composer).to_have_value("Print the travel itinerary")
        composer.press("Enter")
        expect(self.row("Print the travel itinerary")).to_be_visible()
        self.context.set_offline(True)
        self.board.todos.append(item(7, 2, "Added while offline", due=TODAY))
        with self.board_request("GET", "board"):
            self.context.set_offline(False)
        expect(self.row("Added while offline")).to_be_visible()
        self.row(REVIEW).click()
        expect(self.textbox("Title")).to_have_value(REVIEW)
        self.board.todos[1]["completed"] = 3
        expect(composer).to_be_visible(timeout=8000)
        expect(self.row(REVIEW)).not_to_be_visible()
        expect(self.textbox("Title")).not_to_be_visible()
        expect(self.page.get_by_role("heading", name="Today", exact=True)).to_be_focused()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--public-dir", type=Path, default=Path(__file__).resolve().parents[2] / "app/public")
    parser.add_argument("--screenshots", type=Path, help="write comparison PNGs to this directory")
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--touch", action="store_true", help="enable touch input in browser contexts")
    parser.add_argument("--browser-executable", type=Path, help="use a compatible installed browser executable")
    args, cases = parser.parse_known_args()
    public_dir = args.public_dir.resolve()
    screenshots = args.screenshots
    touch = args.touch
    if screenshots:
        screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright[args.browser].launch(executable_path=args.browser_executable)
        unittest.main(argv=[sys.argv[0], *cases], verbosity=2)
