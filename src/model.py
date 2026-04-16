from __future__ import annotations

from typing import Dict, Tuple

import numpy as np
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV, cross_val_score
from sklearn.pipeline import Pipeline
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier


def get_model_candidates() -> Dict[str, object]:
    return {
        "logistic_regression": LogisticRegression(max_iter=1000, random_state=42),
        "decision_tree": DecisionTreeClassifier(random_state=42),
        "random_forest": RandomForestClassifier(random_state=42),
        "svm": SVC(probability=True, random_state=42),
        "gradient_boosting": GradientBoostingClassifier(random_state=42),
    }


def evaluate_models_cv(x_train, y_train, preprocessor, cv: int = 5) -> Dict[str, float]:
    """Cross-validate model candidates and return mean F1-weighted scores."""
    scores = {}
    for name, model in get_model_candidates().items():
        pipeline = Pipeline(
            steps=[
                ("preprocessor", preprocessor),
                ("model", model),
            ]
        )
        cv_scores = cross_val_score(pipeline, x_train, y_train, cv=cv, scoring="f1_weighted")
        scores[name] = float(np.mean(cv_scores))
    return scores


def train_models(x_train, y_train, preprocessor) -> Dict[str, Pipeline]:
    trained_models: Dict[str, Pipeline] = {}
    for name, model in get_model_candidates().items():
        pipeline = Pipeline(
            steps=[
                ("preprocessor", preprocessor),
                ("model", model),
            ]
        )
        pipeline.fit(x_train, y_train)
        trained_models[name] = pipeline
    return trained_models


def tune_best_model(x_train, y_train, preprocessor, model_name: str) -> Tuple[Pipeline, Dict]:
    """Tune a selected model using GridSearchCV and return best estimator and params."""
    grid_map = {
        "logistic_regression": {
            "model": LogisticRegression(max_iter=2000, random_state=42),
            "params": {
                "model__C": [0.1, 1.0, 10.0],
                "model__solver": ["lbfgs", "liblinear"],
            },
        },
        "decision_tree": {
            "model": DecisionTreeClassifier(random_state=42),
            "params": {
                "model__max_depth": [None, 5, 10, 20],
                "model__min_samples_split": [2, 5, 10],
            },
        },
        "random_forest": {
            "model": RandomForestClassifier(random_state=42),
            "params": {
                "model__n_estimators": [100, 200],
                "model__max_depth": [None, 10, 20],
                "model__min_samples_split": [2, 5],
            },
        },
        "svm": {
            "model": SVC(probability=True, random_state=42),
            "params": {
                "model__C": [0.5, 1.0, 5.0],
                "model__kernel": ["rbf", "linear"],
            },
        },
        "gradient_boosting": {
            "model": GradientBoostingClassifier(random_state=42),
            "params": {
                "model__n_estimators": [100, 200],
                "model__learning_rate": [0.01, 0.1, 0.2],
                "model__max_depth": [2, 3],
            },
        },
    }

    selection = grid_map[model_name]
    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("model", selection["model"]),
        ]
    )

    grid = GridSearchCV(
        estimator=pipeline,
        param_grid=selection["params"],
        cv=5,
        scoring="f1_weighted",
        n_jobs=-1,
        verbose=1,
    )
    grid.fit(x_train, y_train)
    return grid.best_estimator_, grid.best_params_
