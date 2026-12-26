"""Phase 2 — 25 Synthetic User Profiles Testing.
Evaluates recommendation relevance, specificity, time-budget feasibility,
non-fitness exclusion, 5-minute users, and disabled gamification across 25 diverse personas.
"""
import json
import re
from pathlib import Path
import pytest
from conftest import complete_onboarding

RESULTS_FILE = Path(__file__).resolve().parent / "persona_results.json"

PERSONAS = [
    {"id": 1, "name": "Priya (19, Pre-med, 5m)", "goals": ["academics"], "primary": "academics", "blockers": ["Stress or overwhelm"], "minutes": 5, "window": "Early morning (5–9 AM)", "gamification": True, "no_fitness": True},
    {"id": 2, "name": "Marcus (22, Night-shift warehouse)", "goals": ["sleep", "finances"], "primary": "sleep", "blockers": ["Low energy", "Lack of structure"], "minutes": 15, "window": "Late night (9 PM+)", "gamification": True, "no_fitness": True},
    {"id": 3, "name": "Elena (21, Wheelchair user, Finance/Career)", "goals": ["finances", "career"], "primary": "finances", "blockers": ["Overthinking"], "minutes": 15, "window": "Midday (9 AM–1 PM)", "gamification": True, "no_fitness": True},
    {"id": 4, "name": "Devon (20, Commuter student, Procrastination)", "goals": ["procrastination", "focus"], "primary": "procrastination", "blockers": ["Distractions", "Procrastination"], "minutes": 30, "window": "Afternoon (1–5 PM)", "gamification": True, "no_fitness": True},
    {"id": 5, "name": "Amina (24, New grad nurse, Minimalist)", "goals": ["emotions", "sleep"], "primary": "emotions", "blockers": ["Stress or overwhelm", "Low energy"], "minutes": 5, "window": "It varies by day", "gamification": False, "no_fitness": True},
    {"id": 6, "name": "Jake (18, Freshman athlete)", "goals": ["fitness", "academics", "discipline"], "primary": "fitness", "blockers": ["Inconsistency"], "minutes": 60, "window": "Early morning (5–9 AM)", "gamification": True, "no_fitness": False},
    {"id": 7, "name": "Chloe (23, Retail + Debt payoff)", "goals": ["finances"], "primary": "finances", "blockers": ["My environment", "Stress or overwhelm"], "minutes": 5, "window": "Evening (5–9 PM)", "gamification": False, "no_fitness": True},
    {"id": 8, "name": "Mateo (20, Esports gamer rebuilding focus)", "goals": ["focus", "habits"], "primary": "focus", "blockers": ["Distractions", "Late-night fatigue" if False else "Low energy"], "minutes": 30, "window": "Evening (5–9 PM)", "gamification": True, "no_fitness": True},
    {"id": 9, "name": "Hannah (24, Grad student, Perfectionism)", "goals": ["academics", "confidence"], "primary": "academics", "blockers": ["Fear of failure", "Overthinking"], "minutes": 30, "window": "Midday (9 AM–1 PM)", "gamification": False, "no_fitness": True},
    {"id": 10, "name": "Noah (19, Trade apprentice)", "goals": ["discipline", "finances"], "primary": "discipline", "blockers": ["Lack of structure"], "minutes": 15, "window": "Early morning (5–9 AM)", "gamification": True, "no_fitness": True},
    {"id": 11, "name": "Sora (22, Freelance illustrator)", "goals": ["career", "procrastination", "finances"], "primary": "career", "blockers": ["Procrastination", "Lack of structure"], "minutes": 30, "window": "Afternoon (1–5 PM)", "gamification": True, "no_fitness": True},
    {"id": 12, "name": "Tariq (21, Caregiver + part-time college)", "goals": ["emotions", "purpose"], "primary": "purpose", "blockers": ["Low energy", "Stress or overwhelm"], "minutes": 5, "window": "It varies by day", "gamification": True, "no_fitness": True},
    {"id": 13, "name": "Liam (23, First corporate job)", "goals": ["career", "relationships", "sleep"], "primary": "career", "blockers": ["Overthinking"], "minutes": 15, "window": "Evening (5–9 PM)", "gamification": True, "no_fitness": True},
    {"id": 14, "name": "Zoe (18, High-school-to-college gap year)", "goals": ["purpose", "confidence"], "primary": "purpose", "blockers": ["Lack of structure", "Fear of failure"], "minutes": 15, "window": "Midday (9 AM–1 PM)", "gamification": True, "no_fitness": True},
    {"id": 15, "name": "Omar (24, Marathon beginner)", "goals": ["fitness", "sleep"], "primary": "fitness", "blockers": ["Inconsistency"], "minutes": 60, "window": "Early morning (5–9 AM)", "gamification": True, "no_fitness": False},
    {"id": 16, "name": "Grace (20, Chronic fatigue, low energy)", "goals": ["emotions", "academics"], "primary": "emotions", "blockers": ["Low energy"], "minutes": 5, "window": "Afternoon (1–5 PM)", "gamification": False, "no_fitness": True},
    {"id": 17, "name": "Ben (22, Breaking scrolling habit)", "goals": ["habits"], "primary": "habits", "blockers": ["Distractions", "My environment"], "minutes": 15, "window": "Evening (5–9 PM)", "gamification": True, "no_fitness": True},
    {"id": 18, "name": "Nadia (21, Long-distance relationship)", "goals": ["relationships"], "primary": "relationships", "blockers": ["Inconsistency"], "minutes": 5, "window": "Evening (5–9 PM)", "gamification": True, "no_fitness": True},
    {"id": 19, "name": "Ethan (19, Custom goal: Learn guitar)", "goals": ["custom"], "primary": "custom", "custom_goal": "Practice acoustic guitar daily", "blockers": ["Procrastination"], "minutes": 15, "window": "Evening (5–9 PM)", "gamification": True, "no_fitness": True},
    {"id": 20, "name": "Maya (23, Social work intern)", "goals": ["emotions", "relationships", "purpose"], "primary": "emotions", "blockers": ["Stress or overwhelm"], "minutes": 15, "window": "Early morning (5–9 AM)", "gamification": False, "no_fitness": True},
    {"id": 21, "name": "Caleb (20, ADHD-friendly structure seeker)", "goals": ["focus", "discipline", "procrastination"], "primary": "focus", "blockers": ["Distractions", "Lack of structure"], "minutes": 15, "window": "Midday (9 AM–1 PM)", "gamification": True, "no_fitness": True},
    {"id": 22, "name": "Rina (24, Saving for apartment)", "goals": ["finances", "habits"], "primary": "finances", "blockers": ["My environment"], "minutes": 15, "window": "Evening (5–9 PM)", "gamification": True, "no_fitness": True},
    {"id": 23, "name": "Lucas (21, Recovering after tough semester)", "goals": ["confidence", "academics"], "primary": "confidence", "blockers": ["Fear of failure", "Inconsistency"], "minutes": 15, "window": "Afternoon (1–5 PM)", "gamification": True, "no_fitness": True},
    {"id": 24, "name": "Aisha (22, Aspiring founder, high commitment)", "goals": ["career", "discipline", "finances", "focus"], "primary": "career", "blockers": ["Overthinking", "Distractions"], "minutes": 60, "window": "Early morning (5–9 AM)", "gamification": True, "no_fitness": True},
    {"id": 25, "name": "Sam (19, Low-tech minimal tracker user)", "goals": ["discipline"], "primary": "discipline", "blockers": [], "minutes": 5, "window": "It varies by day", "gamification": False, "no_fitness": True},
]

FITNESS_WORDS = ("workout", "gym", "jog", "running", "movement or training", "physical fitness")
_collected = []


@pytest.mark.parametrize("persona", PERSONAS, ids=[f"P{p['id']:02d}" for p in PERSONAS])
def test_synthetic_persona(page, base_url, persona):
    complete_onboarding(
        page, base_url,
        goals=persona["goals"],
        primary=persona["primary"],
        blockers=persona["blockers"],
        minutes=persona["minutes"],
        window=persona["window"],
        name=persona["name"].split(" ")[0],
        goal90=f"90-day progress for {persona['name']}",
        custom_goal=persona.get("custom_goal", ""),
    )

    if not persona["gamification"]:
        page.click('#app-nav-links [data-app-tab="profile"]')
        page.uncheck("#pf-gam")
        page.click('#prof-form button[type="submit"]')
        page.click('#app-nav-links [data-app-tab="home"]')
        assert "total)" not in page.locator("#tab-home .hq-hero").text_content()

    st = page.evaluate("() => JSON.parse(localStorage.getItem('adapt_app_v3'))")
    quests = st["quests"]
    assert len(quests) == 3, f"Expected 3 starter quests, got {len(quests)}"

    # Check total daily time budget respected across generated quests
    total_mins = 0
    for q in quests:
        m = re.search(r"(\d+)m\b", q["title"])
        if m:
            total_mins += int(m.group(1))
    assert total_mins <= persona["minutes"], f"{persona['name']}: quests sum to {total_mins}m > {persona['minutes']}m budget! Quests: {[q['title'] for q in quests]}"

    # Verify non-fitness personas get ZERO fitness quests or experiments
    if persona["no_fitness"]:
        for q in quests:
            low = q["title"].lower()
            for fw in FITNESS_WORDS:
                assert fw not in low, f"{persona['name']} got unwanted fitness quest: {q['title']}"

    # Verify custom goal title appears when chosen
    if "custom" in persona["goals"]:
        assert any(persona["custom_goal"] in q["title"] for q in quests)

    # Check Experiment Lab top 3 relevance
    page.click('#app-subnav [data-app-tab="experiments"]')
    rec_section = page.locator("#tab-experiments").text_content().split("All Experiments")[0]
    if persona["no_fitness"]:
        assert "Night-Before Gear Prep" not in rec_section
        assert "Post-Meal 10-Minute Walk" not in rec_section

    assert not page._console_errors
    assert not page._failed_local

    _collected.append({
        "id": persona["id"],
        "persona": persona["name"],
        "goals": persona["goals"],
        "dailyMinutes": persona["minutes"],
        "sumQuestMinutes": total_mins,
        "gamification": persona["gamification"],
        "generatedQuests": [q["title"] for q in quests],
        "status": "PASS",
    })
    RESULTS_FILE.write_text(json.dumps(_collected, indent=2), encoding="utf-8")
