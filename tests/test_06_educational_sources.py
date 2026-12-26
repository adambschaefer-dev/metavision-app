"""Phase 6 — Educational Source Audit Test."""
import subprocess
import sys
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parent.parent


def test_all_educational_sources_verified():
    proc = subprocess.run(
        [sys.executable, str(APP_ROOT / "scripts" / "check_links.py")],
        capture_output=True,
        text=True,
        timeout=90,
    )
    assert proc.returncode == 0, f"Educational link check failed:\n{proc.stdout}\n{proc.stderr}"
    assert "0 failed." in proc.stdout
