"""Phase 1 — Regression Tests for All 6 Confirmed Bugs."""
import json
from pathlib import Path
from conftest import complete_onboarding


def test_bug1_edit_onboarding_preserves_custom_and_completed_quests(page, base_url):
    """Editing onboarding goals must NOT delete unfinished custom quests or duplicate completed quests."""
    complete_onboarding(page, base_url, goals=("focus",), minutes=15, name="Jordan")

    # Add a custom unfinished quest
    page.click('#app-nav-links [data-app-tab="quests"]')
    page.fill('#q-add-form input[name="title"]', "Write scholarship essay outline")
    page.click('#q-add-form button[type="submit"]')

    # Complete one quest to earn XP
    page.locator('#tab-quests [data-q-toggle]:not([disabled])').first.click()
    before_state = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    xp_before = before_state["xp"]
    completed_before = [q["title"] for q in before_state["quests"] if q["completed"]]
    assert xp_before > 0
    assert len(completed_before) == 1

    # Add a second custom unfinished quest so we verify unfinished custom quests survive
    page.fill('#q-add-form input[name="title"]', "Call financial aid office")
    page.click('#q-add-form button[type="submit"]')

    # Edit onboarding goals via Profile -> Edit Multi-Goals
    page.click('#app-nav-links [data-app-tab="profile"]')
    page.click("#pf-edit-goals")
    page.wait_for_selector("#ob-panel")
    # Add finances as a second goal
    page.click('[data-ob-goal="finances"]')
    for _ in range(6):
        page.click("#ob-next")
    page.click("#ob-next")  # Save Updated Goals
    page.wait_for_selector("#tab-home:not(.hidden)")

    after_state = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    titles_after = [q["title"] for q in after_state["quests"]]
    completed_after = [q["title"] for q in after_state["quests"] if q["completed"]]

    assert "Call financial aid office" in titles_after, "Unfinished custom quest was deleted!"
    assert "Write scholarship essay outline" in titles_after, "Completed custom quest was deleted!"
    assert after_state["xp"] == xp_before, "XP changed when editing onboarding!"
    assert len(completed_after) == len(set(completed_after)), "Duplicate completed quests created!"
    assert len(completed_after) == len(completed_before)


def test_bug2_backup_importer_rejects_incomplete_json_and_supports_preview_recovery(page, base_url, tmp_path):
    """Backup importer must reject {'quests': []}, show preview/confirmation, and save recovery snapshot."""
    complete_onboarding(page, base_url, goals=("academics",), minutes=15, name="Maya")
    page.click('#app-nav-links [data-app-tab="quests"]')
    page.locator('#tab-quests [data-q-toggle]:not([disabled])').first.click()
    orig_state = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")

    page.click('#app-nav-links [data-app-tab="profile"]')

    # 1. Incomplete JSON with only {"quests": []} must be rejected without mutating state
    bad_file = tmp_path / "incomplete.json"
    bad_file.write_text(json.dumps({"quests": []}), encoding="utf-8")
    page.set_input_files("#pf-import", str(bad_file))
    page.wait_for_function("() => document.querySelector('#toast')?.textContent.includes('Incomplete or invalid')")
    assert page.locator('[aria-label="Confirm Backup Import"]').count() == 0
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).profile.name") == "Maya"
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).xp") == orig_state["xp"]

    # 2. Unsupported future schema version must be rejected
    future_file = tmp_path / "future.json"
    future_file.write_text(json.dumps({"schemaVersion": 99, "data": orig_state}), encoding="utf-8")
    page.set_input_files("#pf-import", str(future_file))
    page.wait_for_function("() => document.querySelector('#toast')?.textContent.includes('Unsupported backup schemaVersion')")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).profile.name") == "Maya"

    # 3. Valid backup triggers Preview + Confirmation modal + saves pre-import recovery
    valid_backup = dict(orig_state)
    valid_backup["profile"] = dict(orig_state["profile"], name="RestoredUser")
    valid_backup["xp"] = 250
    good_file = tmp_path / "valid_v3.json"
    good_file.write_text(json.dumps({"app": "ADAPT", "schemaVersion": 3, "exportedAt": "2026-12-26T12:00:00Z", "data": valid_backup}), encoding="utf-8")
    page.set_input_files("#pf-import", str(good_file))

    modal = page.locator('[aria-label="Confirm Backup Import"]')
    assert modal.is_visible()
    assert "RestoredUser" in modal.text_content()
    assert "250 Total XP" in modal.text_content()

    # Cancel first -> nothing changes
    page.click("#imp-cancel")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).profile.name") == "Maya"

    # Confirm -> applies import and creates recovery snapshot
    page.set_input_files("#pf-import", str(good_file))
    page.click("#imp-confirm")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).profile.name") == "RestoredUser"
    assert page.evaluate("() => Boolean(localStorage.getItem('adapt_app_v3_pre_import_recovery'))") is True

    # Restore pre-import recovery backup
    page.on("dialog", lambda d: d.accept())
    page.click("#pf-restore-recovery")
    assert page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3')).profile.name") == "Maya"


def test_bug3_returning_user_auto_reopens_dashboard_on_refresh(page, base_url):
    """Returning onboarded user must land directly on Home HQ after reload, with explicit Landing button."""
    complete_onboarding(page, base_url, goals=("career",), minutes=15, name="Sam")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#tab-home:not(.hidden)")
    assert "Sam" in page.locator("#tab-home").text_content()

    # Explicit option to revisit Landing and return to Dashboard
    page.click("#nav-back-landing-btn")
    page.wait_for_selector("#landing-view:not(.hidden)")
    assert "Open Dashboard" in page.locator("#nav-start-btn").text_content()
    page.click("#nav-start-btn")
    page.wait_for_selector("#tab-home:not(.hidden)")


def test_bug4_single_goal_user_receives_zero_unrelated_fitness_recommendations(page, base_url):
    """User selecting ONLY finances must not get fitness/workout quests or fitness experiment recommendations."""
    complete_onboarding(page, base_url, goals=("finances",), blockers=("Stress or overwhelm",), minutes=15, name="Taylor")

    st = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    for q in st["quests"]:
        low = q["title"].lower()
        assert "fitness" not in low and "workout" not in low and "movement" not in low and "gym" not in low, f"Unrelated fitness quest: {q['title']}"
        assert q["category"] != "body", f"Unexpected body category quest for finances-only user: {q}"

    # Also verify Experiment Lab top 3 recommendations exclude fitness
    page.click('#app-subnav [data-app-tab="experiments"]')
    rec_text = page.locator("#tab-experiments").text_content().split("All Experiments")[0].lower()
    assert "gym" not in rec_text and "walk" not in rec_text and "hydration" not in rec_text


def test_bug5_fresh_onboarding_starts_completely_blank(page, base_url):
    """New users must start onboarding with zero preselected goals, blockers, or time budgets."""
    page.goto(base_url, wait_until="domcontentloaded")
    page.click("#hero-start-btn")
    page.wait_for_selector("#ob-panel")

    assert page.locator('[data-ob-goal].selected').count() == 0, "Goals should start blank!"
    assert "0 selected" in page.locator("#ob-panel").text_content()

    # Clicking Next with 0 goals must be blocked
    page.click("#ob-next")
    assert "Step 1 of 7" in page.locator("#ob-panel").text_content()

    # Select 1 goal, advance to blockers (Step 3) -> verify 0 preselected blockers
    page.click('[data-ob-goal="academics"]')
    page.click("#ob-next")  # Step 2
    page.click("#ob-next")  # Step 3 (blockers)
    assert page.locator('[data-ob-blocker].selected').count() == 0, "Blockers should start blank!"

    # Advance to time budget (Step 4) -> verify 0 preselected time options & blocks advancing without choice
    page.click("#ob-next")
    assert page.locator('[data-ob-time].selected').count() == 0, "Time budget should start blank!"
    page.click("#ob-next")
    assert "Step 4 of 7" in page.locator("#ob-panel").text_content()


def test_bug6_service_worker_preserves_unrelated_same_origin_caches(page, base_url):
    """Service Worker activation must delete only obsolete ADAPT caches and preserve other apps' caches."""
    page.goto(base_url, wait_until="domcontentloaded")
    # Unregister any SW started on boot, seed unrelated + obsolete ADAPT caches, then re-register SW
    result = page.evaluate("""async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      for (const r of regs) await r.unregister();
      const existing = await caches.keys();
      for (const k of existing) await caches.delete(k);

      await caches.open('other-app-cache-v1');
      await caches.open('adapt-app-_-v0-obsolete');

      // Register with a fresh query param so Chromium runs full install -> activate lifecycle
      const reg = await navigator.serviceWorker.register('./sw.js?qa_cache_test=1');
      await new Promise((resolve) => {
        const sw = reg.installing || reg.waiting || reg.active;
        if (!sw || sw.state === 'activated') return resolve();
        sw.addEventListener('statechange', () => {
          if (sw.state === 'activated') resolve();
        });
        setTimeout(resolve, 3000);
      });
      await new Promise(r => setTimeout(r, 400));
      const keys = await caches.keys();
      return {
        keys,
        hasOther: keys.includes('other-app-cache-v1'),
        hasObsolete: keys.includes('adapt-app-_-v0-obsolete'),
        hasActiveAdapt: keys.some(k => k.startsWith('adapt-app-') && k.endsWith('v3-r3'))
      };
    }""")
    assert result["hasOther"] is True, f"SW deleted unrelated cache! Keys: {result['keys']}"
    assert result["hasObsolete"] is False, f"SW failed to prune obsolete ADAPT cache! Keys: {result['keys']}"
    assert result["hasActiveAdapt"] is True, f"Active ADAPT v3-r3 cache missing! Keys: {result['keys']}"
    assert not page._console_errors
    assert not page._failed_local
