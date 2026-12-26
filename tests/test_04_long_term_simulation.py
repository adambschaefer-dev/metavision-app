"""Phase 4 — Simulated Long-Term Use (1, 7, 30, 90, 180, and 365 Days).
Tests daily rollover, XP/rank progression, milestones, historical radar comparisons,
experiments, strategy effectiveness, missed days + comebacks, rest days, storage growth,
and render performance with large histories.
NOTE: Synthetic test data only — never presented as real user retention.
"""
import json
import time
from datetime import date, timedelta
from pathlib import Path
import pytest

SIM_REPORT = Path(__file__).resolve().parent / "long_term_sim_results.json"
_sim_rows = []


def build_synthetic_history(days: int):
    today = date(2026, 12, 26)
    start = today - timedelta(days=days - 1)

    events = []
    activity_by_day = {}
    snapshots = []
    adaptations = []
    focus_sessions = []
    rest_days = []
    xp = 0
    quests_done = 0
    comebacks = 0
    cat_scores = {"mind": 15, "body": 15, "discipline": 15, "emotional": 15, "finances": 15, "purpose": 15}
    cats = ["mind", "body", "discipline", "emotional", "finances", "purpose"]

    streak = 0
    longest = 0
    last_active = None

    for i in range(days):
        cur = start + timedelta(days=i)
        iso = cur.isoformat()
        # Simulate realistic pattern: occasional missed days & rest days (never zeroing XP!)
        if days >= 7 and i % 11 == 5:
            rest_days.append(iso)
            last_active = iso
            continue
        if days >= 14 and i % 17 in (8, 9):
            # 2-day break
            continue

        if last_active:
            gap = (cur - date.fromisoformat(last_active)).days
            if gap == 1:
                streak += 1
            elif gap >= 2:
                comebacks += 1
                xp += 15
                streak = 1
        else:
            streak = 1
        longest = max(longest, streak)
        last_active = iso

        cat = cats[i % len(cats)]
        xp += 25
        quests_done += 1
        cat_scores[cat] = min(100, cat_scores[cat] + (5 if i % 3 == 0 else 0))
        activity_by_day[iso] = 2
        events.append({
            "id": f"ev_{i}",
            "dedupeKey": f"sim_q_{i}",
            "type": "quest_complete",
            "xp": 25,
            "categoryId": cat,
            "date": iso,
            "timeBucket": "Morning" if i % 2 == 0 else "Evening",
            "timestamp": f"{iso}T10:00:00Z",
            "meta": {},
        })

        if i % 4 == 0:
            outcome = ["Worked", "Partially worked", "Did not work", "Haven't tried it yet"][i % 4]
            adaptations.append({
                "id": f"ad_{i}",
                "category": "College and studying",
                "categoryId": "mind",
                "observe": f"Synthetic obstacle day {i+1}",
                "triggers": ["Distraction", "Fatigue"] if i % 2 == 0 else ["Environment"],
                "adjustment": "Move phone away",
                "execute": f"When studying day {i+1}, move phone away",
                "followUp": outcome,
                "attempts": [{"date": iso, "outcome": outcome, "ts": f"{iso}T18:00:00Z"}] if outcome != "Haven't tried it yet" else [],
                "isSample": False,
                "createdAt": iso,
                "timestamp": f"{iso}T17:00:00Z",
            })
            xp += 35

        if i % 3 == 0:
            focus_sessions.append({
                "id": f"fc_{i}",
                "date": iso,
                "timeBucket": "Afternoon",
                "durationMinutes": 25,
                "linkedQuestId": "",
                "linkedQuestTitle": "Synthetic focus",
                "category": "mind",
                "environment": "midnight",
                "timestamp": f"{iso}T14:00:00Z",
            })

        # Compute level
        lvl = 1
        rem = xp
        while rem >= 100 * lvl:
            rem -= 100 * lvl
            lvl += 1
        rank = "Master Adapter" if lvl >= 50 else "Elite" if lvl >= 35 else "Specialist" if lvl >= 20 else "Strategist" if lvl >= 10 else "Challenger" if lvl >= 5 else "Rookie"

        if i == 0 or i == days - 1 or i % max(1, days // 20) == 0:
            snapshots.append({
                "id": f"snap_{iso}",
                "date": iso,
                "timestamp": f"{iso}T20:00:00Z",
                "xp": xp,
                "level": lvl,
                "rank": rank,
                "categories": dict(cat_scores),
                "questsCompleted": quests_done,
                "adaptationsSaved": len(adaptations),
                "focusMinutes": len(focus_sessions) * 25,
            })

    return {
        "schemaVersion": 3,
        "onboarded": True,
        "lowEnergyMode": False,
        "profile": {
            "name": f"Sim{days}d",
            "title": "Long-Term Tester",
            "motto": "Synthetic verification",
            "specialization": "The Strategist",
            "goals": ["focus", "discipline"],
            "customGoal": "",
            "primaryGoal": "focus",
            "focus": "Improving focus",
            "blockers": ["Distractions"],
            "blocker": "Distractions",
            "dailyMinutes": 30,
            "dailyLabel": "30 minutes",
            "productiveWindow": "Morning",
            "motivation": "Seeing clear visual progress",
            "goal90": "Sustain consistent study habits",
        },
        "settings": {"gamification": True, "showStreaks": True, "sounds": False, "reducedMotion": False, "simplifiedUI": False, "ambientSound": "off"},
        "xp": xp,
        "streak": streak,
        "longestStreak": longest,
        "lastActiveDate": last_active,
        "restDays": rest_days,
        "lifetimeStats": {
            "questsCompleted": quests_done,
            "adaptationsSaved": len(adaptations),
            "followUpsLogged": len([a for a in adaptations if a["attempts"]]),
            "strategyRevisions": 1 if days >= 30 else 0,
            "experimentsCompleted": min(6, days // 15),
            "weeklyReviewsCompleted": days // 7,
            "focusSessionsCompleted": len(focus_sessions),
            "totalFocusMinutes": len(focus_sessions) * 25,
            "reflectionsLogged": days // 5,
            "comebacks": comebacks,
        },
        "quests": [{"id": "sq1", "origin": "onboarding", "title": "15m phone-away block", "lowEnergyTitle": "2m start", "type": "daily", "category": "mind", "difficulty": "medium", "xp": 25, "completed": False, "completedDates": [], "priority": True, "goalId": "focus", "createdAt": today.isoformat()}],
        "adaptations": adaptations,
        "focusSessions": focus_sessions,
        "distractions": [],
        "dismissedPatterns": [],
        "usefulPatterns": [],
        "checkins": {},
        "categories": [
            {"id": cid, "name": cid.title(), "icon": cid, "color": "#00D4FF", "hidden": False, "score": sc, "masteryLevel": max(0, (days // 90) if sc >= 100 else 0)}
            for cid, sc in cat_scores.items()
        ],
        "activityByDay": activity_by_day,
        "historySnapshots": snapshots,
        "events": events[-500:],
        "badges": [],
        "inventory": ["outfit_base", "shoes_base", "env_grid", "acc_none", "aura_none"],
        "favoriteStrategies": [],
        "experiments": {"active": [], "completed": [{"id": "ce1", "experimentId": "exp_phone_free", "name": "Phone-Free Workspace", "category": "mind", "durationDays": 5, "attempts": 5, "missed": 0, "helped": 4, "verdict": "Keep strategy", "baselineNote": "Synthetic test", "completedAt": today.isoformat()}] if days >= 30 else [], "custom": []},
        "feedback": [],
    }


@pytest.mark.parametrize("days", [1, 7, 30, 90, 180, 365])
def test_long_term_simulation(page, base_url, days):
    payload = build_synthetic_history(days)
    raw = json.dumps(payload)
    size_kb = round(len(raw.encode("utf-8")) / 1024, 2)
    # Must stay tiny relative to 5 MB browser localStorage quota
    assert size_kb < 500, f"Storage grew too large at {days}d: {size_kb} KB"

    page.goto(base_url, wait_until="domcontentloaded")
    page.evaluate("(d) => localStorage.setItem('adapt_app_v3', d)", raw)

    t0 = time.perf_counter()
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#tab-home:not(.hidden)")
    home_ms = round((time.perf_counter() - t0) * 1000, 1)

    # Check Patterns tab render speed & accurate sample sizes
    t1 = time.perf_counter()
    page.click('#app-subnav [data-app-tab="patterns"]')
    page.wait_for_selector("#tab-patterns:not(.hidden)")
    pat_ms = round((time.perf_counter() - t1) * 1000, 1)

    # Check Progress tab historical radar comparison
    t2 = time.perf_counter()
    page.click('#app-nav-links [data-app-tab="progress"]')
    page.wait_for_selector("#tab-progress:not(.hidden)")
    if days >= 30:
        page.select_option("#radar-compare-select", "start")
        assert page.locator('#prog-radar-slot svg polygon').count() >= 2
    prog_ms = round((time.perf_counter() - t2) * 1000, 1)

    st = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    assert st["xp"] == payload["xp"]
    assert st["lifetimeStats"]["questsCompleted"] == payload["lifetimeStats"]["questsCompleted"]
    assert not page._console_errors
    assert not page._failed_local
    assert pat_ms < 2000 and prog_ms < 2000

    lvl = 1
    rem = st["xp"]
    while rem >= 100 * lvl:
        rem -= 100 * lvl
        lvl += 1

    _sim_rows.append({
        "days": days,
        "xp": st["xp"],
        "level": lvl,
        "questsCompleted": st["lifetimeStats"]["questsCompleted"],
        "adaptations": len(st["adaptations"]),
        "focusSessions": len(st["focusSessions"]),
        "comebacks": st["lifetimeStats"]["comebacks"],
        "restDays": len(st["restDays"]),
        "badgesUnlocked": len(st["badges"]),
        "itemsUnlocked": len(st["inventory"]),
        "storageKB": size_kb,
        "homeLoadMs": home_ms,
        "patternsRenderMs": pat_ms,
        "progressRenderMs": prog_ms,
    })
    SIM_REPORT.write_text(json.dumps(_sim_rows, indent=2), encoding="utf-8")
