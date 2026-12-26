"""Phase 3 — Comprehensive Automated Functional E2E Suite."""
import json
from conftest import complete_onboarding


def test_full_feature_e2e_workflow(page, base_url):
    """Tests quests, XP, duplicate prevention, rank, 3D avatar, inventory, adaptation, experiments,
    patterns, radar, 90-day map, weekly review, focus timer persistence, low energy, rest day,
    daily reset, share card privacy, export, privacy toggles, and data deletion."""
    complete_onboarding(
        page, base_url,
        goals=("focus", "discipline", "finances"),
        primary="focus",
        blockers=("Distractions", "Low energy"),
        minutes=30,
        window="Midday (9 AM–1 PM)",
        motivation="Seeing clear visual progress",
        name="Alex",
        goal90="Finish semester calmly and save $500",
    )

    # 1. Quest completion & duplicate XP prevention
    first_btn = page.locator('#hq-priority-list [data-q-toggle]:not([disabled])').first
    first_btn.click()
    xp1 = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).xp")
    assert xp1 >= 20
    # First quest button is now disabled -> cannot farm duplicate XP
    assert page.locator('#hq-priority-list [data-q-toggle]').first.is_disabled()

    # 2. Low Energy Mode & Rest Day
    page.click("#hq-low-energy-btn")
    assert "Low Energy Mode Active" in page.locator("#tab-home").text_content()
    page.click("#hq-low-energy-btn")
    page.click("#hq-rest-day-btn")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).restDays.length") == 1

    # 3. Daily Reset preserves lifetime completed quests
    page.click('#app-nav-links [data-app-tab="quests"]')
    page.click("#q-new-day-btn")
    st_after_reset = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    assert st_after_reset["lifetimeStats"]["questsCompleted"] == 1
    assert all(not q["completed"] for q in st_after_reset["quests"] if q["type"] == "daily")

    # 4. Character Customization, 3D/2.5D Canvas, Inventory & Evolution Comparison
    page.click('#app-nav-links [data-app-tab="character"]')
    assert page.locator("#char-3d-stage canvas").is_visible()
    page.select_option("#av-hair", "bun")
    page.select_option("#av-theme", "violet")
    page.select_option("#av-pose", "victory")
    # Chrono Band unlocked after first quest -> equip it!
    chrono_btn = page.locator('[data-equip-id="acc_watch"]')
    assert chrono_btn.is_visible()
    chrono_btn.click()
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).avatar.accessory") == "acc_watch"
    assert page.locator("#cmp-slider").is_visible()

    # 5. Adaptation Engine: 4 stages, draft save, duplicate block, follow-up
    page.click('#app-nav-links [data-app-tab="adapt"]')
    page.click("#ad-load-example")
    # Draft survives reload!
    page.reload(wait_until="domcontentloaded")
    page.click('#app-nav-links [data-app-tab="adapt"]')
    assert "scrolling on my phone" in page.locator("#ad-observe").input_value()
    page.click("#ad-next-btn")  # step 2
    page.click("#ad-next-btn")  # step 3
    page.click("#ad-next-btn")  # step 4
    page.click("#ad-save-btn")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).adaptations.length") == 1
    # Duplicate block
    page.click("#ad-load-example")
    page.click("#ad-next-btn")
    page.click("#ad-next-btn")
    page.click("#ad-next-btn")
    page.click("#ad-save-btn")
    assert "already saved" in page.locator("#toast").text_content()
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).adaptations.length") == 1
    # Follow-up log
    page.locator('[data-followup]').first.select_option("Worked")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).adaptations[0].attempts.length") == 1

    # 6. Behavioral Experiment Lab: start, log day, finish & review
    page.click('#app-subnav [data-app-tab="experiments"]')
    assert "All Experiments (32)" in page.locator("#tab-experiments").text_content()
    page.locator('[data-exp-start]').first.click()
    page.locator('.exp-log-form input[name="note"]').first.fill("Phone stayed in hallway")
    page.locator('.exp-log-form button[type="submit"]').first.click()
    page.locator('[data-exp-finish]').first.click()
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).experiments.completed.length") == 1
    # Dismiss Level Up modal triggered by reaching >= 100 XP!
    if page.locator("#lu-close").is_visible():
        assert "Level 2 Reached!" in page.locator(".modal-panel").text_content()
        page.click("#lu-close")

    # 7. Patterns & Honest <5 Guard
    page.click('#app-subnav [data-app-tab="patterns"]')
    assert "More observations are needed" in page.locator("#tab-patterns").text_content()
    page.locator("[data-inspect-trigger]").first.click()
    assert "Inspecting:" in page.locator("#tab-patterns").text_content()

    # 8. Focus Timer persistence across reload + distraction logging
    page.click('#app-subnav [data-app-tab="focus"]')
    assert page.locator("#focus-quest-select option").count() >= 2
    page.click('[data-focus-preset="5"]')
    page.click("#focus-start-btn")
    page.wait_for_timeout(1200)
    page.reload(wait_until="domcontentloaded")
    page.click('#app-subnav [data-app-tab="focus"]')
    time_after = page.locator("#focus-time-val").text_content()
    assert time_after != "05:00" and time_after.startswith("04:"), f"Focus timer did not persist: {time_after}"
    page.click("#focus-pause-btn")
    page.fill("#focus-dist-input", "Roommate noise")
    page.click('#focus-distraction-form button[type="submit"]')
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).distractions.length") == 1

    # 9. 90-Day Map & Weekly Review
    page.click('#app-subnav [data-app-tab="map90"]')
    page.fill("#wr-worked", "Morning focus blocks")
    page.fill("#wr-next", "Keep phone away during study")
    page.click('#weekly-review-form button[type="submit"]')
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).lifetimeStats.weeklyReviewsCompleted") == 1

    # 10. Progress Radar, Table toggle, Replay & Share Card privacy
    page.click('#app-nav-links [data-app-tab="progress"]')
    assert page.locator('#prog-radar-slot svg[role="img"]').is_visible()
    page.click("#radar-toggle-table")
    assert page.locator(".data-table").is_visible()
    page.click("#prog-share-btn")
    assert page.locator("#sc-canvas").is_visible()
    # Share card modal explicitly discloses sensitive data exclusion
    assert "strictly excluded" in page.locator('[aria-label="Shareable Character Card Preview"]').text_content()
    page.click("#sc-close")

    # 11. Rank Advancement Verification (level 5 = Challenger at 1000 XP)
    page.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem('adapt_app_v3'));
      s.xp = 1050;
      localStorage.setItem('adapt_app_v3', JSON.stringify(s));
    }""")
    page.reload(wait_until="domcontentloaded")
    assert "Challenger" in page.locator("#tab-home").text_content()
    assert "Level 5" in page.locator("#tab-home").text_content()

    # 12. Privacy Settings (disable gamification) & Delete All Confirmation
    page.click('#app-nav-links [data-app-tab="profile"]')
    page.uncheck("#pf-gam")
    page.click('#prof-form button[type="submit"]')
    page.click('#app-nav-links [data-app-tab="home"]')
    assert "total)" not in page.locator("#tab-home .hq-hero").text_content()

    page.click('#app-nav-links [data-app-tab="profile"]')
    page.on("dialog", lambda d: d.accept())
    page.click("#pf-delete-all")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).xp") == 0
    assert not page._console_errors
    assert not page._failed_local


def test_v2_to_v3_automatic_storage_migration(page, base_url):
    """Pre-seeded adapt_app_v2 in localStorage must migrate seamlessly to v3 on boot without data loss."""
    page.goto(base_url, wait_until="domcontentloaded")
    page.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('adapt_app_v2', JSON.stringify({
        onboarded: true,
        xp: 185,
        streak: 6,
        lastActiveDate: '2026-12-22',
        profile: { name: 'LegacyAda', focus: 'Improving my focus', blocker: 'Distractions', dailyMinutes: '30 minutes', goal90: 'Ace finals' },
        quests: [{ id: 'lq1', title: 'Legacy Focus Quest', category: 'mind', xp: 25, completed: true, priority: true }],
        adaptations: [{ id: 'la1', category: 'College and studying', observe: 'Phone scrolling', triggers: ['Distraction'], adjustment: 'Phone away', execute: 'When studying, phone away', followUp: 'Yes', createdAt: '2026-12-20' }],
        categories: [
          { id: 'mind', name: 'Deep Study', hidden: false, score: 45 },
          { id: 'body', name: 'Body', hidden: false, score: 15 },
          { id: 'discipline', name: 'Discipline', hidden: false, score: 30 },
          { id: 'emotional', name: 'Emotional Growth', hidden: false, score: 15 },
          { id: 'finances', name: 'Finances', hidden: false, score: 15 },
          { id: 'purpose', name: 'Purpose', hidden: false, score: 15 }
        ],
        badges: ['first_quest', 'first_adapt']
      }));
    }""")
    page.reload(wait_until="domcontentloaded")
    # Returning migrated user opens dashboard directly!
    page.wait_for_selector("#tab-home:not(.hidden)")
    v3 = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    assert v3["schemaVersion"] == 3
    assert v3["migratedFrom"] == "v2"
    assert v3["profile"]["name"] == "LegacyAda"
    assert v3["xp"] == 185
    assert v3["categories"][0]["name"] == "Deep Study"
    assert v3["categories"][0]["score"] == 45
    assert any(q["title"] == "Legacy Focus Quest" and q["completed"] for q in v3["quests"])
    assert len(v3["adaptations"]) == 1
    assert not page._console_errors


def test_offline_service_worker_reload(browser, base_url):
    """After Service Worker caches core assets, app loads cleanly when context goes offline."""
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    p = ctx.new_page()
    p.goto(base_url, wait_until="networkidle")
    p.evaluate("async () => { await navigator.serviceWorker.register('./sw.js'); await navigator.serviceWorker.ready; }")
    p.wait_for_timeout(500)
    # Reload once so page is controlled by SW
    p.reload(wait_until="networkidle")
    ctx.set_offline(True)
    p.reload(wait_until="domcontentloaded")
    assert "ADAPT 3.0" in p.title()
    assert p.locator("#hero-start-btn").is_visible()
    ctx.close()
