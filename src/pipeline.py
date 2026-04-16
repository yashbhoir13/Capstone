from __future__ import annotations

import json
from pathlib import Path
from typing import Dict

import joblib
import pandas as pd
from sklearn.model_selection import train_test_split

from src.eda import run_full_eda
from src.evaluation import (
    compute_classification_metrics,
    get_classification_report_text,
    save_confusion_matrix_plot,
    save_metrics_table,
    save_roc_curve,
)
from src.feature_engineering import create_basic_features
from src.model import evaluate_models_cv, train_models, tune_best_model
from src.preprocessing import DataCleanerConfig, build_preprocessor, clean_dataset, load_dataset, split_features_target


def ensure_directories() -> None:
    for path in [
        "data",
        "data/processed",
        "models",
        "reports",
        "reports/figures",
        "reports/metrics",
    ]:
        Path(path).mkdir(parents=True, exist_ok=True)


def train_end_to_end(
    csv_path: str,
    target_column: str,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Dict:
    ensure_directories()

    raw_df = load_dataset(csv_path)
    engineered_df = create_basic_features(raw_df)

    cleaner_config = DataCleanerConfig(target_column=target_column)
    clean_df, cleaning_report = clean_dataset(engineered_df, cleaner_config)

    eda_outputs = run_full_eda(clean_df, target_column=target_column, output_dir="reports/figures")

    x_data, y_data = split_features_target(clean_df, target_column=target_column)
    x_train, x_test, y_train, y_test = train_test_split(
        x_data, y_data, test_size=test_size, random_state=random_state, stratify=y_data
    )
    preprocessor = build_preprocessor(x_train)

    cv_scores = evaluate_models_cv(x_train, y_train, preprocessor=preprocessor, cv=5)
    base_models = train_models(x_train, y_train, preprocessor=preprocessor)

    evaluation_results = {}
    best_model_name = None
    best_f1 = -1.0
    for name, model in base_models.items():
        y_pred = model.predict(x_test)
        y_proba = model.predict_proba(x_test) if hasattr(model, "predict_proba") else None
        metrics = compute_classification_metrics(y_test, y_pred, y_proba=y_proba)
        evaluation_results[name] = metrics
        if metrics["f1_weighted"] > best_f1:
            best_f1 = metrics["f1_weighted"]
            best_model_name = name

    tuned_model, best_params = tune_best_model(
        x_train=x_train,
        y_train=y_train,
        preprocessor=preprocessor,
        model_name=best_model_name,
    )
    tuned_pred = tuned_model.predict(x_test)
    tuned_proba = tuned_model.predict_proba(x_test) if hasattr(tuned_model, "predict_proba") else None
    tuned_metrics = compute_classification_metrics(y_test, tuned_pred, y_proba=tuned_proba)

    confusion_path = save_confusion_matrix_plot(y_test, tuned_pred, "reports/figures", "best_model")
    roc_path = save_roc_curve(y_test, tuned_proba, "reports/figures", "best_model")
    metrics_path = save_metrics_table(evaluation_results, "reports/metrics/model_comparison.csv")
    report_text = get_classification_report_text(y_test, tuned_pred)

    artifacts = {
        "model_path": "models/best_model.joblib",
        "metadata_path": "models/model_metadata.json",
        "processed_data_path": "data/processed/clean_data.csv",
        "confusion_matrix_plot": confusion_path,
        "roc_curve_plot": roc_path,
        "metrics_table": metrics_path,
        "eda_outputs": eda_outputs,
    }

    joblib.dump(tuned_model, artifacts["model_path"])
    clean_df.to_csv(artifacts["processed_data_path"], index=False)

    metadata = {
        "target_column": target_column,
        "best_base_model": best_model_name,
        "cv_scores_f1_weighted": cv_scores,
        "best_hyperparameters": best_params,
        "tuned_metrics": tuned_metrics,
        "cleaning_report": cleaning_report,
        "classification_report": report_text,
        "artifacts": artifacts,
    }
    with open(artifacts["metadata_path"], "w", encoding="utf-8") as fp:
        json.dump(metadata, fp, indent=2)

    return metadata


def load_trained_model(model_path: str = "models/best_model.joblib"):
    return joblib.load(model_path)


def predict_customer_behavior(input_data: pd.DataFrame, model_path: str = "models/best_model.joblib"):
    model = load_trained_model(model_path)
    return model.predict(input_data)
