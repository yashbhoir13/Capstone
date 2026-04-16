from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd
from scipy.stats import zscore
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


@dataclass
class DataCleanerConfig:
    target_column: str
    missing_threshold: float = 0.35
    outlier_zscore_threshold: float = 3.0


def load_dataset(csv_path: str) -> pd.DataFrame:
    """Load a CSV dataset into a pandas DataFrame."""
    return pd.read_csv(csv_path)


def remove_duplicates(df: pd.DataFrame) -> pd.DataFrame:
    """Drop duplicate rows."""
    return df.drop_duplicates().reset_index(drop=True)


def drop_high_missing_columns(df: pd.DataFrame, threshold: float) -> pd.DataFrame:
    """Drop columns with missing ratio higher than threshold."""
    missing_ratio = df.isna().mean()
    cols_to_drop = missing_ratio[missing_ratio > threshold].index.tolist()
    return df.drop(columns=cols_to_drop)


def detect_outliers_iqr(df: pd.DataFrame, numeric_columns: List[str]) -> pd.Series:
    """Return boolean mask where True indicates outlier row."""
    if not numeric_columns:
        return pd.Series(False, index=df.index)

    mask = pd.Series(False, index=df.index)
    for col in numeric_columns:
        q1 = df[col].quantile(0.25)
        q3 = df[col].quantile(0.75)
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        col_mask = (df[col] < lower) | (df[col] > upper)
        mask = mask | col_mask.fillna(False)
    return mask


def detect_outliers_zscore(df: pd.DataFrame, numeric_columns: List[str], threshold: float) -> pd.Series:
    """Return boolean mask where True indicates z-score outlier row."""
    if not numeric_columns:
        return pd.Series(False, index=df.index)

    zscores = np.abs(zscore(df[numeric_columns], nan_policy="omit"))
    if zscores.ndim == 1:
        zscores = zscores.reshape(-1, 1)
    outliers = (zscores > threshold).any(axis=1)
    outlier_mask = pd.Series(outliers, index=df.index).fillna(False)
    return outlier_mask


def clean_dataset(df: pd.DataFrame, config: DataCleanerConfig) -> Tuple[pd.DataFrame, Dict[str, int]]:
    """
    Perform basic cleaning:
    - remove duplicates
    - drop columns with too many missing values
    - remove outliers in numeric columns (IQR OR z-score)
    """
    report: Dict[str, int] = {}
    original_rows = len(df)
    original_cols = len(df.columns)

    df = remove_duplicates(df)
    report["removed_duplicates"] = original_rows - len(df)

    df = drop_high_missing_columns(df, config.missing_threshold)
    report["dropped_columns_high_missing"] = original_cols - len(df.columns)

    numeric_cols = [c for c in df.select_dtypes(include=["number"]).columns if c != config.target_column]
    iqr_outliers = detect_outliers_iqr(df, numeric_cols)
    z_outliers = detect_outliers_zscore(df, numeric_cols, config.outlier_zscore_threshold)
    combined_outliers = iqr_outliers | z_outliers

    removed_outliers = int(combined_outliers.sum())
    if removed_outliers > 0:
        df = df.loc[~combined_outliers].copy()
    report["removed_outliers"] = removed_outliers
    report["final_rows"] = len(df)
    report["final_columns"] = len(df.columns)

    return df.reset_index(drop=True), report


def split_features_target(df: pd.DataFrame, target_column: str) -> Tuple[pd.DataFrame, pd.Series]:
    """Split dataframe into feature matrix and target vector."""
    x_data = df.drop(columns=[target_column])
    y_data = df[target_column]
    return x_data, y_data


def build_preprocessor(x_data: pd.DataFrame) -> ColumnTransformer:
    """
    Build a preprocessing transformer that handles:
    - missing values
    - categorical encoding
    - feature scaling
    """
    numeric_features = x_data.select_dtypes(include=["number"]).columns.tolist()
    categorical_features = x_data.select_dtypes(exclude=["number"]).columns.tolist()

    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore")),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_pipeline, numeric_features),
            ("cat", categorical_pipeline, categorical_features),
        ],
        remainder="drop",
    )
    return preprocessor
