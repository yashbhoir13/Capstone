from __future__ import annotations

from pathlib import Path
from typing import Dict

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.metrics import (
    ConfusionMatrixDisplay,
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)


def compute_classification_metrics(y_true, y_pred, y_proba=None) -> Dict[str, float]:
    metrics = {
        "accuracy": accuracy_score(y_true, y_pred),
        "precision_weighted": precision_score(y_true, y_pred, average="weighted", zero_division=0),
        "recall_weighted": recall_score(y_true, y_pred, average="weighted", zero_division=0),
        "f1_weighted": f1_score(y_true, y_pred, average="weighted", zero_division=0),
    }

    if y_proba is not None and len(set(y_true)) == 2:
        metrics["roc_auc"] = roc_auc_score(y_true, y_proba[:, 1])
    return metrics


def save_confusion_matrix_plot(y_true, y_pred, output_dir: str, model_name: str) -> str:
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    fig_path = out_path / f"{model_name}_confusion_matrix.png"

    cm = confusion_matrix(y_true, y_pred)
    disp = ConfusionMatrixDisplay(confusion_matrix=cm)
    disp.plot(cmap="Blues")
    plt.title(f"{model_name} Confusion Matrix")
    plt.tight_layout()
    plt.savefig(fig_path, dpi=150)
    plt.close()
    return str(fig_path)


def save_roc_curve(y_true, y_proba, output_dir: str, model_name: str) -> str | None:
    if len(set(y_true)) != 2:
        return None

    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    fig_path = out_path / f"{model_name}_roc_curve.png"

    fpr, tpr, _ = roc_curve(y_true, y_proba[:, 1])
    auc_score = roc_auc_score(y_true, y_proba[:, 1])

    plt.figure(figsize=(8, 6))
    plt.plot(fpr, tpr, label=f"AUC = {auc_score:.4f}")
    plt.plot([0, 1], [0, 1], linestyle="--")
    plt.xlabel("False Positive Rate")
    plt.ylabel("True Positive Rate")
    plt.title(f"{model_name} ROC Curve")
    plt.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(fig_path, dpi=150)
    plt.close()
    return str(fig_path)


def save_metrics_table(results: Dict[str, Dict[str, float]], output_path: str) -> str:
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    df = pd.DataFrame(results).T.sort_values(by="f1_weighted", ascending=False)
    df.to_csv(out_file, index=True)
    return str(out_file)


def get_classification_report_text(y_true, y_pred) -> str:
    return classification_report(y_true, y_pred, zero_division=0)
