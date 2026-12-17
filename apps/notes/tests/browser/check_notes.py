"""Notes acceptance checks in Chromium and WebKit against the assembled browser assets."""

import argparse
from pathlib import Path
import re
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright

from board import Board, LONG_BODY, LONG_TITLE, NOW, serve


DEVICES = {"ipad-13": (1032, 1376), "ipad-11": (834, 1210), "phone": (402, 874),
           "minimum": (360, 420)}


class BrowserChecks(unittest.TestCase):
    def setUp(self):
        self.board = Board()
        self.url = self.enterContext(serve(options.public_dir, self.board))
        context = browser.new_context(locale="en-US", timezone_id="UTC", has_touch=True,
                                      reduced_motion="reduce")
        self.addCleanup(context.close)
        self.page = context.new_page()
        self.page.clock.set_fixed_time(NOW)
        self.page.set_default_timeout(3500)
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("response", lambda response: self.errors.append(f"{response.status} {response.url}")
                     if response.status >= 400 and "/api/" not in response.url else None)
        origin = re.escape(f"http://{urlsplit(self.url).netloc}/")
        context.route(re.compile(rf"^(?!{origin})https?://"), self.reject_external)

    def tearDown(self):
        self.assertEqual(self.errors, [], "Browser, missing asset or external asset errors")

    def reject_external(self, route):
        self.errors.append(f"External asset: {route.request.url}")
        route.abort()

    def open(self, device="ipad-13", theme="light", query=""):
        width, height = DEVICES[device]
        self.page.set_viewport_size(dict(width=width, height=height))
        self.page.emulate_media(color_scheme=theme)
        self.page.goto(self.url + query)

    def control(self, name, *, exact=True):
        return (self.page.get_by_role("button", name=name, exact=exact)
                .or_(self.page.get_by_role("link", name=name, exact=exact))
                .or_(self.page.get_by_role("menuitem", name=name, exact=exact)))

    def visible_control(self, name, *, exact=True):
        return self.control(name, exact=exact).filter(visible=True)

    def row(self, title):
        return self.visible_control(re.compile("^" + re.escape(title)), exact=False)

    def textbox(self, name):
        return self.page.get_by_role("textbox", name=name, exact=True)

    def search(self):
        return (self.page.get_by_role("searchbox", name="Search notes", exact=True)
                .or_(self.textbox("Search notes")))

    def tap(self, name, *, exact=True):
        self.visible_control(name, exact=exact).tap()

    def action(self, name):
        self.tap("Note actions")
        self.tap(name)

    def assert_feedback(self, message):
        """The confirmation is on screen in Framework7's Toast and announced by the status region. The status region is
        visually hidden but still counts as visible, so each is checked on its own."""
        expect(self.page.locator(".toast .toast-text").get_by_text(message, exact=True)).to_be_visible()
        expect(self.page.locator("#toast[role=status]")).to_have_text(message)

    def assert_no_overflow(self):
        self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"),
                             self.page.viewport_size["width"])

    def capture(self, name):
        if options.screenshots:
            self.page.evaluate("document.fonts.ready")
            self.page.screenshot(path=options.screenshots / f"{options.browser}-{name}.png",
                                 animations="disabled")

    def test_mount_entry_paths_preserve_query_and_fragment(self):
        mount = urlsplit(self.url).path
        paths = []

        def track(request):
            if request.resource_type in ("stylesheet", "script", "fetch"):
                paths.append(urlsplit(request.url).path)

        self.page.on("request", track)
        required = {mount + "api/board"}
        entries = (("alias", self.url.rstrip("/"), self.url), ("canonical", self.url, self.url),
                   ("file", self.url + "index.html", self.url + "index.html"))
        for name, address, expected in entries:
            with self.subTest(address=address):
                suffix = f"?review={name}#notes"
                paths.clear()
                response = self.page.goto(address + suffix, wait_until="commit")
                self.assertIsNotNone(response)
                self.assertEqual(response.status, 200)
                self.assertIsNone(response.request.redirected_from)
                expect(self.page).to_have_url(expected + suffix)
                expect(self.page.get_by_test_id("notes-note-2")).to_be_visible()
                self.assertTrue(required <= set(paths), paths)
                for kind in ("js", "css"):
                    self.assertTrue(any(re.fullmatch(re.escape(mount) + r"assets/[^/]+\." + kind, path)
                                        for path in paths), paths)
                self.assertTrue(all(path.startswith(mount) for path in paths), paths)

    def test_phone_folders_and_new_folder_position(self):
        self.open("phone")
        self.tap("Show Folders")
        panel = self.page.get_by_test_id("notes-folders")
        create = self.page.get_by_test_id("notes-new-folder")
        expect(create).to_be_visible()
        for width, height in ((402, 874), (874, 402)):
            self.page.set_viewport_size(dict(width=width, height=height))
            expect(panel).to_have_css("width", f"{width}px")
            expect(panel.get_by_test_id("notes-folders-close")).to_have_count(0)
            expect(panel.locator(".toolbar-bottom").get_by_test_id("notes-new-folder")).to_be_visible()
            # A panel is visible as soon as its entrance animation starts.
            self.page.wait_for_function("() => Math.abs(document.querySelector('#folders').getBoundingClientRect().x) < 0.5")
            expect(panel).to_be_in_viewport(ratio=0.99)
            expect(panel).to_have_js_property("inert", False)
            box = create.bounding_box()
            self.assertGreaterEqual(box["y"], height - 90)
            self.assertGreaterEqual(box["x"], width - 72)
            self.assertGreaterEqual(min(box["width"], box["height"]), 44)

        panel.get_by_test_id("notes-folder-all").tap()
        expect(panel).to_be_hidden()
        expect(self.page.get_by_test_id("notes-folders-open")).to_be_visible()

    def test_keyboard_focus_follows_folders_across_breakpoint(self):
        self.open("ipad-11")
        expect(self.page.get_by_test_id("notes-note-2")).to_be_visible()
        opener = self.page.get_by_test_id("notes-folders-open")
        close = self.page.get_by_test_id("notes-folders-close")
        heading = self.page.get_by_test_id("notes-folders").get_by_role("heading", name="Folders", exact=True)

        opener.press("Enter")
        expect(heading).to_be_focused()
        close.press("Enter")
        expect(opener).to_be_focused()

        width, height = DEVICES["ipad-13"]
        self.page.set_viewport_size(dict(width=width, height=height))
        expect(heading).to_be_focused()
        width, height = DEVICES["ipad-11"]
        self.page.set_viewport_size(dict(width=width, height=height))
        expect(opener).to_be_focused()

        detail = self.page.get_by_test_id("notes-detail").get_by_role("heading", level=2)
        back = self.page.get_by_test_id("notes-back")
        for destination in ("ipad-11", "ipad-13"):
            self.open("phone")
            self.row("Project brief").press("Enter")
            expect(detail).to_be_focused()
            back.focus()
            width, height = DEVICES[destination]
            self.page.set_viewport_size(dict(width=width, height=height))
            expect(detail).to_be_focused()

    def test_adaptive_panes_and_appearances(self):
        for device in DEVICES:
            for theme in ("light", "dark"):
                with self.subTest(device=device, theme=theme):
                    self.open(device, theme)
                    row = self.row("Project brief")
                    expect(row).to_be_visible()
                    expect(self.page.get_by_role("heading", name="Pinned")).to_be_visible()
                    expect(self.search()).to_be_visible()
                    expect(self.row("Recently Deleted")).to_have_count(int(device == "ipad-13"))
                    self.assert_no_overflow()
                    self.capture(f"{device}-{theme}-list")
                    row.tap()
                    editor = self.textbox("Note title")
                    expect(editor).to_have_value("Project brief")
                    box = editor.bounding_box()
                    self.assertIsNotNone(box)
                    if device.startswith("ipad"):
                        self.assertLess(row.bounding_box()["x"], box["x"])
                    else:
                        expect(self.visible_control(re.compile("^Back to"), exact=False)).to_be_visible()
                    self.assert_no_overflow()
                    self.capture(f"{device}-{theme}-detail")
                    self.assert_framework7_ios()

    def assert_framework7_ios(self):
        """The window is Framework7's iOS theme, drawn by its own controls and icon font, with no Kit elements left."""
        drawn = self.page.evaluate("""async () => {
            await document.fonts.ready;
            return {
                ios: document.documentElement.classList.contains('ios'),
                root: !!document.querySelector('.framework7-root'),
                panel: !!document.querySelector('#folders.panel'),
                searchbar: !!document.querySelector('[data-testid=notes-search].searchbar'),
                views: document.querySelectorAll('.views .view').length,
                // FontFaceSet.check is also true when no face has the family, so require the loaded face itself.
                icons: [...document.fonts].some(face => face.family.replace(/["']/g, '') === 'Framework7 Icons'
                                                && face.status === 'loaded'),
                kit: [...document.querySelectorAll('*')].filter(e => e.localName.startsWith('ui-')).length,
            };
        }""")
        self.assertEqual(drawn, {"ios": True, "root": True, "panel": True, "searchbar": True, "views": 2,
                                 "icons": True, "kit": 0})

    def test_reference_layout_and_toolbar_geometry(self):
        self.board.use_approved_layout()
        self.page.clock.set_fixed_time(NOW.replace(hour=9, minute=41))
        for label, width, height in (
            ("desktop", 1280, 900), ("ipad", 1032, 1376),
            ("tablet", 834, 1210), ("landscape", 874, 402), ("iphone", 402, 874),
        ):
            for theme in ("light", "dark"):
                with self.subTest(width=width, theme=theme):
                    self.page.set_viewport_size(dict(width=width, height=height))
                    self.page.emulate_media(color_scheme=theme)
                    self.page.goto(self.url)
                    note = self.page.get_by_test_id("notes-note-1")
                    expect(note).to_be_visible()
                    expect(self.page.get_by_test_id("notes-search")).to_be_visible()
                    if width >= 700:
                        expect(self.textbox("Note title")).to_have_value("Launch demo notes")
                        # The review's N7: the title is a 44 pt target.
                        self.assertGreaterEqual(self.textbox("Note title").bounding_box()["height"], 44)
                    if width >= 900:
                        # The card's 225 and 320 at 1032, scaled with the window (product owner, 13 December).
                        primary, middle = width * 225 / 1032, width * 320 / 1032
                        sidebar = self.page.get_by_test_id("notes-folders").bounding_box()
                        notes = self.page.get_by_test_id("notes-list").bounding_box()
                        detail = self.page.get_by_test_id("notes-detail").bounding_box()
                        self.assertAlmostEqual(sidebar["width"], primary, delta=1)
                        self.assertAlmostEqual(notes["width"], middle, delta=1)
                        self.assertAlmostEqual(detail["x"], primary + middle, delta=1)
                        if width == 1032:
                            self.assertAlmostEqual(sidebar["width"], 225, delta=1)
                            self.assertAlmostEqual(detail["x"], 545, delta=1)
                        toolbar_ids = ("notes-compose", "notes-actions")
                    else:
                        if width < 700:
                            expect(self.page.get_by_test_id("notes-detail")).to_be_hidden()
                        toolbar_ids = ("notes-compose", "notes-folders-open")
                    for test_id in toolbar_ids:
                        control = self.page.get_by_test_id(test_id)
                        target = control.bounding_box()
                        glyph = control.locator("i.icon").bounding_box()
                        self.assertGreaterEqual(target["width"], 44)
                        self.assertGreaterEqual(target["height"], 44)
                        for axis, side in (("x", "width"), ("y", "height")):
                            self.assertAlmostEqual(
                                target[axis] + target[side] / 2,
                                glyph[axis] + glyph[side] / 2,
                                delta=2,
                            )
                    self.assert_card_type_and_greys(theme)
                    self.assert_pinned_row_shows_card_pin()
                    self.capture(f"reference-{label}-{theme}")

    def assert_card_type_and_greys(self, theme):
        """The approved card's section headings, rows and counts (requirements/designs/images/approved-os27-ipad.png)."""
        style = self.page.evaluate("""() => {
            const look = selector => {
                const element = [...document.querySelectorAll(selector)].find(e => e.getClientRects().length);
                if (!element) return null;
                const { fontSize, fontWeight, color } = getComputedStyle(element);
                return { fontSize, fontWeight, color };
            };
            return {
                heading: look('#notes .block-title'),
                preview: look('#notes .item-subtitle'),
                footnote: look('#notes .item-text'),
                folders: look('#folders .block-title'),
                selected: look('#folders [aria-current=true] .item-title'),
                count: look('#folders .notes-folder-count'),
                accent: look('#notes .notes-pin'),
            };
        }""")
        secondary = "rgba(60, 60, 67, 0.6)" if theme == "light" else "rgba(235, 235, 245, 0.6)"
        row = "rgba(0, 0, 0, 0.5)" if theme == "light" else "rgba(255, 255, 255, 0.5)"
        for name in ("heading", "folders"):
            if name == "heading" and self.page.viewport_size["width"] < 700:
                self.assertEqual((style[name]["fontSize"], style[name]["fontWeight"]), ("15px", "600"))
                self.assertEqual(style[name]["color"], "rgb(100, 100, 107)" if theme == "light" else "rgb(161, 161, 170)")
            elif style[name]:
                self.assertEqual((style[name]["fontSize"], style[name]["fontWeight"], style[name]["color"]),
                                 ("17px", "400", secondary), name)
        self.assertEqual(style["preview"]["color"], row)
        self.assertEqual(style["footnote"]["color"], row)
        if style["selected"]:
            self.assertEqual(style["selected"]["fontWeight"], "400")
        if style["count"]:
            self.assertEqual(style["count"]["color"], row)
        # Shared blue in light and dark appearances.
        accent = "rgb(0, 102, 204)" if theme == "light" else "rgb(64, 156, 255)"
        self.assertEqual(style["accent"]["color"], accent)

    def assert_pinned_row_shows_card_pin(self):
        """The card's upright pin (Framework7 Icons' `pin_fill`) on a pinned row."""
        self.assertTrue(self.page.get_by_test_id("notes-note-1").evaluate(
            "row => [...row.querySelectorAll('i.f7-icons')].some(icon => icon.textContent.trim() === 'pin_fill')"))

    def test_wide_launch_enables_the_large_title_when_narrowed(self):
        self.board.use_approved_layout()
        self.open("ipad-11")
        expect(self.textbox("Note title")).to_be_visible()
        self.page.set_viewport_size(dict(width=402, height=480))
        self.tap(re.compile("^Back to"), exact=False)
        bar = self.page.locator("#notes .navbar")
        expect(bar.locator(".title-large")).to_be_visible()
        self.page.get_by_test_id("notes-scroll").evaluate("list => list.scrollTop = 110")
        expect(bar).to_have_class(re.compile("navbar-large-collapsed"))
        expect(bar.locator('.title > [aria-hidden="true"]')).to_have_text("All Notes")

    def test_phone_list_scrolls_above_floating_footer(self):
        self.board.use_approved_layout()
        self.page.clock.set_fixed_time(NOW.replace(hour=9, minute=41))
        for width, height in ((402, 815), (360, 420), (320, 568)):
            for theme in ("light", "dark"):
                with self.subTest(width=width, height=height, theme=theme):
                    self.page.set_viewport_size(dict(width=width, height=height))
                    self.page.emulate_media(color_scheme=theme)
                    self.page.goto(self.url)
                    scroller = self.page.get_by_test_id("notes-scroll")
                    last = self.page.get_by_test_id("notes-note-6")
                    expect(last).to_be_visible()
                    heading = self.page.locator("#notes .title-large #list-title").bounding_box()
                    group = scroller.locator(".block-title").first.bounding_box()
                    first = scroller.locator(".item-content").first.bounding_box()
                    self.assertGreaterEqual(group["y"], heading["y"] + heading["height"] - 1)
                    self.assertLessEqual(first["y"] - heading["y"] - heading["height"], 60)
                    self.assertAlmostEqual(first["x"], heading["x"], delta=1)
                    total = self.page.get_by_test_id("notes-count")
                    expect(total).to_have_text("6 Notes")
                    expect(total).to_be_visible()
                    self.assertGreaterEqual(total.bounding_box()["y"], last.bounding_box()["y"] + last.bounding_box()["height"] - 1)
                    search = self.page.get_by_test_id("notes-search").bounding_box()
                    compose = self.page.get_by_test_id("notes-compose").bounding_box()
                    self.assertLessEqual(search["x"] + search["width"], compose["x"])
                    self.assertAlmostEqual(search["y"], compose["y"], delta=2)
                    self.assertLessEqual(search["y"] + search["height"], height)
                    self.assertGreaterEqual(compose["width"], 44)
                    self.assertGreaterEqual(compose["height"], 44)
                    scroller.evaluate("list => { list.scrollTop = list.scrollHeight; }")
                    self.page.wait_for_function("() => new Promise(requestAnimationFrame).then(() => true)")
                    last_box = last.bounding_box()
                    for test_id in ("notes-search", "notes-compose"):
                        self.assertLessEqual(last_box["y"] + last_box["height"],
                                             self.page.get_by_test_id(test_id).bounding_box()["y"] + 0.5, test_id)
                    self.capture(f"phone-{width}-{theme}-list-end")
                    last.tap()
                    expect(self.textbox("Note title")).to_have_value("Gift ideas")
                    self.assert_no_overflow()

    def test_phone_rows_in_one_folder_have_no_footnote_line(self):
        """Below 700 the time sits beside the preview, so a folder's rows draw no empty footnote line under it."""
        self.board.use_approved_layout()
        self.open("phone")
        footnotes = self.page.locator("#notes .notes-rows .item-text").filter(visible=True)
        expect(footnotes.first).to_be_visible()
        self.tap("Show Folders")
        self.row("Work").tap()
        expect(self.page.get_by_test_id("notes-note-1")).to_be_visible()
        expect(footnotes).to_have_count(0)

    def test_short_desktop_list_scrolls_above_footer(self):
        self.board.use_approved_layout()
        self.page.clock.set_fixed_time(NOW.replace(hour=9, minute=41))
        for height in (900, 640):
            for theme in ("light", "dark"):
                with self.subTest(height=height, theme=theme):
                    self.page.set_viewport_size(dict(width=1280, height=height))
                    self.page.emulate_media(color_scheme=theme)
                    self.page.goto(self.url)
                    expect(self.page.get_by_test_id("notes-note-1")).to_have_attribute("aria-current", "true")

                    scroller = self.page.get_by_test_id("notes-scroll")
                    footer = self.page.get_by_test_id("notes-toolbar")
                    count = self.page.get_by_test_id("notes-count")
                    last = self.page.get_by_test_id("notes-note-6")
                    expect(count).to_have_text("6 Notes")

                    # The list scrolls under Framework7's glass toolbar, whose height the list keeps clear at its end.
                    footer_box = footer.bounding_box()
                    scroller.evaluate("list => { list.scrollTop = list.scrollHeight; }")
                    self.page.wait_for_function("() => new Promise(requestAnimationFrame).then(() => true)")
                    # At 640 the six notes overflow the list, which scrolls the last one into view.
                    overflows = scroller.evaluate("list => list.scrollHeight > list.clientHeight")
                    if height == 640:
                        self.assertTrue(overflows)
                        self.assertGreater(scroller.evaluate("list => list.scrollTop"), 0)
                    last_box = last.bounding_box()
                    self.assertLessEqual(last_box["y"] + last_box["height"], count.bounding_box()["y"] + 0.5)
                    self.assertEqual(footer.bounding_box(), footer_box)
                    self.capture(f"desktop-{height}-{theme}-list-end")

                    last.tap()
                    expect(last).to_have_attribute("aria-current", "true")
                    self.assert_no_overflow()

    def test_rotating_preserves_note_and_folder_navigation(self):
        self.open("phone")
        self.page.get_by_test_id("notes-note-2").tap()
        title = self.textbox("Note title")
        expect(title).to_have_value("Project brief")
        for width, height in ((699, 815), (700, 815), (874, 402), (899, 800), (900, 800)):
            with self.subTest(width=width):
                self.page.set_viewport_size(dict(width=width, height=height))
                expect(title).to_have_value("Project brief")
                for test_id, minimum in (("notes-list", 700), ("notes-folders", 900)):
                    pane = expect(self.page.get_by_test_id(test_id))
                    if width >= minimum:
                        pane.to_be_visible()
                    else:
                        pane.to_be_hidden()
                self.assert_no_overflow()
        self.page.set_viewport_size(dict(width=834, height=1210))
        self.page.get_by_test_id("notes-folders-open").tap()
        expect(self.page.get_by_test_id("notes-folders-scrim")).to_be_visible()
        self.page.get_by_test_id("notes-folder-2").tap()
        expect(self.page.get_by_test_id("notes-folders")).to_be_hidden()
        expect(self.page.get_by_test_id("notes-note-2")).to_be_visible()

    def test_keyboard_space_keeps_the_editor_in_view(self):
        """A stand-in for the software keyboard, which a desktop browser cannot raise: the window loses the keyboard's
        height while the note is being typed, and the line being typed stays readable, focused and kept."""
        self.open("phone")
        self.row("Project brief").tap()
        body = self.textbox("Note text")
        long_body = "\n".join(f"Line {number} of a long note" for number in range(1, 61))
        for case, text, caret in (("short", "Design and coffee", None), ("long, middle", long_body, "Line 30 "),
                                  ("long, end", long_body, None)):
            self.page.set_viewport_size(dict(width=402, height=874))
            body.tap()
            body.fill(text)
            body.evaluate("(field, at) => { field.selectionStart = field.selectionEnd = "
                          "at === null ? field.value.length : field.value.indexOf(at) + at.length; }", caret)
            body.type("and more ")
            typed = (text.replace(caret, caret + "and more ", 1) if caret else text + "and more ")
            for width, height in ((402, 874 - 336), (874, 402 - 180)):
                with self.subTest(case=case, width=width, height=height):
                    self.page.set_viewport_size(dict(width=width, height=height))
                    expect(body).to_be_focused()
                    expect(body).to_have_value(typed)
                    self.assert_caret_line_readable(body)
                    # The note's bar stays put above the text.
                    expect(self.page.get_by_test_id("notes-detail").get_by_role("heading", name="Note")).to_be_in_viewport()
                    self.assert_no_overflow()
        self.page.set_viewport_size(dict(width=402, height=874))
        expect(body).to_be_focused()

    # The caret's line is measured as caretLine() in src/caret.js measures it, on purpose. The readable area is not
    # copied from unobstructed(): the check works it out independently, from the bar, the window's foot and the field.
    CARET_LINE = r"""field => {
        // The caret's line, laid out from a hidden copy of the field's text up to the caret.
        const style = getComputedStyle(field);
        const copy = document.createElement('div');
        for (const property of ['boxSizing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
                                'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
                                'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'lineHeight',
                                'letterSpacing', 'wordSpacing', 'textIndent', 'tabSize', 'whiteSpace', 'overflowWrap',
                                'wordBreak'])
            copy.style[property] = style[property];
        Object.assign(copy.style, { position: 'absolute', left: '-9999px', top: '0', visibility: 'hidden',
            borderStyle: 'solid', width: field.clientWidth + field.clientLeft * 2 + 'px' });
        copy.textContent = field.value.slice(0, field.selectionEnd);
        const marker = copy.appendChild(document.createElement('span'));
        marker.textContent = '\u200b';
        document.body.append(copy);
        const height = parseFloat(style.lineHeight);
        const offset = marker.offsetTop - (height - marker.offsetHeight) / 2;
        copy.remove();
        const box = field.getBoundingClientRect();
        const top = box.top + field.clientTop + offset - field.scrollTop;
        const bar = field.closest('.page').querySelector('.navbar').getBoundingClientRect();
        // Readable: under the translucent bar, above the window's foot (the keyboard), and inside the field's own text.
        const area = { top: Math.max(bar.bottom, box.top + field.clientTop),
                       bottom: Math.min(innerHeight, box.top + field.clientTop + field.clientHeight) };
        return { line: [top, top + height], area: [area.top, area.bottom],
                 // A CSS pixel of tolerance: the line is 23.8 px while offsets and client sizes are whole pixels,
                 // so engines round the same layout up to 0.9 px apart (Playwright 1.58 on macOS).
                 readable: top >= area.top - 1 && top + height <= area.bottom + 1 };
    }"""

    def assert_caret_line_readable(self, field):
        """Waits, without a fixed delay, for the caret's line to settle where it can be read."""
        try:
            self.page.wait_for_function(f"field => ({self.CARET_LINE})(field).readable", arg=field.element_handle())
        except PlaywrightTimeoutError:
            geometry = field.evaluate(self.CARET_LINE)
            self.fail(f"The caret's line {geometry['line']} is outside the readable area {geometry['area']}")

    def test_compact_search_across_folders_and_back(self):
        self.open("minimum")
        self.tap("Show Folders")
        self.row("Notes,").tap()
        expect(self.row("Project brief")).to_have_count(0)
        self.search().fill("COFFEE design")
        expect(self.page.get_by_text("Results from all folders", exact=True)).to_be_visible()
        # Searching leaves the list tappable: no backdrop covers it while the field is focused.
        expect(self.search()).to_be_focused()
        expect(self.page.locator(".searchbar-backdrop-in")).to_have_count(0)
        expect(self.row("Archived coffee")).to_have_count(0)
        expect(self.row("Project brief")).to_have_accessible_name(re.compile("Work"))
        self.row("Project brief").tap()
        expect(self.textbox("Note text")).to_have_value("Design and coffee")
        self.tap(re.compile("^Back to"), exact=False)
        expect(self.search()).to_be_visible()
        self.search().fill("unmatched" * 11)
        expect(self.page.get_by_text("No Results", exact=True)).to_be_visible()
        self.assert_no_overflow()

    def test_compact_keyboard_moves_focus_on_open_and_back(self):
        self.open("minimum")
        self.row("Project brief").press("Enter")
        detail = self.page.get_by_role("heading", name="Note", exact=True)
        expect(detail).to_be_focused()
        self.visible_control(re.compile("^Back to"), exact=False).press("Enter")
        expect(self.page.get_by_role("heading", name="All Notes", exact=True)).to_be_focused()
        expect(self.row("Project brief")).to_be_visible()

    def test_compose_autosaves_and_survives_reload(self):
        self.open("minimum")
        self.page.get_by_test_id("notes-compose").tap()
        title = self.textbox("Note title")
        expect(title).to_be_focused()
        title.fill("Captured thought")
        body = self.textbox("Note text")
        with self.page.expect_response(lambda r: r.request.method == "PUT" and r.ok and
                                       r.request.post_data_json["text"] == "Captured thought\nKeep this"):
            body.fill("Keep this")
        self.page.reload()
        self.row("Captured thought").tap()
        expect(title).to_have_value("Captured thought")
        expect(body).to_have_value("Keep this")

    def test_long_content_wraps_and_viewport_allows_zoom(self):
        self.open("minimum")
        self.row(LONG_TITLE[:120]).tap()
        expect(self.textbox("Note title")).to_have_value(LONG_TITLE)
        body = self.textbox("Note text")
        expect(body).to_have_value(LONG_BODY)
        self.assert_no_overflow()
        dimensions = body.evaluate("(field) => [field.scrollWidth, field.clientWidth]")
        self.assertLessEqual(dimensions[0], dimensions[1] + 1)
        viewport = self.page.locator('meta[name="viewport"]').get_attribute("content") or ""
        self.assertNotRegex(viewport, r"user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b")

    def test_pin_move_trash_and_recover(self):
        self.open()
        self.row("Project brief").tap()
        self.action("Pin note")
        expect(self.row("Project brief")).to_have_accessible_name(re.compile("pinned", re.I))
        self.action("Move to folder")
        move_menu = self.page.get_by_role("menu", name="Move to folder")
        expect(move_menu.get_by_role("menuitem", name="Work")).to_have_attribute("aria-current", "true")
        move_menu.get_by_role("menuitem", name="Notes", exact=True).tap()
        self.assert_feedback("Moved to Notes")
        expect(self.textbox("Note title")).to_have_value("Project brief")
        self.action("Delete note")
        self.assert_feedback("Note deleted")
        self.row("Recently Deleted").tap()
        self.row("Project brief").tap()
        expect(self.textbox("Note text")).to_have_count(0)
        self.tap("Recover note")
        self.assert_feedback("Recovered to Notes")
        self.row("All Notes").tap()
        expect(self.row("Project brief")).to_be_visible()
        expect(self.row("Project brief")).not_to_have_accessible_name(re.compile("pinned", re.I))

    def test_undo_in_the_toast_restores_a_deleted_note(self):
        self.open()
        self.row("Project brief").tap()
        self.action("Pin note")
        expect(self.row("Project brief")).to_have_accessible_name(re.compile("pinned", re.I))
        self.action("Delete note")
        self.assert_feedback("Note deleted")
        expect(self.row("Project brief")).to_have_count(0)
        self.page.locator(".toast").get_by_role("button", name="Undo", exact=True).tap()
        expect(self.page.locator(".toast")).to_have_count(0)
        expect(self.row("Project brief")).to_have_accessible_name(re.compile("pinned", re.I))
        expect(self.textbox("Note title")).to_have_value("Project brief")
        # From the keyboard: Undo is a button that Enter presses.
        self.action("Delete note")
        self.assert_feedback("Note deleted")
        expect(self.row("Project brief")).to_have_count(0)
        self.page.locator(".toast").get_by_role("button", name="Undo", exact=True).press("Enter")
        expect(self.row("Project brief")).to_be_visible()
        expect(self.textbox("Note title")).to_have_value("Project brief")

    def test_a_new_toast_follows_one_that_framework7_closed(self):
        self.open()
        self.row("Project brief").tap()
        self.action("Delete note")
        self.assert_feedback("Note deleted")
        # Framework7 closes and destroys the Toast on its own, as its timeout does, while the message still stands.
        toast = self.page.locator(".toast").element_handle()
        toast.evaluate("element => element.f7Modal.close()")
        self.page.wait_for_function("element => !element.f7Modal", arg=toast)
        expect(self.page.locator(".toast")).to_have_count(0)
        self.row("Grocery list").tap()
        self.action("Move to folder")
        self.page.get_by_role("menu", name="Move to folder").get_by_role("menuitem", name="Work", exact=True).tap()
        self.assert_feedback("Moved to Work")

    def test_new_folder_sheet_supports_escape_and_keyboard_submit(self):
        self.open("minimum")
        self.tap("Show Folders")
        self.tap("New Folder")
        name = self.textbox("Folder name")
        expect(name).to_be_visible()
        name.fill("Discarded folder")
        name.press("Escape")
        expect(name).to_have_count(0)
        self.tap("New Folder")
        # Enter is held back like the Add button: no request for a blank name or a name already taken.
        posts = []
        self.page.on("request", lambda request: posts.append(request.url)
                     if request.method == "POST" and request.url.endswith("/api/folders") else None)
        for refused in ("   ", "work"):
            name.fill(refused)
            name.press("Enter")
            expect(name).to_be_visible()
            expect(self.page.get_by_test_id("notes-sheet").get_by_role("link", name="Add")).to_have_attribute(
                "aria-disabled", "true")
        expect(self.page.get_by_text("There is already a folder called “work”.", exact=True)).to_be_visible()
        self.assertEqual(posts, [])
        name.fill("Research")
        name.press("Enter")
        expect(name).to_have_count(0)
        self.assertEqual(len(posts), 1)
        expect(self.page.get_by_role("heading", name="Research", exact=True)).to_be_visible()
        self.tap("Show Folders")
        self.row("Work,").tap()
        expect(self.row("Project brief")).to_be_visible()
        self.assert_no_overflow()

    def test_rapid_dismissal_of_menus_and_sheets(self):
        """Menus, the New Folder form and the alerts survive being opened, dismissed and replaced faster than their
        transitions (the launcher's popover once ran a late transition callback on a destroyed popover)."""
        self.open()
        self.row("Project brief").tap()
        actions = self.page.get_by_test_id("notes-actions")
        expect(actions).to_be_visible()
        self.page.evaluate("""async () => {
            const actions = document.querySelector('[data-testid=notes-actions]');
            const escape = () => document.activeElement.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            const frame = () => new Promise(requestAnimationFrame);
            for (let i = 0; i < 5; i++) {
                actions.click();
                escape();
                actions.click();
                actions.click();
                await frame();
                escape();
                actions.click();
                await frame();
                [...document.querySelectorAll('.notes-menu [role=menuitem]')]
                    .find(item => item.textContent.trim() === 'Move to folder')?.click();
                escape();
            }
            await new Promise(resolve => setTimeout(resolve, 600));
        }""")
        expect(self.page.locator(".notes-menu")).to_have_count(0)
        expect(self.page.locator(".popover-backdrop.backdrop-in")).to_have_count(0)
        expect(actions).to_be_focused()

        # A menu open as the window crosses a breakpoint closes rather than pointing at a moved button.
        self.tap("Note actions")
        expect(self.page.get_by_role("menu", name="Note actions")).to_be_visible()
        self.page.set_viewport_size(dict(width=834, height=1210))
        expect(self.page.locator(".notes-menu")).to_have_count(0)
        self.page.set_viewport_size(dict(width=1032, height=1376))

        # The menus still work after all that.
        self.action("Pin note")
        expect(self.row("Project brief")).to_have_accessible_name(re.compile("pinned", re.I))

        # The New Folder form, dismissed and reopened mid-transition.
        new_folder = self.page.get_by_test_id("notes-new-folder")
        name = self.textbox("Folder name")
        for _ in range(3):
            new_folder.click()
            self.page.keyboard.press("Escape")
        new_folder.click()
        expect(name).to_be_focused()
        name.fill("Quick folder")
        name.press("Enter")
        expect(name).to_have_count(0)
        expect(self.page.get_by_role("heading", name="Quick folder", exact=True)).to_be_visible()

        # The Delete Folder alert, dismissed as it opens, then cancelled from the keyboard.
        delete = self.page.get_by_test_id("notes-delete-folder")
        alert = self.page.get_by_role("alertdialog")
        for _ in range(3):
            delete.click()
            self.page.keyboard.press("Escape")
        expect(alert).to_have_count(0)
        delete.click()
        cancel = alert.get_by_role("button", name="Cancel")
        expect(cancel).to_be_focused()
        cancel.press("Enter")
        expect(alert).to_have_count(0)
        expect(delete).to_be_focused()
        expect(self.page.get_by_role("heading", name="Quick folder", exact=True)).to_be_visible()

    def test_failed_save_retains_draft_and_retry(self):
        self.open()
        self.row("Project brief").tap()
        self.board.refuse_saves = True
        body = self.textbox("Note text")
        body.fill("Draft kept while offline")
        retry = self.visible_control("Try Saving Again")
        expect(retry).to_be_visible()
        # Safari and macOS WebKit skip buttons without a tabindex.
        expect(retry).to_have_attribute("tabindex", "0")
        self.row("Grocery list").tap()
        expect(body).to_have_value("Draft kept while offline")
        expect(self.textbox("Note title")).to_have_value("Project brief")
        self.capture("refused-save")
        self.board.refuse_saves = False
        retry.tap()
        expect(retry).to_have_count(0)
        self.page.reload()
        self.row("Project brief").tap()
        expect(body).to_have_value("Draft kept while offline")

    def test_navigation_waits_for_newest_text_during_a_save(self):
        self.open()
        self.row("Project brief").tap()
        body = self.textbox("Note text")
        self.board.held_text = "Project brief\nFirst draft"
        try:
            with self.page.expect_request(lambda request: request.method == "PUT"):
                body.fill("First draft")
            self.row("Grocery list").tap()
            body.fill("Newest draft")
        finally:
            self.board.release_save.set()
        expect(self.textbox("Note title")).to_have_value("Grocery list")
        self.page.reload()
        self.row("Project brief").tap()
        expect(body).to_have_value("Newest draft")

    def test_loading_draws_placeholder_rows_not_an_empty_list(self):
        held = []
        self.page.route("**/api/board", lambda route: held.append(route))
        self.open("ipad-13")
        loading = self.page.get_by_test_id("notes-loading")
        expect(loading).to_be_visible()
        expect(loading).to_have_attribute("aria-busy", "true")
        expect(self.page.get_by_role("status").filter(has_text="Loading notes")).to_have_count(1)
        expect(self.page.get_by_test_id("notes-folders-loading")).to_be_visible()
        for absent in ("No Notes", "No Note Selected"):
            expect(self.page.get_by_text(absent, exact=True)).to_have_count(0)
        for test_id in ("notes-compose", "notes-count", "notes-empty-compose"):
            expect(self.page.get_by_test_id(test_id)).to_have_count(0)
        expect(self.row("All Notes")).to_have_accessible_name("All Notes")
        self.capture("loading")
        for route in held:
            route.continue_()
        self.page.unroute("**/api/board")
        expect(self.row("Project brief")).to_be_visible()
        expect(loading).to_have_count(0)
        expect(self.page.get_by_test_id("notes-folders-loading")).to_have_count(0)
        expect(self.row("All Notes")).to_have_accessible_name("All Notes, 3 notes")
        expect(self.page.get_by_test_id("notes-count")).to_have_text("3 Notes")

    def test_phone_placeholder_rows_keep_their_third_line(self):
        """In All Notes on a phone the rows show their folder under the preview, so the placeholders keep that line."""
        held = []
        self.page.route("**/api/board", lambda route: held.append(route))
        self.open("phone")
        loading = self.page.get_by_test_id("notes-loading")
        expect(loading).to_be_visible()
        expect(loading.locator(".item-text").filter(visible=True)).not_to_have_count(0)
        for route in held:
            route.continue_()
        self.page.unroute("**/api/board")
        expect(loading).to_have_count(0)

    def test_demo_key_script_runs_on_the_drawn_list(self):
        # Records, when the script first opens a note, whether the list still showed placeholders.
        self.page.add_init_script("""
            new MutationObserver((_, observer) => {
              if (!document.querySelector('[data-testid=notes-actions]')) return;
              const row = document.querySelector('[data-testid=notes-note-2]');
              window.__scriptOpened = {
                placeholders: !!document.querySelector('[data-testid=notes-loading]'),
                rowCurrent: row ? row.getAttribute('aria-current') : null,
              };
              observer.disconnect();
            }).observe(document, { childList: true, subtree: true, attributes: true });
        """)
        self.open("ipad-13", query="?demo=1&keys=select:2")
        self.page.wait_for_function("window.__ready === true")
        self.assertEqual(self.page.evaluate("window.__scriptOpened"),
                         {"placeholders": False, "rowCurrent": "true"})
        expect(self.page.get_by_test_id("notes-note-2")).to_have_attribute("aria-current", "true")
        expect(self.textbox("Note title")).to_have_value("Trip to Lisbon")
        expect(self.page.get_by_test_id("notes-count")).to_be_visible()

    def test_failed_load_has_one_retry(self):
        self.board.refuse_load = True
        self.open("minimum")
        retry = self.visible_control("Try Again")
        expect(retry).to_have_count(1)
        expect(retry).to_have_attribute("tabindex", "0")
        self.board.refuse_load = False
        retry.tap()
        expect(retry).to_have_count(0)
        expect(self.row("Project brief")).to_be_visible()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--browser-executable", type=Path)
    parser.add_argument("--public-dir", type=Path, default=Path(__file__).resolve().parents[2] / "app/public")
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("tests", nargs="*", help="Optional unittest test names")
    options = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, options.browser).launch(executable_path=options.browser_executable)
        unittest.main(argv=[__file__, "-v", *options.tests])
