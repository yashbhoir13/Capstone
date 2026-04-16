from __future__ import annotations

from typing import List, Tuple

import numpy as np
import pandas as pd
from sklearn.decomposition import PCA
from sklearn.feature_selection import SelectKBest, f_classif


def create_basic_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Create generic, reusable features for tabular customer data.
    This function is intentionally conservative to stay dataset-agnostic.
    """
    engineered = df.copy()
    numeric_cols = engineered.select_dtypes(include=["number"]).columns.tolist()

    if len(numeric_cols) >= 2:
        first_col, second_col = numeric_cols[0], numeric_cols[1]
        engineered[f"{first_col}_to_{second_col}_ratio"] = engineered[first_col] / (
            engineered[second_col].replace(0, np.nan)
        )
        engineered[f"{first_col}_plus_{second_col}"] = engineered[first_col] + engineered[second_col]

    if numeric_cols:
        engineered["numeric_feature_mean"] = engineered[numeric_cols].mean(axis=1)
        engineered["numeric_feature_std"] = engineered[numeric_cols].std(axis=1).fillna(0.0)

    return engineered.replace([np.inf, -np.inf], np.nan)


def select_k_best_features(x_array, y_array, k: int = 20) -> SelectKBest:
    """Fit and return SelectKBest selector."""
    selector = SelectKBest(score_func=f_classif, k=k)
    selector.fit(x_array, y_array)
    return selector


def apply_pca(x_array, n_components: int = 10) -> Tuple[PCA, np.ndarray]:
    """Apply PCA dimensionality reduction."""
    pca = PCA(n_components=n_components, random_state=42)
    transformed = pca.fit_transform(x_array)
    return pca, transformed


def top_k_from_importance(feature_names: List[str], importances: np.ndarray, k: int = 20) -> List[str]:
    """Return top-k feature names by model importances."""
    ranking = sorted(zip(feature_names, importances), key=lambda pair: pair[1], reverse=True)
    return [name for name, _ in ranking[:k]]
