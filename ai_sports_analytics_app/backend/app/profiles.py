from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List

PROFILES_PATH = Path("data/player_profiles.json")


def _read_profiles() -> List[Dict]:
    if not PROFILES_PATH.exists():
        return []
    return json.loads(PROFILES_PATH.read_text(encoding="utf-8"))


def _write_profiles(rows: List[Dict]) -> None:
    PROFILES_PATH.parent.mkdir(parents=True, exist_ok=True)
    PROFILES_PATH.write_text(json.dumps(rows, indent=2), encoding="utf-8")


def list_profiles() -> List[Dict]:
    return _read_profiles()


def save_profile(profile: Dict) -> Dict:
    rows = _read_profiles()
    rows = [r for r in rows if r.get("player_name") != profile.get("player_name")]
    rows.append(profile)
    _write_profiles(rows)
    return profile
