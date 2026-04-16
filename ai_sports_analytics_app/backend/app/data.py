from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

DATA_PATH = Path("data/players_demo.csv")


def ensure_demo_dataset(rows: int = 350) -> pd.DataFrame:
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    if DATA_PATH.exists():
        return pd.read_csv(DATA_PATH)

    rng = np.random.default_rng(42)
    matches = rng.integers(5, 180, rows)
    avg_score = rng.normal(38, 12, rows).clip(5, 95)
    strike_rate = rng.normal(128, 22, rows).clip(60, 230)
    fitness = rng.normal(75, 12, rows).clip(35, 100)
    opp_diff = rng.uniform(1, 10, rows)

    expected_runs = (
        0.48 * avg_score
        + 0.12 * (strike_rate / 2.0)
        + 0.06 * matches
        + 0.11 * (fitness / 2.0)
        - 1.8 * opp_diff
        + rng.normal(0, 4, rows)
    ).clip(0, 120)

    win_contrib = (
        0.45 * (expected_runs / 100)
        + 0.25 * (fitness / 100)
        + 0.15 * (strike_rate / 200)
        + 0.15 * (matches / 180)
        - 0.12 * (opp_diff / 10)
    )
    win_contrib = (win_contrib * 100).clip(5, 95)

    rating = pd.cut(
        expected_runs,
        bins=[-1, 25, 45, 65, 200],
        labels=["Poor", "Average", "Good", "Excellent"],
    )

    df = pd.DataFrame(
        {
            "player_name": [f"Player_{i+1}" for i in range(rows)],
            "matches_played": matches,
            "average_score": avg_score.round(2),
            "strike_rate": strike_rate.round(2),
            "fitness_level": fitness.round(2),
            "opponent_difficulty": opp_diff.round(2),
            "expected_runs": expected_runs.round(2),
            "performance_rating": rating.astype(str),
            "win_contribution_pct": win_contrib.round(2),
        }
    )
    df.to_csv(DATA_PATH, index=False)
    return df
