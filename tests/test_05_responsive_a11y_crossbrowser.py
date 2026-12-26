"""Phase 5 — Responsive (8 Widths), Accessibility, Reduced Motion, Fallback & Cross-Browser Tests."""
import pytest
from conftest import SCREENSHOT_DIR, complete_onboarding

VIEWPORTS = [
    (320, 640),
    (375, 812),
    (390, 844),
    (430, 932),
    (768, 1024),
    (1024, 768),
    (1440, 900),
    (1920, 1080),
]


@pytest.mark.parametrize("w,h", VIEWPORTS, ids=[f"{w}x{h}" for w, h in VIEWPORTS])
def test_responsive_zero_horizontal_overflow(browser, base_url, w, h):
    ctx = browser.new_context(viewport={"width": w, "height": h})
    p = ctx.new_page()
    p.goto(base_url, wait_until="domcontentloaded")
    # Landing page overflow check
    ov_landing = p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    assert ov_landing <= 1, f"Landing horizontal overflow at {w}px: +{ov_landing}px"

    # Enter Demo Mode to test full app shell across widths
    p.click("#hero-demo-btn")
    p.wait_for_selector("#tab-home:not(.hidden)")
    ov_home = p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    assert ov_home <= 1, f"Home HQ horizontal overflow at {w}px: +{ov_home}px"

    # Check Character, Adapt, Focus, Patterns
    for tab in ("character", "adapt", "focus", "patterns"):
        p.click(f'#app-subnav [data-app-tab="{tab}"]')
        p.wait_for_selector(f"#tab-{tab}:not(.hidden)")
        ov = p.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        assert ov <= 1, f"Tab '{tab}' horizontal overflow at {w}px: +{ov}px"

    # Capture QA screenshots at 1440x900 and 390x844
    if w == 1440:
        p.click('#app-subnav [data-app-tab="home"]')
        p.wait_for_timeout(300)
        p.screenshot(path=str(SCREENSHOT_DIR / "qa_desktop_1440_home.png"))
        p.click('#app-subnav [data-app-tab="character"]')
        p.wait_for_timeout(400)
        p.screenshot(path=str(SCREENSHOT_DIR / "qa_desktop_1440_character.png"))
        p.click('#app-subnav [data-app-tab="adapt"]')
        p.wait_for_timeout(200)
        p.screenshot(path=str(SCREENSHOT_DIR / "qa_desktop_1440_adapt.png"))
    elif w == 390:
        p.click('#app-subnav [data-app-tab="home"]')
        p.wait_for_timeout(300)
        p.screenshot(path=str(SCREENSHOT_DIR / "qa_mobile_390_home.png"))
        p.click('#app-subnav [data-app-tab="character"]')
        p.wait_for_timeout(400)
        p.screenshot(path=str(SCREENSHOT_DIR / "qa_mobile_390_character.png"))

    ctx.close()


def test_accessibility_keyboard_skip_link_and_reduced_motion(browser, base_url):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    p = ctx.new_page()
    p.goto(base_url, wait_until="domcontentloaded")
    # Tab to skip link and verify it receives focus
    p.keyboard.press("Tab")
    focused_cls = p.evaluate("() => document.activeElement?.className || ''")
    assert "skip-link" in focused_cls

    # Verify all buttons on landing have accessible names
    unnamed = p.evaluate("""() => Array.from(document.querySelectorAll('button')).filter(b => {
      const style = getComputedStyle(b);
      if (style.display === 'none' || b.offsetParent === null) return false;
      return !(b.textContent.trim() || b.getAttribute('aria-label'));
    }).length""")
    assert unnamed == 0

    # Verify reduced-motion media query matches
    assert p.evaluate("() => window.matchMedia('(prefers-reduced-motion: reduce)').matches") is True
    ctx.close()


def test_webgl_unsupported_fallback_renders_cleanly(browser, base_url):
    """Simulate a device without WebGL support; Character must smoothly fall back to Interactive 2.5D."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    p = ctx.new_page()
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script("""
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (type && type.includes('webgl')) return null;
        return orig.call(this, type, ...args);
      };
    """)
    p.goto(base_url, wait_until="domcontentloaded")
    p.click("#hero-demo-btn")
    p.click('#app-subnav [data-app-tab="character"]')
    p.wait_for_timeout(500)
    assert "Interactive 2.5D" in p.locator("#char-3d-stage .av-mode-badge").text_content()
    assert not errors
    ctx.close()


@pytest.mark.parametrize("engine_name", ["chromium", "firefox", "webkit"])
def test_cross_browser_smoke(pw, base_url, engine_name):
    """Verify Landing, Onboarding, Home HQ, and Character load cleanly across Chromium, Firefox, and WebKit."""
    b = getattr(pw, engine_name).launch(headless=True)
    try:
        ctx = b.new_context(viewport={"width": 1280, "height": 800})
        p = ctx.new_page()
        p.set_default_timeout(15000)
        errs = []
        p.on("pageerror", lambda e: errs.append(str(e)))
        complete_onboarding(p, base_url, goals=("focus",), minutes=15, name=f"User_{engine_name}")
        assert f"User_{engine_name}" in p.locator("#tab-home").text_content()
        p.click('#app-nav-links [data-app-tab="character"]')
        assert p.locator("#char-3d-stage canvas").is_visible()
        assert not errs, f"{engine_name} page errors: {errs}"
        ctx.close()
    finally:
        b.close()
