from __future__ import annotations

from pathlib import Path
from typing import Optional

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.ensemble import RandomForestClassifier


def _ensure_dir(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def save_correlation_heatmap(df: pd.DataFrame, output_dir: str) -> Optional[str]:
    numeric_df = df.select_dtypes(include=["number"])
    if numeric_df.empty:
        return None

    out_path = Path(output_dir)
    _ensure_dir(out_path)
    fig_path = out_path / "correlation_heatmap.png"

    plt.figure(figsize=(12, 8))
    sns.heatmap(numeric_df.corr(), cmap="coolwarm", annot=False)
    plt.title("Correlation Matrix")
    plt.tight_layout()
    plt.savefig(fig_path, dpi=150)
    plt.close()
    return str(fig_path)


def save_distribution_plots(df: pd.DataFrame, output_dir: str, max_cols: int = 6) -> Optional[str]:
    numeric_cols = df.select_dtypes(include=["number"]).columns.tolist()[:max_cols]
    if not numeric_cols:
        return None

    out_path = Path(output_dir)
    _ensure_dir(out_path)
    fig_path = out_path / "distribution_plots.png"

    df[numeric_cols].hist(figsize=(12, 8), bins=30, edgecolor="black")
    plt.suptitle("Feature Distributions")
    plt.tight_layout()
    plt.savefig(fig_path, dpi=150)
    plt.close()
    return str(fig_path)


def save_pairplot(df: pd.DataFrame, output_dir: str, target_column: str, max_cols: int = 5) -> Optional[str]:
    cols = df.select_dtypes(include=["number"]).columns.tolist()
    candidate_cols = [c for c in cols if c != target_column][:max_cols]
    if not candidate_cols:
        return None

    out_path = Path(output_dir)
    _ensure_dir(out_path)
    fig_path = out_path / "pairplot.png"

    plot_cols = candidate_cols + ([target_column] if target_column in df.columns else [])
    pairplot = sns.pairplot(df[plot_cols].dropna(), hue=target_column if target_column in df.columns else None)
    pairplot.fig.suptitle("Pair Plot", y=1.02)
    pairplot.savefig(fig_path, dpi=150)
    plt.close("all")
    return str(fig_path)


def save_feature_importance_plot(x_df: pd.DataFrame, y_series: pd.Series, output_dir: str) -> Optional[str]:
    numeric_x = x_df.select_dtypes(include=["number"])
    if numeric_x.empty:
        return None

    model = RandomForestClassifier(n_estimators=200, random_state=42)
    model.fit(numeric_x.fillna(numeric_x.median()), y_series)
    importances = pd.Series(model.feature_importances_, index=numeric_x.columns).sort_values(ascending=False)

    out_path = Path(output_dir)
    _ensure_dir(out_path)
    fig_path = out_path / "feature_importance.png"

    plt.figure(figsize=(10, 6))
    sns.barplot(x=importances.values[:15], y=importances.index[:15], orient="h")
    plt.title("Top Feature Importances (Random Forest)")
    plt.xlabel("Importance")
    plt.ylabel("Feature")
    plt.tight_layout()
    plt.savefig(fig_path, dpi=150)
    plt.close()
    return str(fig_path)


def run_full_eda(df: pd.DataFrame, target_column: str, output_dir: str = "reports/figures") -> dict:
    """Generate core EDA artifacts and return saved paths."""
    x_data = df.drop(columns=[target_column]) if target_column in df.columns else df
    y_data = df[target_column] if target_column in df.columns else None

    outputs = {
        "correlation_heatmap": save_correlation_heatmap(df, output_dir),
        "distribution_plots": save_distribution_plots(df, output_dir),
        "pairplot": save_pairplot(df, output_dir, target_column),
        "feature_importance": save_feature_importance_plot(x_data, y_data, output_dir) if y_data is not None else None,
    }
    return outputs
