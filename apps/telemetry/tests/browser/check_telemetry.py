"""Check the sealed Telemetry UI against controlled read-only node responses."""

import argparse
import json
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import INDEX, MOUNT, PROBE, QUERY_INDEX, SEARCH, TRACES, Operator, record, serve

# The card's five sizes, both sides of the prototype's 700 and 900 breakpoints, and the smallest window (360 by 420)
# The launcher opens a window 900 x 640, the narrowest three-column width.
VIEWPORTS = ((1280, 900), (1100, 700), (1032, 1376), (900, 640), (834, 1210), (874, 402), (402, 874), (360, 420))
WIDE = {"width": 1100, "height": 700}
ROWS = "log-row"


def item(page, identifier):
    control = page.get_by_test_id(identifier)
    return control.get_by_role("searchbox") if identifier == "log-search" else control


def row(page, writer, identifier):
    return item(page, ROWS).and_(page.locator(f'[data-writer="{writer}"][data-log-id="{identifier}"]'))


def detail(page):
    return item(page, "log-detail")


def wait_for_held(page, host):
    # The page's Content Security Policy refuses string evaluation, so wait on the fixture rather than the page.
    for _ in range(100):
        if host.held:
            return
        page.wait_for_timeout(50)
    raise AssertionError(f"no writer request was held: {host.requests}")


def settle_round(page, action):
    with page.expect_response(lambda response: response.url.split("?")[0].endswith("/writer/logs")):
        action()


def permission_notice(page):
    expect(item(page, "read-status")).to_contain_text(
        re.compile(r"(access|authoriz|session|permission|sign in|read logs)", re.I)
    )


def browse(page, host):
    expect(item(page, ROWS)).to_have_count(3)
    expect(item(page, ROWS)).to_have_text([
        re.compile("Cache failed"), re.compile("Cache warning"), re.compile("Reader warmed"),
    ])
    latest = row(page, "writer", 1)
    for text in ("Cache failed", "writer", "error"):
        expect(latest).to_contain_text(text, ignore_case=True)
    latest.tap()
    for text in ("Cache failed", "writer", "error", "test-node", "test-revision"):
        expect(detail(page)).to_contain_text(text, ignore_case=True)
    expect(detail(page)).to_contain_text("2026-12-10 12:18:00.000 UTC")
    row(page, "reader", 1).tap()
    expect(detail(page)).to_contain_text("Reader warmed")
    expect(detail(page)).not_to_contain_text("Cache failed")

    item(page, "nav-traces").tap()
    expect(page.get_by_text(re.compile(r"traces (are )?unavailable", re.I)).first).to_be_visible()
    # Try It is on the card, but the qualified node runs no probes (decision 012): it says so and offers no Run.
    item(page, "nav-probes").tap()
    expect(item(page, "nav-probes")).to_have_attribute("aria-current", "true")
    expect(page.locator("#list-title")).to_have_text("Try It")
    expect(item(page, "probes-unavailable")).to_be_visible()
    expect(page.get_by_text(re.compile(r"probes unavailable", re.I)).first).to_be_visible()
    expect(item(page, "probe-row")).to_have_count(0)
    expect(page.get_by_role("button", name=re.compile(r"clear logs|delete|generate|run probe|^run ", re.I))).to_have_count(0)
    item(page, "nav-logs").tap()
    expect(row(page, "reader", 1)).to_be_visible()
    assert (INDEX, None) in host.requests and ("writer", 0) in host.requests


def filters(page, _host):
    writer = item(page, "writer-filter")
    severity = item(page, "severity-filter")
    search = item(page, "log-search")
    expect(severity).to_have_value("info")
    expect(row(page, "reader", 2)).to_be_visible()
    severity.select_option("debug")
    expect(row(page, "writer", 2)).to_be_visible()
    expect(row(page, "writer", 3)).to_have_count(0)
    writer.select_option("reader")
    severity.select_option("warn")
    expect(item(page, ROWS)).to_have_count(1)
    expect(row(page, "reader", 2)).to_be_visible()
    expect(item(page, "logs-count")).to_contain_text(re.compile(r"1.*(?:of|/)\s*5", re.I))
    search.fill("cAcHe")
    expect(row(page, "reader", 2)).to_be_visible()
    search.fill("READER")
    expect(row(page, "reader", 2)).to_be_visible()
    search.fill("missing")
    expect(item(page, ROWS)).to_have_count(0)
    expect(page.get_by_text(re.compile("no matching logs", re.I)).first).to_be_visible()
    item(page, "nav-traces").tap()
    item(page, "nav-logs").tap()
    expect(writer).to_have_value("reader")
    expect(severity).to_have_value("warn")
    expect(search).to_have_value("")


def copy_details(page, _host):
    latest = row(page, "writer", 1)
    expect(latest).to_be_visible()
    item(page, "log-search").focus()
    for _ in range(20):
        if latest.evaluate("el => document.activeElement === el"):
            break
        page.keyboard.press("Tab")
    expect(latest).to_be_focused()
    page.keyboard.press("Enter")
    copy = item(page, "copy-details")
    expect(copy).to_have_accessible_name("Copy Details")
    copy.press("Enter")
    expect(item(page, "copy-status")).to_contain_text(re.compile("copied", re.I))
    copied = json.loads(page.evaluate("window.testClipboard"))
    assert all(copied[key] == value for key, value in record(1, 180, "Cache failed", "error").items())
    assert copied["app"] == "writer"
    page.evaluate("window.testClipboardRefused = true")
    copy.tap()
    expect(item(page, "copy-status")).to_contain_text(re.compile(r"clipboard|couldn.t copy|refused", re.I))
    expect(item(page, "copy-status")).not_to_contain_text(re.compile(r"^copied", re.I))


def refresh(page, host):
    current = row(page, "writer", 1)
    expect(current).to_be_visible()
    item(page, "log-search").fill("cache")
    item(page, "writer-filter").select_option("writer")
    current.tap()
    host.logs["writer"].append(record(4, 240, "Cache recovered"))
    settle_round(page, lambda: page.clock.run_for(5000))
    expect(row(page, "writer", 4)).to_be_visible()
    expect(detail(page)).to_contain_text("Cache failed")
    expect(item(page, "log-search")).to_have_value("cache")
    expect(item(page, "writer-filter")).to_have_value("writer")
    assert ("writer", 3) in host.requests and ("reader", 2) in host.requests, host.requests


def visibility(page, host):
    expect(row(page, "writer", 1)).to_be_visible()
    host.hold = "writer"
    page.clock.run_for(5000)
    wait_for_held(page, host)
    assert len(host.held) == 1, host.requests
    before = host.requests[:]
    page.clock.run_for(5000)
    manual = item(page, "refresh")
    if manual.is_visible() and manual.is_enabled():
        manual.tap()
    assert host.requests == before, host.requests

    page.evaluate("window.setTestHidden(true)")
    host.release()
    page.clock.run_for(15000)
    assert host.requests == before, host.requests
    settle_round(page, lambda: page.evaluate("window.setTestHidden(false)"))
    assert host.requests.count((INDEX, None)) == before.count((INDEX, None)) + 1


def recovery(page, host):
    status = item(page, "read-status")
    retry = item(page, "retry")
    expect(status).to_contain_text(re.compile("unavailable|couldn.t|failed", re.I))
    expect(retry).to_be_visible()
    expect(page.get_by_text(re.compile(r"^no logs", re.I))).to_be_hidden()
    host.status.clear()
    retry.tap()
    expect(row(page, "writer", 1)).to_be_visible()
    row(page, "writer", 1).tap()
    host.status["writer"] = 503
    settle_round(page, lambda: page.clock.run_for(5000))
    expect(status).to_contain_text(re.compile(r"(could not|couldn.t|failed).*writer|writer.*(stale|unavailable)", re.I))
    expect(detail(page)).to_contain_text("Cache failed")
    expect(row(page, "writer", 1)).to_be_visible()
    host.status.clear()
    host.logs["writer"].append(record(4, 240, "Cache recovered"))
    retry.tap()
    expect(row(page, "writer", 4)).to_be_visible()
    expect(detail(page)).to_contain_text("Cache failed")


def loading(page, host):
    # While the logs are on their way the window says so (story 015) over its rows drawn as Framework7's skeletons.
    expect(page.get_by_text("Reading what was recorded")).to_be_visible()
    expect(item(page, "list-loading-status")).to_have_role("status")
    skeleton = item(page, "list-loading")
    expect(skeleton).to_be_visible()
    expect(skeleton).to_have_attribute("aria-busy", "true")
    expect(skeleton.locator("li")).to_have_count(4)
    wait_for_held(page, host)
    assert host.held, host.requests
    host.release()
    expect(row(page, "writer", 1)).to_be_visible()
    expect(skeleton).to_have_count(0)
    expect(page.get_by_text("Reading what was recorded")).to_be_hidden()


def partial_outage(page, _host):
    expect(item(page, "read-status")).to_contain_text(re.compile(r"writer", re.I))
    expect(item(page, "retry")).to_be_visible()
    expect(page.get_by_text(re.compile(r"^No Logs$|node returned no records", re.I))).to_have_count(0)


def empty(page, _host):
    expect(page.get_by_text(re.compile(r"^no logs\b", re.I)).first).to_be_visible()
    expect(item(page, ROWS)).to_have_count(0)


def bound(page, _host):
    expect(item(page, ROWS)).to_have_count(300)
    expect(item(page, ROWS).first).to_contain_text("Entry 329")
    expect(item(page, ROWS).last).to_contain_text("Entry 030")
    expect(item(page, ROWS).filter(has_text="Entry 029")).to_have_count(0)
    expect(item(page, "logs-count")).to_contain_text(re.compile(r"300\+|300.*(?:330|newest|latest|limit)|(?:newest|latest|limit).*300", re.I))


def eviction(page, host):
    selected = row(page, "reader", 30)
    selected.tap()
    expect(detail(page)).to_contain_text("Entry 030")
    host.logs["reader"].append(record(330, 330, "Entry 330"))
    settle_round(page, lambda: page.clock.run_for(5000))
    expect(row(page, "reader", 330)).to_be_visible()
    expect(selected).to_have_count(0)
    expect(detail(page)).to_contain_text(re.compile(r"unavailable|no longer", re.I))
    expect(item(page, "copy-details")).to_be_hidden()


def revoked_writer(page, host):
    row(page, "writer", 1).tap()
    expect(item(page, "copy-details")).to_be_visible()
    host.status["writer"] = 403
    settle_round(page, lambda: page.clock.run_for(5000))
    expect(row(page, "writer", 1)).to_have_count(0)
    expect(item(page, "copy-details")).to_be_hidden()
    expect(page.get_by_text("Cache failed", exact=True)).to_have_count(0)
    expect(row(page, "reader", 2)).to_be_visible()
    permission_notice(page)


def revoked_session(page, host):
    row(page, "writer", 1).tap()
    expect(item(page, "copy-details")).to_be_visible()
    host.status[INDEX] = 401
    with page.expect_response(lambda response: response.url.endswith(INDEX) and response.status == 401):
        page.clock.run_for(5000)
    expect(item(page, ROWS)).to_have_count(0)
    expect(item(page, "copy-details")).to_be_hidden()
    expect(page.get_by_text("Cache failed", exact=True)).to_have_count(0)
    permission_notice(page)


def trace_row(page, call):
    return item(page, "trace-row").filter(has=page.locator(".call", has_text=re.compile(f"^{re.escape(call)}$")))


def open_search_trace(page):
    expect(item(page, "trace-row")).to_have_count(4)
    trace_row(page, "notes.search").tap()
    expect(item(page, "trace-title")).to_have_text("notes.search")


def traces_card(page, host):
    """The card's Trace route: newest first, the failure in words, the timeline on the trace's own scale, its logs."""
    expect(item(page, "nav-traces")).to_have_attribute("aria-current", "true")
    expect(item(page, "trace-row")).to_have_count(4)
    expect(item(page, "trace-row").locator(".call")).to_have_text(
        ["notes.search", "todos.list", "notes.list", "calculator.evaluate"])
    first = trace_row(page, "notes.search")
    for text in ("Notes", "284 ms", "09:41:08", "4 spans", "1 failed"):
        expect(first).to_contain_text(text)
    expect(trace_row(page, "todos.list")).not_to_contain_text("failed")
    expect(page.get_by_text("Stored in host memory")).to_be_visible()
    open_search_trace(page)
    trace = item(page, "trace-detail")
    for text in ("Notes · 284 ms · 4 spans", "09:41:08.215", SEARCH):
        expect(trace).to_contain_text(text)
    expect(item(page, "fault")).to_contain_text("Something in this trace failed.")
    expect(item(page, "fault")).to_contain_text("query_index timed out.")
    steps = item(page, "span-row")
    expect(steps).to_have_count(4)
    assert [steps.nth(i).get_attribute("data-depth") for i in range(4)] == ["0", "1", "2", "3"]
    for index, (name, layer, ms) in enumerate((("Search requested", "Page", "284 ms"), ("app.call", "Host", "267 ms"),
                                               ("notes.search", "Backend", "239 ms"), ("query_index", "Backend", "204 ms"))):
        for text in (name, layer, ms):
            expect(steps.nth(index)).to_contain_text(text)
    # Bars share the trace's own scale (decision 005): query_index starts at 48 of 284 ms and runs 204.
    track, bar = (steps.nth(3).locator(selector).bounding_box() for selector in (".track", ".bar"))
    assert abs((bar["x"] - track["x"]) / track["width"] - 48 / 284) < .01, (bar, track)
    assert abs(bar["width"] / track["width"] - 204 / 284) < .01, (bar, track)
    failed = steps.nth(3).locator(".tl-step-name")
    assert failed.evaluate("el => getComputedStyle(el).color") != steps.nth(2).locator(".tl-step-name").evaluate(
        "el => getComputedStyle(el).color")
    expect(steps.nth(3)).to_have_accessible_name(re.compile(r"query_index, Backend, Notes, 204 ms, starts at 48 milliseconds, failed"))
    expect(item(page, "trace-logs")).to_contain_text("Search index did not respond in time.")
    # A step's details open in place and close when it is chosen again (story 006).
    steps.nth(3).tap()
    details = item(page, "span-details")
    for text in ("Backend", "Failed", "+48 ms", QUERY_INDEX, "error", "timed out", "index"):
        expect(details).to_contain_text(text)
    steps.nth(3).tap()
    expect(details).to_have_count(0)
    # A picked log names its step and marks it in the timeline (story 007).
    item(page, "trace-log-row").tap()
    expect(item(page, "trace-log-details")).to_contain_text("query_index")
    expect(steps.nth(3)).to_have_attribute("aria-current", "true")
    item(page, "copy-details").tap()
    expect(item(page, "copy-status")).to_contain_text(re.compile("copied", re.I))
    copied = json.loads(page.evaluate("window.testClipboard"))
    assert copied["trace"] == SEARCH and copied["failed"] == 1
    assert [(step["name"], step["depth"]) for step in copied["spans"]] == [
        ("Search requested", 0), ("app.call", 1), ("notes.search", 2), ("query_index", 3)]
    assert copied["logs"][0]["message"] == "Search index did not respond in time."
    assert SEARCH in host.trace_requests and None in host.trace_requests


def trace_filters(page, host):
    """Failed and search combine and say how many match; search clears on switching views, Failed stays (stories 002, 003)."""
    expect(item(page, "trace-row")).to_have_count(4)
    item(page, "failed-filter").tap()
    expect(item(page, "failed-filter")).to_have_attribute("aria-pressed", "true")
    expect(item(page, "trace-row")).to_have_count(1)
    expect(item(page, "traces-count")).to_have_text("1 of 4 Traces")
    item(page, "trace-search-toggle").tap()
    search = item(page, "trace-search").get_by_role("searchbox")
    search.fill("TODO")
    expect(item(page, "trace-row")).to_have_count(0)
    expect(page.get_by_text("No Matching Traces")).to_be_visible()
    item(page, "failed-filter").tap()
    expect(item(page, "trace-row")).to_have_count(1)
    expect(trace_row(page, "todos.list")).to_be_visible()
    expect(item(page, "traces-count")).to_have_text("1 of 4 Traces")
    search.fill("notes")
    expect(item(page, "trace-row")).to_have_count(2)
    item(page, "failed-filter").tap()
    item(page, "nav-logs").tap()
    item(page, "nav-traces").tap()
    expect(item(page, "trace-search")).to_have_count(0)
    expect(item(page, "failed-filter")).to_have_attribute("aria-pressed", "true")
    expect(item(page, "trace-row")).to_have_count(1)


def log_to_trace(page, host):
    """Show Trace opens a log's trace with its step marked, clearing a filter that would hide it (story 011)."""
    expect(item(page, "trace-row")).to_have_count(4)
    item(page, "trace-search-toggle").tap()
    item(page, "trace-search").get_by_role("searchbox").fill("calculator")
    item(page, "nav-logs").tap()
    item(page, "writer-filter").select_option("notes")
    item(page, "severity-filter").select_option("debug")
    expect(row(page, "notes", 2)).to_be_visible()
    row(page, "notes", 2).tap()
    expect(item(page, "no-trace")).to_be_visible()
    expect(item(page, "show-trace")).to_have_count(0)
    row(page, "notes", 1).tap()
    expect(detail(page)).to_contain_text(SEARCH)
    item(page, "show-trace").tap()
    expect(item(page, "nav-traces")).to_have_attribute("aria-current", "true")
    expect(item(page, "trace-title")).to_have_text("notes.search")
    expect(item(page, "span-row").and_(page.locator(f'[data-span="{QUERY_INDEX}"]'))).to_have_attribute("aria-current", "true")
    expect(trace_row(page, "notes.search")).to_be_visible()
    # A trace the host no longer keeps is said so, and the window stays on the log.
    host.traces = [entry for entry in host.traces if entry["trace"] != SEARCH]
    item(page, "nav-logs").tap()
    row(page, "notes", 1).tap()
    item(page, "show-trace").tap()
    expect(item(page, "link-notice")).to_contain_text(re.compile("no longer kept", re.I))
    expect(item(page, "nav-logs")).to_have_attribute("aria-current", "true")
    expect(detail(page)).to_contain_text("Search index did not respond in time.")


def show_sidebar(page):
    # A closing overlay stays drawn while it slides away, so ask the sidebar button whether it is open.
    toggle = item(page, "sidebar-toggle")
    if toggle.is_visible() and toggle.get_attribute("aria-expanded") != "true":
        toggle.tap()
    expect(item(page, "sidebar")).to_be_visible()


def choose_probe(page, probe):
    """Choose a probe in the Try It list, going back to the list first on a phone."""
    if not item(page, "probe-list").is_visible():
        item(page, "detail-back").tap()
    row = item(page, "probe-row").and_(page.locator(f'[data-probe="{probe}"]'))
    row.tap()
    expect(item(page, "probe-detail")).to_have_attribute("data-probe", probe)
    return row


def probes(page, host):
    """Try It (story 013) on a provider with probes: one at a time, a result with Show Trace, Render Error asks first."""
    traced = []
    page.on("pageerror", lambda error: traced.append(str(error)))
    expect(item(page, "trace-row")).to_have_count(4)
    show_sidebar(page)
    target_size(item(page, "nav-probes"))
    item(page, "nav-probes").tap()
    expect(item(page, "nav-probes")).to_have_attribute("aria-current", "true")
    expect(page.locator("#list-title")).to_have_text("Try It")
    expect(item(page, "probe-row")).to_have_count(3)
    expect(item(page, "probe-row").locator(".item-title")).to_have_text(["Probe", "Failing Probe", "Render Error"])
    if page.viewport_size["width"] >= 700:
        expect(page.get_by_text("Run a Probe").first).to_be_visible()

    # Only one probe runs at a time; the others say so (story 013).
    host.hold_probe = True
    choose_probe(page, "ok")
    expect(page.locator("#detail-title")).to_have_text("Probe")
    expect(item(page, "probe-detail")).to_contain_text("Calls a sample operation that answers.")
    run = item(page, "probe-run")
    hit_size(run)
    expect(run).to_have_text("Run Probe")
    run.tap()
    expect(run).to_have_text("Running…")
    expect(run).to_be_disabled()
    expect(item(page, "probe-status")).to_contain_text("The trace appears under Traces in a moment.")
    for _ in range(100):
        if host.held_probes:
            break
        page.wait_for_timeout(50)
    assert host.probe_requests == [{"fail": False}], host.probe_requests
    choose_probe(page, "failing")
    expect(item(page, "probe-run")).to_have_text("Run Failing Probe")
    expect(item(page, "probe-run")).to_be_disabled()
    expect(item(page, "probe-status")).to_have_text("Another probe is running. One runs at a time.")
    host.release_probes()
    expect(item(page, "probe-run")).to_be_enabled()
    expect(item(page, "probe-status")).to_have_count(0)

    # A finished probe shows its result, and Show Trace opens the trace it recorded.
    row = choose_probe(page, "ok")
    expect(item(page, "probe-result")).to_contain_text("Answered: 3 units")
    expect(item(page, "probe-result")).to_contain_text("Finished")
    if page.viewport_size["width"] >= 700:
        expect(row).to_contain_text("Answered: 3 units")
    target_size(item(page, "probe-show-trace"))
    item(page, "probe-show-trace").tap()
    expect(page.locator("#detail-title")).to_have_text("Trace")
    expect(item(page, "trace-title")).to_have_text("_probe")
    expect(item(page, "fault")).to_have_count(0)
    expect(item(page, "trace-logs")).to_contain_text("Probe ran")
    if not item(page, "logs-pane").is_visible():
        item(page, "detail-back").tap()
    expect(trace_row(page, "_probe")).to_have_count(1)
    expect(item(page, "trace-row")).to_have_count(5)

    # A failing probe's backend raises on purpose: the result is said in red and the trace counts the failure.
    show_sidebar(page)
    item(page, "nav-probes").tap()
    choose_probe(page, "failing")
    item(page, "probe-run").tap()
    result = item(page, "probe-result")
    expect(result).to_contain_text("The probe failed on purpose")
    expect(result.locator('[data-tone="red"]')).to_have_text("The probe failed on purpose")
    assert host.probe_requests[-1] == {"fail": True}, host.probe_requests

    # Render Error asks first and says how to recover (decision 009); Cancel runs nothing.
    choose_probe(page, "render")
    expect(item(page, "probe-detail")).to_contain_text("Reload the window to recover.")
    item(page, "probe-run").tap()
    alert = item(page, "render-alert")
    expect(alert).to_be_visible()
    expect(alert).to_contain_text("Break This Page on Purpose?")
    expect(alert).to_contain_text("Reload the window to recover.")
    hit_size(item(page, "render-cancel"))
    item(page, "render-cancel").tap()
    expect(alert).to_be_hidden()
    expect(item(page, "probe-run")).to_be_focused()
    assert len(host.probe_requests) == 2, host.probe_requests
    item(page, "probe-run").tap()
    expect(alert).to_be_visible()
    with page.expect_event("pageerror") as broken:
        item(page, "render-run").tap()
    assert "on purpose" in str(broken.value), broken.value
    assert host.probe_requests[-1] == {"fail": False}, host.probe_requests
    assert traced and all("on purpose" in error for error in traced), traced


def trace_layout(page, _host, artifacts=None):
    """The card's Trace route at every width: list, detail and the phone's stack with Back to the list."""
    width = page.viewport_size["width"]
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if width < 700:
        title = page.locator("#logs-pane .title-large #list-title")
        expect(title).to_have_text("Traces")
        bounds = title.bounding_box()
        first = trace_row(page, "notes.search").bounding_box()
        assert abs(bounds["x"] - 16) <= 1 and bounds["y"] + bounds["height"] <= first["y"], (bounds, first)
    open_search_trace(page)
    expect(item(page, "fault")).to_be_visible()
    target_size(item(page, "copy-details"))
    for identifier in ("failed-filter", "trace-search-toggle"):
        if width >= 700:
            target_size(item(page, identifier))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if artifacts:
        page.evaluate("document.activeElement?.blur()")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=artifacts, animations="disabled", caret="hide")
    if width < 700:
        expect(item(page, "logs-pane")).to_be_hidden()
        item(page, "detail-back").tap()
        expect(trace_row(page, "notes.search")).to_be_focused()
    else:
        expect(item(page, "logs-pane")).to_be_visible()


def target_size(locator):
    expect(locator).to_be_visible()
    dimensions = locator.bounding_box()
    identifier = locator.get_attribute("data-testid")
    assert dimensions["height"] >= 44 and dimensions["width"] >= 44, (
        f"{identifier} measures {dimensions['width']:.1f} × {dimensions['height']:.1f} CSS pixels. "
        "Expected at least 44 × 44."
    )


def hit_size(locator):
    """A capsule drawn 34 tall still takes touches 44 tall: probe the points 22 above and below its centre."""
    expect(locator).to_be_visible()
    reached = locator.evaluate("""el => {
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return [y - 21.5, y + 21.5].every(at => el.contains(document.elementFromPoint(x, at))) && r.width >= 44;
    }""")
    assert reached, f"{locator.get_attribute('data-testid')} does not take touches 44 × 44"


def require_outside_tab_order(page, identifier):
    # Include wraparound so a hidden section cannot leave orphaned tab stops.
    for _ in range(14):
        page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement.dataset.testid") != identifier


def layout(page, _host, artifacts=None):
    width = page.viewport_size["width"]
    sidebar = item(page, "sidebar")
    toggle = item(page, "sidebar-toggle")
    logs = item(page, "logs-pane")
    log_detail = item(page, "detail-pane")
    latest = row(page, "writer", 1)
    expect(logs).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if width == 874:
        # Only the outer edge of the list meets the landscape sensor housing.
        expect(item(page, "logs-count")).to_be_visible()
        inset = page.add_style_tag(content="#logs-pane { --f7-safe-area-left: 47px; }")
        for control in ("log-search", "logs-count"):
            expect(page.get_by_test_id(control)).to_have_css("margin-left", "63px")
            expect(page.get_by_test_id(control)).to_have_css("margin-right", "16px")
        inset.evaluate("element => element.remove()")
    if width >= 900:
        expect(sidebar).to_be_visible()
        expect(log_detail).to_be_visible()
        # The approved card's dividers, 182 and 493 at 1032 wide, in proportion at every width (13 December ruling).
        sidebar_width = width * 182 / 1032
        list_width = width * 311 / 1032
        assert abs(logs.bounding_box()["x"] - sidebar_width) <= 1
        assert abs(log_detail.bounding_box()["x"] - sidebar_width - list_width) <= 1
    else:
        expect(sidebar).to_be_hidden()
        if width >= 700:
            assert abs(log_detail.bounding_box()["x"] - 360) <= 1
        expect(toggle).to_have_accessible_name(re.compile(r"\S"))
        target_size(toggle)
        toggle.tap()
    expect(page.get_by_role("navigation", name=re.compile(r"\S")).first).to_be_visible()
    # Every sidebar label and the retention note fit whole, without an ellipsis.
    clipped = page.evaluate("""() => [...document.querySelectorAll('.tl-sidebar .item-title')]
      .filter(title => title.scrollWidth > title.clientWidth || title.getBoundingClientRect().right
        > title.closest('.item-inner').getBoundingClientRect().right + 0.5).map(title => title.textContent.trim())""")
    assert not clipped, clipped
    target_size(item(page, "nav-logs"))
    target_size(item(page, "nav-probes"))
    item(page, "nav-logs").tap()
    if width < 900:
        expect(sidebar).to_be_hidden()
        require_outside_tab_order(page, "nav-traces")
    for identifier in ("refresh", "log-search", "writer-filter", "severity-filter"):
        target_size(item(page, identifier))
        expect(item(page, identifier)).to_have_accessible_name(re.compile(r"\S"))
    target_size(latest)
    latest.tap()
    expect(log_detail).to_be_visible()
    expect(detail(page)).to_contain_text("Cache failed")
    target_size(item(page, "copy-details"))
    if artifacts:
        page.evaluate("document.activeElement?.blur()")
        page.evaluate("document.fonts.ready")
        page.screenshot(path=artifacts, animations="disabled", caret="hide")
    if width < 700:
        expect(logs).to_be_hidden()
        require_outside_tab_order(page, ROWS)
        back = item(page, "detail-back")
        expect(back).to_have_accessible_name(re.compile(r"\S"))
        target_size(back)
        back.tap()
        expect(latest).to_be_focused()
        expect(logs).to_be_visible()
        expect(log_detail).to_be_hidden()
    else:
        expect(logs).to_be_visible()


def safe_areas(page, _host):
    """A landscape phone with its sensor housing on the left: Framework7's inset filters and read-failure callout keep 16
    from each edge of the list plus that edge's own inset, as Find a log and the count do."""
    housing = 59
    item(page, "workspace").evaluate("(el, px) => el.style.setProperty('--f7-safe-area-left', px + 'px')", housing)
    expect(item(page, "read-status")).to_be_visible()
    expect(item(page, "logs-count")).to_be_visible()
    gaps = page.evaluate("""() => {
      const scroll = document.querySelector('#list-scroll');
      const box = scroll.getBoundingClientRect();
      const right = box.left + scroll.clientWidth;
      return Object.fromEntries(['.tl-search', '.tl-filters', '.tl-callout', '#logs-count'].map(selector => {
        const rect = scroll.querySelector(selector).getBoundingClientRect();
        return [selector, [Math.round(rect.left - box.left), Math.round(right - rect.right)]];
      }));
    }""")
    assert all(gap == [16 + housing, 16] for gap in gaps.values()), gaps


VISIBLE_FOCUS = """() => {
    const element = document.activeElement;
    if (!element || element === document.body) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && !element.closest('[hidden], [inert]')
        && getComputedStyle(element).visibility !== 'hidden';
}"""


FOCUSED = "(() => { const e = document.activeElement; return e && e !== document.body ? e.id || e.dataset.testid || e.outerHTML.slice(0, 80) : null; })()"


def settled_focus(page, timeout=3000):
    # The layout settles over a frame or two after a resize: the same visible control holds focus for 300 ms.
    held, last = 0, None
    for _ in range(timeout // 50):
        current = page.evaluate(FOCUSED) if page.evaluate(VISIBLE_FOCUS) else None
        held = held + 1 if current and current == last else 0
        last = current
        if held >= 6:
            return current
        page.wait_for_timeout(50)
    raise AssertionError(f"no visible control kept focus at {page.viewport_size}: {last}")


def focus_stays_visible(page, width, height):
    page.set_viewport_size({"width": width, "height": height})
    return settled_focus(page)


def focus_on(page, control):
    # Focus a control once its layout has settled (a pane that slides in takes its controls with it).
    expect(control).to_be_visible()
    page.wait_for_timeout(400)
    control.focus()
    expect(control).to_be_focused()


def focus_across_resize(page, _host):
    """Keyboard focus survives resizing across the desktop, tablet and phone layouts, both ways."""
    # A trace's row, focused beside its detail, through every width and back.
    open_search_trace(page)
    target = trace_row(page, "notes.search")
    focus_on(page, target)
    for width, height in ((1032, 1376), (834, 1194)):
        focus_stays_visible(page, width, height)
        # While the row is still shown beside the detail it keeps focus, so keyboard navigation resumes there.
        expect(target).to_be_focused()
    for width, height in ((393, 852), (834, 1194), (1032, 1376), (1100, 700)):
        focus_stays_visible(page, width, height)
    # Tab once the desktop layout has settled: the phone's Back has gone.
    expect(item(page, "detail-back")).to_be_hidden()
    before = settled_focus(page)
    page.keyboard.press("Tab")
    assert settled_focus(page) != before, "Tab did not move focus on after the resizes"
    # The sidebar button goes when the sidebar joins the window: focus moves to the sidebar's title.
    page.set_viewport_size({"width": 834, "height": 1194})
    toggle = item(page, "sidebar-toggle")
    focus_on(page, toggle)
    page.set_viewport_size({"width": 1100, "height": 700})
    expect(toggle).to_be_hidden()
    expect(page.locator("#sidebar-title")).to_be_focused()
    focus_stays_visible(page, 834, 1194)
    focus_stays_visible(page, 393, 852)
    # The phone's Back goes when the list joins the detail: focus moves to the detail's title.
    if item(page, "detail-pane").is_hidden():
        trace_row(page, "notes.search").tap()
    back = item(page, "detail-back")
    focus_on(page, back)
    page.set_viewport_size({"width": 1032, "height": 1376})
    expect(back).to_be_hidden()
    expect(page.locator("#detail-title")).to_be_focused()
    focus_stays_visible(page, 393, 852)
    focus_stays_visible(page, 1100, 700)


ACTIVE = "(() => { const e = document.activeElement; return e?.closest?.('[data-testid]')?.dataset.testid || e?.id || e?.tagName; })()"


def tab_walk(page, start, presses, backwards=False):
    """Focus `start`, then press Tab (or Shift+Tab) and name each control that takes focus."""
    page.locator(start).focus()
    names = []
    for _ in range(presses):
        page.keyboard.press("Shift+Tab" if backwards else "Tab")
        names.append(page.evaluate(ACTIVE))
    return names


def keyboard_order(page, host):
    """Tab reaches every control in reading order, both ways, including the native pickers and search fields that macOS
    WebKit skips without an explicit tabindex; Space presses a bar item drawn as a link."""
    expect(item(page, "trace-row")).to_have_count(4)
    sidebar = ["nav-logs", "nav-traces", "nav-probes"]
    assert tab_walk(page, "#sidebar-title", 9) == sidebar + ["failed-filter", "trace-search-toggle"] + ["trace-row"] * 4
    assert tab_walk(page, "#list-title", 3, backwards=True) == sidebar[::-1]
    item(page, "failed-filter").focus()
    page.keyboard.press(" ")
    expect(item(page, "failed-filter")).to_have_attribute("aria-pressed", "true")
    page.keyboard.press(" ")
    expect(item(page, "failed-filter")).to_have_attribute("aria-pressed", "false")
    item(page, "trace-search-toggle").focus()
    page.keyboard.press("Enter")
    expect(item(page, "trace-search").get_by_role("searchbox")).to_be_focused()
    page.keyboard.press("Escape")
    item(page, "nav-logs").focus()
    page.keyboard.press("Enter")
    expect(page.locator("#list-title")).to_be_focused()
    expect(row(page, "notes", 1)).to_be_visible()
    logs = ["refresh", "log-search", "severity-filter", "writer-filter"] + ["log-row"] * 5
    walked = tab_walk(page, "#sidebar-title", 12)
    assert walked == sidebar + logs, walked
    assert tab_walk(page, "#list-title", 3, backwards=True) == sidebar[::-1]
    walked = tab_walk(page, '[data-testid="log-row"] >> nth=0', 4, backwards=True)
    assert walked == ["writer-filter", "severity-filter", "log-search", "refresh"], walked
    # A row opens with Enter; its detail's Copy Details and Show Trace follow the rows.
    row(page, "notes", 1).focus()
    page.keyboard.press("Enter")
    expect(detail(page)).to_contain_text(SEARCH)
    walked = tab_walk(page, '[data-testid="log-row"] >> nth=-1', 2)
    assert walked == ["copy-details", "show-trace"], walked
    # Space on Refresh reads again at once.
    item(page, "refresh").focus()
    settle_round(page, lambda: page.keyboard.press(" "))


def disabled_states(page, host):
    """While a probe runs, every Run is disabled: out of the Tab order and deaf to clicks, until the probe finishes. Then
    Render Error's alert keeps Tab on its buttons, which answer Space and Enter."""
    expect(item(page, "trace-row")).to_have_count(4)
    item(page, "nav-probes").tap()
    host.hold_probe = True
    choose_probe(page, "ok")
    item(page, "probe-run").tap()
    run = item(page, "probe-run")
    expect(run).to_be_disabled()
    for _ in range(100):
        if host.held_probes:
            break
        page.wait_for_timeout(50)
    assert tab_walk(page, "#detail-title", 1) != ["probe-run"]
    require_outside_tab_order(page, "probe-run")
    run.dispatch_event("click")
    choose_probe(page, "failing")
    expect(item(page, "probe-run")).to_be_disabled()
    item(page, "probe-run").dispatch_event("click")
    require_outside_tab_order(page, "probe-run")
    assert host.probe_requests == [{"fail": False}], host.probe_requests
    host.release_probes()
    expect(item(page, "probe-run")).to_be_enabled()
    assert tab_walk(page, "#detail-title", 1) == ["probe-run"]
    # Render Error's alert makes the window inert: Tab stays on the alert's buttons.
    choose_probe(page, "render")
    item(page, "probe-run").tap()
    expect(item(page, "render-cancel")).to_be_focused()
    expect(item(page, "workspace")).to_have_attribute("inert", "")
    for _ in range(4):
        page.keyboard.press("Tab")
        assert page.evaluate("!document.activeElement.closest('#workspace')"), page.evaluate(ACTIVE)
    page.keyboard.press("Escape")
    expect(item(page, "render-alert")).to_have_count(0)
    expect(item(page, "probe-run")).to_be_focused()
    # The alert's buttons are native buttons: Space and Enter press Cancel, and Enter on Run Probe runs it.
    for key in (" ", "Enter"):
        page.keyboard.press("Enter")
        expect(item(page, "render-cancel")).to_be_focused()
        page.keyboard.press(key)
        settled_alerts(page)
        expect(item(page, "probe-run")).to_be_focused()
    assert host.probe_requests == [{"fail": False}], host.probe_requests
    page.keyboard.press("Enter")
    expect(item(page, "render-cancel")).to_be_focused()
    page.keyboard.press("Tab")
    expect(item(page, "render-run")).to_be_focused()
    with page.expect_event("pageerror") as broken:
        page.keyboard.press("Enter")
    assert "on purpose" in str(broken.value), broken.value
    assert host.probe_requests[-1] == {"fail": False} and len(host.probe_requests) == 2, host.probe_requests


# Each dismissal of a transient control at a different point of its transition: in the same task, after one and two
# frames, and halfway through.
WAITS = ("", "await new Promise(r => requestAnimationFrame(r));",
         "await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));",
         "await new Promise(r => setTimeout(r, 120));")


def settled_alerts(page):
    expect(page.locator(".dialog")).to_have_count(0)
    expect(page.locator(".dialog-backdrop.backdrop-in")).to_have_count(0)
    expect(item(page, "workspace")).not_to_have_attribute("inert", re.compile(".*"))


def rapid_dismissal(page, host):
    """Render Error's alert, the sidebar over the window and the Copied notice, dismissed and asked for again mid-transition:
    nothing is left open or inert, focus is back on the control that opened it, and nothing runs."""
    width = page.viewport_size["width"]
    expect(item(page, "trace-row")).to_have_count(4)
    show_sidebar(page)
    item(page, "nav-probes").tap()
    choose_probe(page, "render")
    for wait in WAITS:
        page.evaluate(f"""async () => {{
          document.querySelector('[data-testid="probe-run"]').click();
          {wait}
          document.dispatchEvent(new KeyboardEvent('keydown', {{ key: 'Escape', bubbles: true }}));
        }}""")
        settled_alerts(page)
        expect(item(page, "probe-run")).to_be_focused()
    for wait in WAITS:
        page.evaluate(f"""async () => {{
          document.querySelector('[data-testid="probe-run"]').click();
          {wait}
          document.querySelector('[data-testid="render-cancel"]').click();
          document.querySelector('[data-testid="probe-run"]').click();
        }}""")
        expect(item(page, "render-alert")).to_be_visible()
        expect(item(page, "render-alert")).to_have_count(1)
        expect(item(page, "render-cancel")).to_be_focused()
        item(page, "render-cancel").tap()
        settled_alerts(page)
        expect(item(page, "probe-run")).to_be_focused()
    assert host.probe_requests == [], host.probe_requests

    # The sidebar over the window (700 to 899) or its own screen (a phone): opened and closed within a frame or two.
    if width < 900:
        if width < 700:
            item(page, "detail-back").tap()
        phone = width < 700 or page.viewport_size["height"] < 500
        destination = "nav-probes" if phone else "sidebar-close"
        returned = page.locator("#list-title") if phone else item(page, "sidebar-toggle")
        for wait in WAITS:
            page.evaluate(f"""async () => {{
              document.querySelector('[data-testid="sidebar-toggle"]').click();
              {wait}
              document.dispatchEvent(new KeyboardEvent('keydown', {{ key: 'Escape', bubbles: true }}));
              {wait}
              document.querySelector('[data-testid="sidebar-toggle"]').click();
              {wait}
              document.querySelector('[data-testid="{destination}"]').click();
            }}""")
            expect(item(page, "sidebar")).to_be_hidden()
            expect(returned).to_be_focused()
            page.wait_for_timeout(400)
            expect(returned).to_be_focused()
            expect(item(page, "logs-pane")).not_to_have_attribute("inert", re.compile(".*"))
        item(page, "sidebar-toggle").tap()
        expect(item(page, destination)).to_be_focused()
        if phone:
            expect(item(page, "sidebar-close")).to_have_count(0)
        item(page, "nav-traces").tap()

    # Copy Details pressed three times without waiting, then the trace left: one notice at most, gone with the trace.
    if not item(page, "trace-list").is_visible():
        show_sidebar(page)
        item(page, "nav-traces").tap()
    open_search_trace(page)
    page.evaluate("""async () => {
      for (let i = 0; i < 3; i += 1) {
        document.querySelector('[data-testid="copy-details"]').click();
        await new Promise(r => requestAnimationFrame(r));
      }
    }""")
    expect(item(page, "copy-status")).to_have_text("Copied")
    expect(page.locator(".toast.modal-in")).to_have_count(1)
    if width < 700:
        item(page, "detail-back").tap()
    show_sidebar(page)
    item(page, "nav-logs").tap()
    expect(page.locator(".toast")).to_have_count(0)
    expect(item(page, "copy-status")).to_have_count(0)



CAPABLE = {"traces_card", "trace_filters", "log_to_trace", "trace_layout", "probes", "focus_across_resize", "keyboard_order",
           "disabled_states", "rapid_dismissal"}


def run(browser, origin, assets, check, viewport, scheme, capture=None):
    host = Operator(traces=check.__name__ in CAPABLE)
    if check in (empty, partial_outage):
        host.logs = {"reader": [], "writer": []}
    if check in (partial_outage, safe_areas):
        host.status["writer"] = 503
    if check is loading:
        host.hold = "writer"
    if check is recovery:
        host.status[INDEX] = 503
    if check in (bound, eviction):
        host.logs = {
            writer: [record(i, i, f"Entry {i:03}") for i in range(offset, 330, 2)]
            for writer, offset in (("reader", 0), ("writer", 1))
        }
    context = browser.new_context(viewport=viewport, color_scheme=scheme, has_touch=True, timezone_id="UTC")
    try:
        page = context.new_page()
        page.set_default_timeout(5000)
        page.clock.install()
        page.add_init_script("""
            let testHidden = false;
            for (const key of ['hidden', 'visibilityState']) {
                Object.defineProperty(document, key, {
                    get: () => key === 'hidden' ? testHidden : testHidden ? 'hidden' : 'visible',
                });
            }
            window.setTestHidden = (hidden) => {
                testHidden = hidden;
                document.dispatchEvent(new Event('visibilitychange'));
            };
            Object.defineProperty(navigator, 'clipboard', {
                value: { async writeText(value) {
                    if (window.testClipboardRefused) throw new Error('Test clipboard refusal');
                    window.testClipboard = value;
                } },
            });
        """)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(f"{response.status} {response.url}")
                if response.status >= 400 and not response.url.startswith((f"{origin}/api/", f"{origin}{PROBE}")) else None)
        context.route("**/*", lambda route: host.route(route, origin, assets))
        page.goto(f"{origin}{MOUNT}")
        if check.__name__ in CAPABLE:
            # Even a trace provider opens Logs. Enter the trace fixtures through real navigation.
            expect(item(page, "log-search")).to_be_visible()
            show_sidebar(page)
            item(page, "nav-traces").tap()
            expect(item(page, "trace-list")).to_be_visible()
        if check in (layout, trace_layout):
            check(page, host, capture)
        else:
            check(page, host)
        background = item(page, "workspace").evaluate("""el => {
          for (const surface of [el, document.body, document.documentElement]) {
            const color = getComputedStyle(surface).backgroundColor;
            if (color !== 'rgba(0, 0, 0, 0)') return color;
          }
          return '';
        }""")
        red, green, blue = map(int, re.findall(r"\d+", background)[:3])
        assert (max(red, green, blue) < 128) == (scheme == "dark"), background
        assert not host.rejected, host.rejected
        # Only a provider that reports trace reads is asked for them.
        assert host.capable or not host.trace_requests, host.trace_requests
        assert page.evaluate("localStorage.length === 0 && sessionStorage.length === 0")
        # Only a provider that reports probes is asked to run one.
        assert host.probes or not host.probe_requests, host.probe_requests
        if check in (probes, disabled_states):
            # Render Error breaks the page on purpose (story 013); nothing else may fail.
            errors = [error for error in errors if "on purpose" not in error]
        assert not errors, errors
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--browser-executable", type=Path)
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    if not (args.public_dir / "index.html").is_file():
        parser.error("the extracted public directory is missing index.html")
    assets = {
        f"{MOUNT}/{asset.relative_to(args.public_dir).as_posix()}"
        for asset in args.public_dir.rglob("*") if asset.is_file()
    }
    cases = [(check, WIDE, "light") for check in (
        browse, filters, copy_details, refresh, visibility, loading, recovery, partial_outage, empty, bound, eviction,
        revoked_writer, revoked_session,
    )] + [(layout, {"width": width, "height": height}, scheme)
          for width, height in VIEWPORTS for scheme in ("light", "dark")] + [
        (check, WIDE, "light") for check in (traces_card, trace_filters, log_to_trace, focus_across_resize, keyboard_order,
                                             disabled_states)] + [
        (rapid_dismissal, {"width": width, "height": height}, "light") for width, height in ((1100, 700), (834, 1210), (402, 874))] + [
        (probes, {"width": width, "height": height}, "light") for width, height in ((1100, 700), (834, 1210), (402, 874))] + [
        (safe_areas, {"width": 874, "height": 402}, "light")] + [
        (trace_layout, {"width": width, "height": height}, scheme) for width, height in VIEWPORTS for scheme in ("light", "dark")]
    failures = []
    with serve(args.public_dir) as origin, sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch(executable_path=args.browser_executable)
        try:
            for check, viewport, scheme in cases:
                label = f"{args.browser}: {check.__name__} ({viewport['width']}, {scheme})"
                try:
                    prefix = "trace-" if check is trace_layout else ""
                    capture = args.screenshots and args.screenshots / f"{prefix}{viewport['width']}-{scheme}.png"
                    run(browser, origin, assets, check, viewport, scheme, capture)
                    print(f"{label} passed", flush=True)
                except Exception as failure:
                    failures.append(f"{label}\n{failure}")
        finally:
            browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
