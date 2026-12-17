"""Exercise the built Calculator page against the NeoCloud calculation HTTP contract."""

import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
from threading import Thread
import unittest
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


PATH = "/apps/calculator/"
# The issue's sizes (402 × 874 portrait and 874 × 402 landscape, the 834 × 1210 and 1032 × 1376 tablets, a 1280 × 900
# desktop) and the prototype's layout breakpoints (requirements/prototype/Calculator.swift).
DEVICES = {
    "minimum": (360, 420),
    "desktop": (1280, 900),
    "desktop-small": (980, 640),
    "short-wide": (1400, 520),
    "landscape": (852, 393),
    "iphone": (402, 874),
    "iphone-landscape": (874, 402),
    "ipad-pro-11": (834, 1194),
    "ipad-air-11": (834, 1210),
    "ipad-13": (1032, 1376),
    "prototype-minimum": (320, 480),
    "ipad-mini": (744, 1133),
    "tall-narrow": (320, 700),
    "wide-short": (700, 420),
}
ANSWERS = {
    "(144) / (12) + (3)": 15,
    "(2) + (3) * (4)": 14,
    "(14) + (1)": 15,
    "(2) + (3)": 5,
    "(7) + (1)": 8,
    "(1) + (2)": 3,
    "(3) * (4)": 12,
}


class StaticApp(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = urlsplit(path).path
        mounted_path = path.removeprefix(PATH) if path != PATH.rstrip("/") else "index.html"
        return super().translate_path(mounted_path)

    def log_message(self, *_):
        pass


@contextmanager
def serve(public_dir):
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticApp, directory=public_dir)) as server:
        worker = Thread(target=server.serve_forever)
        worker.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()
            worker.join()


class BrowserChecks(unittest.TestCase):
    def setUp(self):
        self.origin = self.enterContext(serve(options.public_dir))
        self.errors = []
        self.requests = []
        self.fail_next = False
        self.fail_all = False
        self.start(has_touch=True)

    def start(self, has_touch):
        """A fresh browser context and page: a touch screen, or a mouse as on a desktop."""
        self.context = browser.new_context(has_touch=has_touch, locale="en-US", reduced_motion="reduce")
        self.addCleanup(self.context.close)
        self.context.route("**/*", self.route)
        self.page = self.context.new_page()
        self.page.set_default_timeout(3500)
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("response", self.check_response)
        self.keypad = self.page.get_by_role("group", name="Keypad", exact=True)
        self.result = self.page.get_by_role("status", name="Result", exact=True)
        self.working = self.page.get_by_role("status", name=re.compile("^Calculation"))

    def tearDown(self):
        self.assertEqual(self.errors, [], "Unexpected browser, asset or API errors")

    def check_response(self, response):
        if response.status >= 400 and response.url != self.origin + PATH + "api/calculate":
            self.errors.append(f"{response.status} {response.url}")

    def route(self, route):
        request = route.request
        if not request.url.startswith(self.origin + "/"):
            self.errors.append(f"Unexpected external request: {request.url}")
            route.abort()
            return
        if request.url != self.origin + PATH + "api/calculate":
            route.continue_()
            return
        if request.method != "POST":
            self.errors.append(f"Unexpected calculation method: {request.method}")
            route.fulfill(status=405)
            return
        expression = request.post_data_json.get("expression")
        self.requests.append(expression)
        if self.fail_next or self.fail_all:
            self.fail_next = False
            route.fulfill(status=503, json={"error": "Unavailable"})
        elif expression == "(8) / (0)":
            route.fulfill(status=422, json={"error": "Can’t divide by zero", "code": 1})
        elif expression in ANSWERS:
            result = ANSWERS[expression]
            route.fulfill(json={"expression": expression, "result": result, "display": str(result)})
        else:
            self.errors.append(f"Unexpected API expression: {expression}")
            route.fulfill(status=400)

    def open(self, device="minimum", theme="light", trailing_slash=True):
        width, height = DEVICES[device]
        self.page.set_viewport_size({"width": width, "height": height})
        self.page.emulate_media(color_scheme=theme)
        self.page.goto(self.origin + (PATH if trailing_slash else PATH.rstrip("/") + "?source=home#keypad"))
        expect(self.key("All clear")).to_be_visible()
        expect(self.result).to_have_text("0")

    def key(self, name):
        return self.keypad.get_by_role("button", name=name, exact=True)

    def tap(self, *names):
        for name in names:
            self.key(name).tap()

    def capture(self, name):
        if options.screenshots:
            self.page.evaluate("document.fonts.ready")
            self.page.screenshot(path=options.screenshots / f"{options.browser}-{name}.png",
                                 animations="disabled")

    def test_keypad_adapts_to_viewport_and_appearance(self):
        for device, (width, height) in DEVICES.items():
            for theme in ("light", "dark"):
                with self.subTest(device=device, theme=theme):
                    self.open(device, theme)
                    # Framework7's iOS theme, in the requested appearance, with real Framework7 Buttons for the keys.
                    root = self.page.locator(".framework7-root")
                    expect(root).to_have_count(1)
                    expect(self.page.locator("html")).to_have_class(re.compile(r"(^|\s)ios(\s|$)"))
                    self.assertEqual(self.page.locator("html.dark").count(), int(theme == "dark"))
                    keys = self.keypad.get_by_role("button")
                    expect(keys).to_have_count(20)
                    boxes = [key.bounding_box() for key in keys.all()]
                    for box in boxes:
                        self.assertIsNotNone(box)
                        self.assertGreaterEqual(box["width"], 44)
                        self.assertGreaterEqual(box["height"], 44)
                        self.assertGreaterEqual(box["x"], 0)
                        self.assertGreaterEqual(box["y"], 0)
                        self.assertLessEqual(box["x"] + box["width"], width)
                        self.assertLessEqual(box["y"] + box["height"], height)
                    self.assertEqual(len({round(box["x"]) for box in boxes}), 4)
                    self.assertEqual(len({round(box["y"]) for box in boxes}), 5)
                    left = min(box["x"] for box in boxes)
                    right = max(box["x"] + box["width"] for box in boxes)
                    self.assertLessEqual(right - left, 600)
                    self.assertAlmostEqual((left + right) / 2, width / 2, delta=2)
                    scroll_width, scroll_height = self.page.evaluate(
                        "() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]"
                    )
                    self.assertLessEqual(scroll_width, width)
                    self.assertLessEqual(scroll_height, height)
                    surface = self.page.locator(".page").evaluate("page => getComputedStyle(page).backgroundColor")
                    self.assertEqual(surface, "rgb(0, 0, 0)" if theme == "dark" else "rgb(255, 255, 255)")
                    for legible in (self.result, self.working):
                        self.assert_contrast(legible.evaluate("el => getComputedStyle(el).color"), surface)
                    palette = (("rgb(28, 28, 30)", "rgb(58, 58, 60)", "rgb(64, 156, 255)") if theme == "dark"
                               else ("rgb(242, 242, 247)", "rgb(209, 209, 214)", "rgb(0, 102, 204)"))
                    for name, fill in zip(("0", "All clear", "Plus"), palette):
                        key = self.key(name)
                        self.assertIn("button", key.get_attribute("class").split())
                        glyph, drawn = key.evaluate("el => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]")
                        self.assertEqual(drawn, fill)
                        radius = key.evaluate("el => parseFloat(getComputedStyle(el).borderRadius)")
                        self.assertGreaterEqual(radius, min(boxes[0]["height"], boxes[0]["width"]) / 2 - 1)
                        self.assert_contrast(glyph, drawn)
                    self.capture(f"{device}-{theme}")

    def test_approved_expression_and_key_alignment(self):
        for device, width, height, keypad_y, keypad_width in (
            ("iphone", 402, 815, 312, 358),
            ("ipad", 1032, 1352, 719, 450),
        ):
            for theme in ("light", "dark"):
                with self.subTest(device=device, theme=theme):
                    self.page.set_viewport_size({"width": width, "height": height})
                    self.page.emulate_media(color_scheme=theme)
                    self.page.goto(self.origin + PATH)
                    expect(self.page.get_by_test_id("calculator-key-digit-1")).to_be_visible()
                    self.page.keyboard.type("144/12+3")
                    self.page.keyboard.press("Enter")
                    expect(self.page.get_by_test_id("calculator-result")).to_have_text("15")
                    keypad = self.page.get_by_test_id("calculator-keypad").bounding_box()
                    self.assertAlmostEqual(keypad["y"], keypad_y, delta=5)
                    self.assertAlmostEqual(keypad["width"], keypad_width, delta=2)
                    for test_id in ("calculator-key-digit-7", "calculator-key-backspace"):
                        target = self.page.get_by_test_id(test_id)
                        distances = target.evaluate("""key => {
                            const box = key.getBoundingClientRect();
                            const symbol = key.querySelector('.icon');
                            const text = document.createRange();
                            if (!symbol) text.selectNodeContents(key.querySelector('span'));
                            const glyph = (symbol ?? text).getBoundingClientRect();
                            return [glyph.width, glyph.height,
                                    Math.abs(box.x + box.width / 2 - glyph.x - glyph.width / 2),
                                    Math.abs(box.y + box.height / 2 - glyph.y - glyph.height / 2)];
                        }""")
                        self.assertGreater(min(distances[:2]), 0)
                        self.assertLessEqual(max(distances[2:]), 3)
                    self.capture(f"reference-{device}-{theme}")

    def test_title_output_and_keypad_fit_without_overlap(self):
        # The review's C1: at 980 x 640 the bottom row was cut off and the working ran into the title.
        for width, height in ((980, 640), (1400, 520), (852, 393), (360, 420), (402, 874), (1032, 1376)):
            with self.subTest(size=f"{width}x{height}"):
                self.page.set_viewport_size({"width": width, "height": height})
                self.page.goto(self.origin + PATH)
                expect(self.key("All clear")).to_be_visible()
                self.page.keyboard.type("144/12+3")
                self.page.keyboard.press("Enter")
                expect(self.result).to_have_text("15")
                expect(self.working).to_have_text("144 ÷ 12 + 3")
                self.page.evaluate("document.fonts.ready")
                # The output is fitted after the layout settles.
                self.page.wait_for_timeout(100)
                title = self.page.get_by_role("heading", name="Calculator").bounding_box()
                working = self.working.bounding_box()
                result = self.result.bounding_box()
                keypad = self.keypad.bounding_box()
                keys = [key.bounding_box() for key in self.keypad.get_by_role("button").all()]
                self.assertGreaterEqual(title["y"], 0)
                # The review's C3: the title starts where the keys start, as on the iPad card.
                if width < 700 and height > 480:
                    self.assertAlmostEqual(title["x"], 16, delta=0.5)
                    self.assertAlmostEqual(title["y"], 60, delta=2)
                else:
                    self.assertAlmostEqual(title["x"], keypad["x"], delta=0.5)
                self.assertLessEqual(title["y"] + title["height"], working["y"] + 0.5)
                self.assertLessEqual(working["y"] + working["height"], result["y"] + 0.5)
                self.assertLessEqual(result["y"] + result["height"], keypad["y"] + 0.5)
                self.assertLessEqual(max(key["y"] + key["height"] for key in keys), height)
                # The Page Content is the column's scroller: nothing to scroll at these sizes.
                self.assertLessEqual(self.page.get_by_test_id("calculator").evaluate("el => el.scrollHeight - el.clientHeight"), 0)
                for key in keys:
                    self.assertGreaterEqual(min(key["width"], key["height"]), 44)
                    if height > 480:
                        # Above phone landscape the keys keep the card's square shape.
                        self.assertAlmostEqual(key["width"], key["height"], delta=1)
                # The result's trailing edge lines up with the keypad's, as on the card.
                self.assertAlmostEqual(result["x"] + result["width"], keypad["x"] + keypad["width"], delta=1)

    def test_short_landscape_shows_whole_text_and_keypad(self):
        # Jonathan's report on !7: at 874 x 402 in the launcher, which leaves the app about 360 px, the bottom of the
        # result was clipped. The working, the result's glyphs and the last key row must all be whole on screen.
        for width, height in ((874, 402), (852, 393), (874, 360)):
            with self.subTest(size=f"{width}x{height}"):
                self.page.set_viewport_size({"width": width, "height": height})
                self.page.goto(self.origin + PATH)
                expect(self.key("All clear")).to_be_visible()
                self.page.keyboard.type("2+3*4")
                self.page.keyboard.press("Enter")
                expect(self.result).to_have_text("14")
                expect(self.working).to_have_text("2 + 3 × 4")
                self.page.evaluate("document.fonts.ready")
                self.page.wait_for_timeout(100)
                for line in (self.working, self.result):
                    box, glyphs, (client, scroll) = line.evaluate("""el => {
                        const text = document.createRange();
                        text.selectNodeContents(el);
                        const box = el.getBoundingClientRect(), glyphs = text.getBoundingClientRect();
                        return [[box.top, box.bottom], [glyphs.top, glyphs.bottom], [el.clientHeight, el.scrollHeight]];
                    }""")
                    self.assertLessEqual(scroll, client, "the line's text overflows its box")
                    self.assertGreaterEqual(glyphs[0], box[0] - 0.5, "the glyphs' top is clipped")
                    self.assertLessEqual(glyphs[1], box[1] + 0.5, "the glyphs' bottom is clipped")
                title = self.page.get_by_role("heading", name="Calculator").bounding_box()
                working = self.working.bounding_box()
                result = self.result.bounding_box()
                keypad = self.keypad.bounding_box()
                self.assertGreaterEqual(title["y"], 0)
                self.assertLessEqual(title["y"] + title["height"], working["y"] + 0.5)
                self.assertLessEqual(working["y"] + working["height"], result["y"] + 0.5)
                self.assertLessEqual(result["y"] + result["height"], keypad["y"] + 0.5)
                self.assertLessEqual(keypad["y"] + keypad["height"], height)
                for key in self.keypad.get_by_role("button").all():
                    box = key.bounding_box()
                    self.assertGreaterEqual(min(box["width"], box["height"]), 44)
                overflow = self.page.get_by_test_id("calculator").evaluate("el => el.scrollHeight - el.clientHeight")
                self.assertLessEqual(overflow, 0, "the page scrolls")
                self.capture(f"short-landscape-{width}x{height}")
                # The last row works where it is drawn.
                self.tap("Plus", "1", "Equals")
                expect(self.result).to_have_text("15")

    def assert_contrast(self, foreground, background):
        def luminance(rgb):
            channels = [int(channel) / 255 for channel in re.findall(r"\d+", rgb)]
            red, green, blue = (channel / 12.92 if channel <= 0.04045
                                else ((channel + 0.055) / 1.055) ** 2.4
                                for channel in channels)
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue

        dark, light = sorted((luminance(foreground), luminance(background)))
        self.assertGreaterEqual((light + 0.05) / (dark + 0.05), 4.5, (foreground, background))

    def test_touch_calculates_and_corrects_an_entry(self):
        self.open(trailing_slash=False)
        expect(self.page).to_have_url(self.origin + PATH + "?source=home#keypad")
        self.tap("2", "Plus", "3", "Multiply", "4", "Equals")
        expect(self.result).to_have_text("14")
        expect(self.working).to_have_text("2 + 3 × 4")
        self.tap("Plus", "9", "Clear entry")
        expect(self.result).to_have_text("14")
        expect(self.key("Plus")).to_have_attribute("aria-pressed", "true")
        self.tap("1", "2", "Backspace", "Equals")
        expect(self.result).to_have_text("15")
        expect(self.working).to_have_text("14 + 1")
        self.tap("All clear")
        expect(self.result).to_have_text("0")
        expect(self.working).to_be_empty()
        self.assertEqual(self.requests, ["(2) + (3) * (4)", "(14) + (1)"])

    def test_touch_converts_sign_and_percentage(self):
        self.open()
        self.tap("5", "0", "Percent")
        expect(self.result).to_have_text("0.5")
        self.tap("Plus or minus")
        expect(self.result).to_have_text("-0.5")

    def test_keyboard_types_and_traverses_the_keypad(self):
        self.open()
        self.page.keyboard.type("2+3")
        self.page.keyboard.press("Enter")
        expect(self.result).to_have_text("5")
        self.page.keyboard.press("Tab")
        expect(self.key("All clear")).to_be_focused()
        self.page.keyboard.press("Space")
        expect(self.result).to_have_text("0")
        self.page.keyboard.press("Tab")
        expect(self.key("Plus or minus")).to_be_focused()

    def test_keyboard_focus_survives_resizing(self):
        self.open("desktop")
        self.page.keyboard.type("144/12+3")
        self.page.keyboard.press("Enter")
        expect(self.result).to_have_text("15")
        for name in ("Equals", "7", "All clear"):
            key = self.key(name)
            key.focus()
            for device in ("ipad-pro-11", "iphone", "minimum", "landscape", "iphone", "ipad-13", "desktop"):
                with self.subTest(key=name, device=device):
                    self.page.set_viewport_size(dict(zip(("width", "height"), DEVICES[device])))
                    self.page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
                    expect(key).to_be_focused()
                    expect(key).to_be_in_viewport(ratio=1)
        self.page.keyboard.press("Space")
        expect(self.result).to_have_text("0")

    def test_rapid_keyboard_inputs_keep_order(self):
        self.open()
        self.page.keyboard.type("1+2=*4=")
        expect(self.result).to_have_text("12")
        expect(self.working).to_have_text("3 × 4")
        self.assertEqual(self.requests, ["(1) + (2)", "(3) * (4)"])

    def test_calculation_and_transport_errors_preserve_work(self):
        self.open()
        self.tap("8", "Divide", "0", "Equals")
        expect(self.result).to_have_text("Can’t divide by zero")
        expect(self.working).to_have_text("8 ÷ 0")
        self.capture("minimum-calculation-error")
        self.tap("7")
        expect(self.result).to_have_text("7")
        expect(self.working).to_be_empty()
        self.tap("Plus", "1")
        self.fail_next = True
        self.tap("Equals")
        expect(self.page.get_by_role("alert")).to_contain_text(re.compile("try again", re.I))
        expect(self.result).to_have_text("1")
        expect(self.working).to_have_text("7 +")
        self.tap("Equals")
        expect(self.result).to_have_text("8")
        expect(self.working).to_have_text("7 + 1")
        self.assertEqual(self.requests, ["(8) / (0)", "(7) + (1)", "(7) + (1)"])

    def test_rapid_failures_leave_one_notice_that_dismisses_itself(self):
        # A Framework7 Toast reports each failed press. Failing presses in quick succession replace the notice: one
        # alert is left, no late transition callback reaches a closed Toast, and the keypad stays usable under it.
        self.open("iphone")
        self.tap("7", "Plus", "1")
        self.fail_all = True
        self.page.keyboard.type("====")
        expect(self.page.get_by_role("alert")).to_contain_text(re.compile("try again", re.I))
        self.tap("1")
        expect(self.result).to_have_text("11")
        expect(self.page.locator(".toast")).to_have_count(1)
        expect(self.page.get_by_role("alert")).to_have_count(1)
        # Opaque, on the card's slate, so the title never shows through it.
        expect(self.page.get_by_role("alert")).to_have_css("background-color", "rgb(48, 59, 77)")
        self.assertEqual(self.requests, ["(7) + (1)"] * 4)
        self.capture("iphone-network-error")
        self.fail_all = False
        self.tap("Backspace")
        expect(self.result).to_have_text("1")
        # Each notice closes 3 seconds after it opens, and leaves nothing behind.
        expect(self.page.locator(".toast")).to_have_count(0, timeout=5000)
        expect(self.page.get_by_role("alert")).to_have_count(0)
        # A failure after the last notice has closed by itself raises a new one.
        self.fail_next = True
        self.tap("Equals")
        expect(self.page.get_by_role("alert")).to_contain_text(re.compile("try again", re.I))
        expect(self.page.locator(".toast")).to_have_count(1)
        self.tap("Equals")
        expect(self.result).to_have_text("8")
        self.assertEqual(self.requests, ["(7) + (1)"] * 6)

    def test_keys_darken_while_pressed(self):
        # The prototype's pressed state: the key darkens, then recover on release. Framework7 marks
        # the pressed key itself, from a mouse button on a desktop or a touch on a touch screen.
        # Each key's look pressed and released: Plus is pending once released, so it turns white.
        looks = (("All clear", "rgb(167, 167, 171)", "rgb(209, 209, 214)"),
                 ("7", "rgb(194, 194, 198)", "rgb(242, 242, 247)"),
                 ("Plus", "rgb(0, 82, 163)", "rgb(255, 255, 255)"))
        active = re.compile(r"(^|\s)active-state(\s|$)")
        self.start(has_touch=False)
        self.open("desktop")
        for name, pressed, released in looks:
            with self.subTest(key=name, pointer="mouse"):
                key = self.key(name)
                box = key.bounding_box()
                self.page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                self.page.mouse.down()
                expect(key).to_have_class(active)
                expect(key).to_have_css("background-color", pressed)
                self.page.mouse.up()
                expect(key).not_to_have_class(active)
                expect(key).to_have_css("background-color", released)
        self.assertEqual(self.requests, [])
        expect(self.result).to_have_text("7")
        expect(self.key("Plus")).to_have_attribute("aria-pressed", "true")
        # The pending operator: white with a blue ring.
        expect(self.key("Plus")).to_have_css("background-color", "rgb(255, 255, 255)")
        expect(self.key("Plus")).to_have_css("border-top-color", "rgb(0, 102, 204)")
        if options.browser != "chromium":
            return
        # Framework7 ignores synthetic touch events: Chromium's DevTools protocol sends trusted ones.
        self.start(has_touch=True)
        self.open("iphone")
        touch = self.context.new_cdp_session(self.page)
        for name, pressed, released in looks:
            with self.subTest(key=name, pointer="touch"):
                key = self.key(name)
                box = key.bounding_box()
                point = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
                touch.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
                expect(key).to_have_class(active)
                expect(key).to_have_css("background-color", pressed)
                touch.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
                expect(key).not_to_have_class(active)
                expect(key).to_have_css("background-color", released)
        expect(self.result).to_have_text("7")
        expect(self.key("Plus")).to_have_attribute("aria-pressed", "true")

    def test_long_result_fits_and_pages_keep_separate_sessions(self):
        self.open()
        self.page.keyboard.type("1234567890123")
        expect(self.result).to_have_text("123456789012")
        scroll, width = self.result.evaluate("el => [el.scrollWidth, el.clientWidth]")
        self.assertLessEqual(scroll, width)
        self.capture("minimum-long-entry")
        second = self.context.new_page()
        second.goto(self.origin + PATH)
        expect(second.get_by_role("status", name="Result", exact=True)).to_have_text("0")
        expect(self.result).to_have_text("123456789012")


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
