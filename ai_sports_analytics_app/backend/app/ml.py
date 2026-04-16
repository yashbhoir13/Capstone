from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import accuracy_score, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

from app.data import ensure_demo_dataset

FEATURES = [
    "matches_played",
    "average_score",
    "strike_rate",
    "fitness_level",
    "opponent_difficulty",
]

MODEL_DIR = Path("models")
RUNS_MODEL_PATH = MODEL_DIR / "runs_model.joblib"
RATING_MODEL_PATH = MODEL_DIR / "rating_model.joblib"
CONTRIB_MODEL_PATH = MODEL_DIR / "contribution_model.joblib"
TEAM_WIN_MODEL_PATH = MODEL_DIR / "team_win_model.joblib"


@dataclass
class ModelRegistry:
    runs_model: object
    rating_model: object
    contribution_model: object
    team_win_model: object
    metadata: Dict


def _train_models() -> ModelRegistry:
    df = ensure_demo_dataset()
    x = df[FEATURES]
    y_runs = df["expected_runs"]
    y_rating = df["performance_rating"]
    y_contrib = df["win_contribution_pct"]

    x_train, x_test, yr_train, yr_test = train_test_split(x, y_runs, test_size=0.2, random_state=42)

    rf_reg = RandomForestRegressor(n_estimators=300, random_state=42)
    lr_reg = LinearRegression()
    dt_reg = DecisionTreeRegressor(random_state=42)

    candidates = {"random_forest": rf_reg, "linear_regression": lr_reg, "decision_tree": dt_reg}
    best_name = ""
    best_model = None
    best_r2 = -9e9
    for name, model in candidates.items():
        model.fit(x_train, yr_train)
        pred = model.predict(x_test)
        score = r2_score(yr_test, pred)
        if score > best_r2:
            best_name = name
            best_model = model
            best_r2 = score

    rating_model = RandomForestClassifier(n_estimators=240, random_state=42)
    rating_model.fit(x, y_rating)

    contrib_model = LinearRegression()
    contrib_model.fit(x, y_contrib)

    team_x = pd.DataFrame(
        {
            "strength_gap": np.random.uniform(-35, 35, 500),
            "form_gap": np.random.uniform(-35, 35, 500),
            "fitness_gap": np.random.uniform(-30, 30, 500),
        }
    )
    logits = 0.05 * team_x["strength_gap"] + 0.04 * team_x["form_gap"] + 0.03 * team_x["fitness_gap"]
    probs = 1 / (1 + np.exp(-logits))
    team_y = (probs > 0.5).astype(int)
    team_model = LogisticRegression()
    team_model.fit(team_x, team_y)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_model, RUNS_MODEL_PATH)
    joblib.dump(rating_model, RATING_MODEL_PATH)
    joblib.dump(contrib_model, CONTRIB_MODEL_PATH)
    joblib.dump(team_model, TEAM_WIN_MODEL_PATH)

    metadata = {
        "runs_best_model": best_name,
        "runs_r2": float(best_r2),
        "runs_mae": float(mean_absolute_error(yr_test, best_model.predict(x_test))),
        "rating_training_accuracy": float(accuracy_score(y_rating, rating_model.predict(x))),
    }
    return ModelRegistry(best_model, rating_model, contrib_model, team_model, metadata)


def load_or_train_models() -> ModelRegistry:
    if all(path.exists() for path in [RUNS_MODEL_PATH, RATING_MODEL_PATH, CONTRIB_MODEL_PATH, TEAM_WIN_MODEL_PATH]):
        return ModelRegistry(
            joblib.load(RUNS_MODEL_PATH),
            joblib.load(RATING_MODEL_PATH),
            joblib.load(CONTRIB_MODEL_PATH),
            joblib.load(TEAM_WIN_MODEL_PATH),
            {"status": "loaded_from_disk"},
        )
    return _train_models()


def predict_player(models: ModelRegistry, features: Dict) -> Dict:
    x = pd.DataFrame([features])[FEATURES]
    expected_runs = float(models.runs_model.predict(x)[0])
    rating = str(models.rating_model.predict(x)[0])
    win_contribution = float(models.contribution_model.predict(x)[0])
    win_contribution = float(np.clip(win_contribution, 0, 100))
    return {
        "expected_runs_or_goals": round(expected_runs, 2),
        "performance_rating": rating,
        "win_contribution_pct": round(win_contribution, 2),
    }


def compare_players(models: ModelRegistry, player_a: Dict, player_b: Dict) -> Dict:
    pred_a = predict_player(models, player_a)
    pred_b = predict_player(models, player_b)
    better = "A" if pred_a["expected_runs_or_goals"] >= pred_b["expected_runs_or_goals"] else "B"
    return {"player_a_prediction": pred_a, "player_b_prediction": pred_b, "likely_better_player": better}


def predict_team_win(models: ModelRegistry, team_payload: Dict) -> Dict:
    strength_gap = team_payload["team_a_strength"] - team_payload["team_b_strength"]
    form_gap = team_payload["team_a_form"] - team_payload["team_b_form"]
    fitness_gap = team_payload["team_a_avg_fitness"] - team_payload["team_b_avg_fitness"]
    x = pd.DataFrame([{"strength_gap": strength_gap, "form_gap": form_gap, "fitness_gap": fitness_gap}])
    proba_a = float(models.team_win_model.predict_proba(x)[0][1])
    return {
        "team_a_win_probability": round(proba_a * 100, 2),
        "team_b_win_probability": round((1 - proba_a) * 100, 2),
        "predicted_winner": "Team A" if proba_a >= 0.5 else "Team B",
    }


def get_top_recommendations(limit: int = 10) -> Dict:
    df = ensure_demo_dataset()
    ranked = df.sort_values(["win_contribution_pct", "expected_runs"], ascending=False).head(limit)
    return {"players": ranked.to_dict(orient="records")}


def get_player_trend(player_name: str) -> Dict:
    rng = np.random.default_rng(abs(hash(player_name)) % (2**32))
    matches = list(range(1, 21))
    base = rng.uniform(20, 55)
    runs = [max(0, base + rng.normal(0, 12) + i * rng.uniform(-0.3, 0.8)) for i in matches]
    ratings = [min(100, max(20, r + rng.normal(0, 7))) for r in runs]
    improvement = [round((runs[i] - runs[0]), 2) for i in range(len(runs))]
    return {
        "player_name": player_name,
        "match_numbers": matches,
        "runs_or_goals_trend": [round(x, 2) for x in runs],
        "rating_trend": [round(x, 2) for x in ratings],
        "improvement_over_time": improvement,
    }
