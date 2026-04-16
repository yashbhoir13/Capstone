from __future__ import annotations

from datetime import date
from typing import Any

from pydantic import BaseModel, Field


class PlayerCard(BaseModel):
    pick_type: str
    player_id: int
    name: str
    team: str
    role: str
    predicted_points: float
    confidence_pct: float
    last5_form: list[float]
    explanation: str


class PredictionResponse(BaseModel):
    match_id: int
    venue: str
    pitch_type: str
    best_choice: PlayerCard
    safe_choice: PlayerCard
    risky_choice: PlayerCard
    value_choice: PlayerCard
    captain_choice: PlayerCard
    vice_captain_choice: PlayerCard
    backup_players: list[PlayerCard]
    all_ranked: list[dict[str, Any]]
    feature_importance: dict[str, float] | None = None
    ml_model: dict[str, Any] | None = None


class MatchOut(BaseModel):
    id: int
    home_team: str
    away_team: str
    venue: str
    match_date: date
    format: str
    pitch_type: str


class PlayerCompareRow(BaseModel):
    player_id: int
    name: str
    team: str
    role: str
    predicted_points: float
    confidence_pct: float
    last5_form: list[float]


class AdminPlayerIn(BaseModel):
    name: str
    team_short: str
    role: str
    base_value: float = Field(default=8.0, ge=1)


class AdminStatIn(BaseModel):
    player_id: int
    fantasy_points: float
    match_date: date | None = None
    venue: str = ""


class MlStatusOut(BaseModel):
    model_trained: bool
    message: str | None = None
    feature_names: list[str] | None = None
    n_samples: int | None = None
    trained_at: str | None = None
    r2_holdout: float | None = None
    artifact_exists: bool | None = None


class MlTrainOut(BaseModel):
    message: str
    artifact: str | None = None
    n_samples: int | None = None
    feature_names: list[str] | None = None
    r2_holdout: float | None = None
    trained_at: str | None = None
    feature_importance: dict[str, float] | None = None


class CsvImportOut(BaseModel):
    rows_imported: int
    message: str


class UploadValidationIssue(BaseModel):
    type: str
    column: str | None = None
    message: str
    rows_preview: list[int] | None = None
    invalid_count: int | None = None
    columns: list[str] | None = None


class UploadValidationOut(BaseModel):
    valid: bool
    errors: list[UploadValidationIssue]
    warnings: list[str]
    required_columns: list[str]
    optional_columns: list[str]


class UploadIngestOut(BaseModel):
    ingested: bool
    rows_imported: int
    rows_skipped: int | None = None
    message: str


class UploadAnalysisOut(BaseModel):
    shape: dict[str, int]
    columns: list[str]
    numeric_columns: list[str]
    categorical_columns: list[str]
    duplicate_rows: int
    missing_by_column: dict[str, int]
    numeric_summary: dict[str, Any]
    target_distribution: dict[str, Any] | None = None
    top_correlations_with_fantasy_points: dict[str, float] | None = None


class DatasetUploadOut(BaseModel):
    file_name: str
    saved_to: str
    validation: UploadValidationOut
    analysis: UploadAnalysisOut
    ingest_result: UploadIngestOut
    train_result: dict[str, Any] | None = None
    model_recommendations: dict[str, Any] | None = None
