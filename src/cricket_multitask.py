from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Tuple

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


@dataclass
class TaskConfig:
    task_name: str
    target_column: str
    task_type: str  # classification | regression


TASKS = {
    "win_prediction": TaskConfig("win_prediction", "win_flag", "classification"),
    "performance_tier": TaskConfig("performance_tier", "performance_tier", "classification"),
    "points_prediction": TaskConfig("points_prediction", "fantasy_points", "regression"),
    "injury_risk": TaskConfig("injury_risk", "injury_risk", "classification"),
}


def get_feature_columns() -> List[str]:
    return [
        "batting_runs",
        "balls_faced",
        "fours",
        "sixes",
        "dismissals",
        "strike_rate",
        "balls_bowled",
        "runs_conceded",
        "wickets",
        "economy_rate",
        "workload",
        "player_of_match",
        "team",
    ]


def _build_preprocessor(x_df: pd.DataFrame) -> ColumnTransformer:
    num_cols = x_df.select_dtypes(include=["number"]).columns.tolist()
    cat_cols = x_df.select_dtypes(exclude=["number"]).columns.tolist()

    num_pipe = Pipeline([("imputer", SimpleImputer(strategy="median")), ("scaler", StandardScaler())])
    cat_pipe = Pipeline(
        [("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore"))]
    )
    return ColumnTransformer([("num", num_pipe, num_cols), ("cat", cat_pipe, cat_cols)])


def train_task_model(df: pd.DataFrame, task_key: str) -> Tuple[Pipeline, Dict]:
    config = TASKS[task_key]
    feature_cols = [col for col in get_feature_columns() if col in df.columns]
    x_data = df[feature_cols].copy()
    y_data = df[config.target_column].copy()

    x_train, x_test, y_train, y_test = train_test_split(
        x_data, y_data, test_size=0.2, random_state=42, stratify=y_data if config.task_type == "classification" else None
    )

    preprocessor = _build_preprocessor(x_train)
    if config.task_type == "classification":
        models = [
            ("random_forest", RandomForestClassifier(n_estimators=300, random_state=42)),
            ("gradient_boosting", GradientBoostingClassifier(random_state=42)),
        ]
        best_name, best_model, best_f1 = None, None, -1.0
        for name, model in models:
            pipe = Pipeline([("preprocessor", preprocessor), ("model", model)])
            pipe.fit(x_train, y_train)
            pred = pipe.predict(x_test)
            f1 = f1_score(y_test, pred, average="weighted", zero_division=0)
            if f1 > best_f1:
                best_name, best_model, best_f1 = name, pipe, f1
        final_pred = best_model.predict(x_test)
        metrics = {
            "best_model": best_name,
            "accuracy": float(accuracy_score(y_test, final_pred)),
            "f1_weighted": float(f1_score(y_test, final_pred, average="weighted", zero_division=0)),
        }
        return best_model, metrics

    reg_model = Pipeline(
        [
            ("preprocessor", preprocessor),
            ("model", GradientBoostingRegressor(random_state=42)),
        ]
    )
    reg_model.fit(x_train, y_train)
    pred = reg_model.predict(x_test)
    metrics = {
        "best_model": "gradient_boosting_regressor",
        "mae": float(mean_absolute_error(y_test, pred)),
        "r2_score": float(r2_score(y_test, pred)),
    }
    return reg_model, metrics


def save_task_model(model: Pipeline, task_key: str) -> str:
    out_dir = Path("models")
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"cricket_{task_key}.joblib"
    joblib.dump(model, out_path)
    return str(out_path)


def load_task_model(task_key: str) -> Pipeline:
    return joblib.load(Path("models") / f"cricket_{task_key}.joblib")


def predict_task(task_key: str, input_df: pd.DataFrame):
    model = load_task_model(task_key)
    return model.predict(input_df)
