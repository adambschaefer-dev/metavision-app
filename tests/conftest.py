"""Shared Playwright + local HTTP server fixtures for ADAPT 3.0 QA Suite.
Uses a fresh random localhost port and isolated browser contexts so real user
storage is never touched and stale Service Workers never interfere.
"""
import functools
import http.server
import socketserver
import threading
from pathlib import Path
import pytest
from playwright.sync_api import sync_playwright

APP_ROOT = Path(__file__).resolve().parent.parent
SCREENSHOT_DIR = APP_ROOT / "tests" / "screenshots"
SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ReusableThreadingServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


@pytest.fixture(scope="session")
def base_url():
    handler = functools.partial(QuietHandler, directory=str(APP_ROOT))
    httpd = ReusableThreadingServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{port}"
    httpd.shutdown()
    httpd.server_close()


@pytest.fixture(scope="session")
def pw():
    with sync_playwright() as p:
        yield p


@pytest.fixture(scope="session")
def browser(pw):
    b = pw.chromium.launch(headless=True)
    yield b
    b.close()


@pytest.fixture
def page(browser, base_url):
    context = browser.new_context(viewport={"width": 1440, "height": 900})
    p = context.new_page()
    p.set_default_timeout(12000)
    console_errors = []
    failed_local = []

    p.on("pageerror", lambda err: console_errors.append(f"PAGEERROR: {err}"))
    p.on("console", lambda msg: console_errors.append(f"CONSOLE {msg.type}: {msg.text}") if msg.type == "error" else None)
    p.on(
        "response",
        lambda resp: failed_local.append(f"{resp.status} {resp.url}")
        if resp.url.startswith(base_url) and resp.status >= 400
        else None,
    )

    p._console_errors = console_errors
    p._failed_local = failed_local
    p._base_url = base_url
    yield p
    context.close()


def complete_onboarding(
    page,
    base_url,
    goals=("focus",),
    primary=None,
    blockers=("Distractions",),
    minutes=15,
    window=None,
    motivation=None,
    name="TestUser",
    goal90="Stay consistent for 90 days",
    custom_goal="",
):
    page.goto(base_url, wait_until="domcontentloaded")
    page.locator("#hero-start-btn").click()
    page.wait_for_selector("#ob-panel")

    # Step 1: Goals
    for g in goals:
        page.locator(f'[data-ob-goal="{g}"]').click()
    if "custom" in goals and custom_goal:
        page.fill("#ob-custom-goal", custom_goal)
    page.click("#ob-next")

    # Step 2: Primary focus
    if primary:
        page.locator(f'[data-ob-primary="{primary}"]').click()
    page.click("#ob-next")

    # Step 3: Blockers
    for bl in blockers:
        page.locator(f'[data-ob-blocker="{bl}"]').click()
    page.click("#ob-next")

    # Step 4: Daily time budget
    page.locator(f'[data-ob-time="{minutes}"]').click()
    page.click("#ob-next")

    # Step 5: Productive window
    if window:
        page.locator(f'[data-ob-win="{window}"]').click()
    page.click("#ob-next")

    # Step 6: Motivation
    if motivation:
        page.locator(f'[data-ob-mot="{motivation}"]').click()
    page.click("#ob-next")

    # Step 7: Name & 90-day goal
    if name is not None:
        page.fill("#ob-name", name)
    if goal90 is not None:
        page.fill("#ob-goal90", goal90)
    page.click("#ob-next")
    page.wait_for_selector("#tab-home:not(.hidden)")
