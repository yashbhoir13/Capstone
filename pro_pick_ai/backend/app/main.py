from __future__ import annotations

import io
import json
from datetime import date
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import Base, engine, get_db
from app.ml_service import (
    _features_for_player,
    _last_n_stats,
    get_ml_status,
    get_or_train_model,
    predict_match_lineup,
    train_model_from_match_dataset,
    predict_player_pool,
    predict_from_csv_df,
)
from app.models_db import DatasetUpload, Match, Player, PlayerMatchStat, PredictionAudit, Team
from app.schemas import (
    AdminPlayerIn,
    AdminStatIn,
    CsvImportOut,
    DatasetUploadOut,
    MatchOut,
    MlStatusOut,
    MlTrainOut,
    PlayerCompareRow,
    PredictionResponse,
)

settings = get_settings()
origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]

app = FastAPI(title="ProPick AI", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)


def _validate_upload_df(df: pd.DataFrame) -> dict[str, Any]:
    """Validate dataset upload. Extra columns are treated as informational warnings only."""
    errors: list[dict[str, Any]] = []
    warnings: list[str] = []

    expected_required = ["player_id", "fantasy_points"]
    known_optional = ["match_date", "venue", "player_name", "team", "role",
                      "weather_condition", "match_id", "innings", "ground"]

    cols = [str(c).strip() for c in df.columns]
    missing_required = [c for c in expected_required if c not in cols]
    if missing_required:
        errors.append(
            {
                "type": "missing_columns",
                "message": "Required columns missing for ML ingest.",
                "columns": missing_required,
            }
        )

    unknown_cols = [c for c in cols if c not in expected_required and c not in known_optional]
    if unknown_cols:
        warnings.append(f"Extra columns detected (will be used for display only): {unknown_cols}")

    if "player_id" in cols:
        pid_series = pd.to_numeric(df["player_id"], errors="coerce")
        invalid_pid_rows = (pid_series.isna() | (pid_series <= 0)).to_numpy().nonzero()[0].tolist()
        if invalid_pid_rows:
            errors.append(
                {
                    "type": "invalid_values",
                    "column": "player_id",
                    "message": "player_id must be positive integer.",
                    "rows_preview": invalid_pid_rows[:20],
                    "invalid_count": len(invalid_pid_rows),
                }
            )

    if "fantasy_points" in cols:
        fp_series = pd.to_numeric(df["fantasy_points"], errors="coerce")
        invalid_fp_rows = (fp_series.isna() | (fp_series < 0) | (fp_series > 1000)).to_numpy().nonzero()[0].tolist()
        if invalid_fp_rows:
            errors.append(
                {
                    "type": "invalid_values",
                    "column": "fantasy_points",
                    "message": "fantasy_points must be numeric in range [0, 1000].",
                    "rows_preview": invalid_fp_rows[:20],
                    "invalid_count": len(invalid_fp_rows),
                }
            )

    if "match_date" in cols:
        parsed = pd.to_datetime(df["match_date"], errors="coerce")
        invalid_date_rows = parsed.isna().to_numpy().nonzero()[0].tolist()
        truly_invalid = [i for i in invalid_date_rows if pd.notna(df.iloc[i]["match_date"])]
        if truly_invalid:
            warnings.append(
                f"{len(truly_invalid)} rows have unparseable match_date values (will use today's date)."
            )

    duplicate_rows = int(df.duplicated().sum())
    if duplicate_rows > 0:
        warnings.append(f"Found {duplicate_rows} duplicate rows. They are analyzed as-is.")

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "required_columns": expected_required,
        "optional_columns": known_optional,
    }


@app.get("/api/health")
def health():
    return {"status": "ok", "app": "ProPick AI"}


@app.get("/api/matches", response_model=list[MatchOut])
def list_matches(db: Session = Depends(get_db)):
    rows = db.query(Match).order_by(Match.match_date.asc()).all()
    out = []
    for m in rows:
        ht = db.get(Team, m.home_team_id)
        at = db.get(Team, m.away_team_id)
        out.append(
            MatchOut(
                id=m.id,
                home_team=ht.name if ht else "?",
                away_team=at.name if at else "?",
                venue=m.venue,
                match_date=m.match_date,
                format=m.format,
                pitch_type=m.pitch_type,
            )
        )
    return out


@app.get("/api/matches/{match_id}/predict", response_model=PredictionResponse)
def get_prediction(match_id: int, db: Session = Depends(get_db)):
    try:
        result = predict_match_lineup(db, match_id)
        model_info = result.get("ml_model", {})
        audit = PredictionAudit(
            match_id=match_id,
            model_name=model_info.get("type", "RandomForestRegressor"),
            model_trained_at=model_info.get("trained_at"),
            request_meta_json=json.dumps({"route": "/api/matches/{match_id}/predict"}),
            response_json=json.dumps(result),
        )
        db.add(audit)
        db.commit()
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.get("/api/players/compare", response_model=list[PlayerCompareRow])
def compare_players(p1: int, p2: int, match_id: int | None = None, db: Session = Depends(get_db)):
    m = db.get(Match, match_id) if match_id else db.query(Match).first()
    if not m:
        raise HTTPException(status_code=400, detail="No matches")

    model, bundle = get_or_train_model(db, force_retrain=False)
    feature_names: list[str] = bundle["feature_names"]

    rows = []
    for pid in [p1, p2]:
        p = db.query(Player).options(joinedload(Player.team)).filter(Player.id == pid).first()
        if not p:
            raise HTTPException(status_code=404, detail=f"Player {pid} not found")
        last5 = _last_n_stats(db, p.id, 5)
        feats = _features_for_player(db, p, m, last5)
        pts = [s.fantasy_points for s in last5] if last5 else [feats["recent_avg"]]
        while len(pts) < 5:
            pts.insert(0, feats["recent_avg"])
        pts = pts[-5:]
        row = {
            "recent_avg": feats["recent_avg"],
            "consistency": feats["consistency"],
            "form_trend": feats["form_trend"],
            "role_feat": feats["role_feat"],
            "pitch_boost": feats["pitch_boost"],
            "venue_fit": feats["venue_fit"],
            "weather": feats["weather"],
        }
        x_df = pd.DataFrame([row]).reindex(columns=feature_names, fill_value=0.0)
        pred = float(max(0, model.predict(x_df)[0]))
        conf = 70.0 + min(25.0, feats["consistency"] * 35)
        rows.append(
            PlayerCompareRow(
                player_id=p.id,
                name=p.name,
                team=p.team.short_code,
                role=p.role,
                predicted_points=round(pred, 1),
                confidence_pct=round(conf, 1),
                last5_form=[round(x, 1) for x in pts],
            )
        )
    return rows


@app.get("/api/analytics/summary")
def analytics_summary(
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    team: str | None = Query(default=None, description="Team short code filter, e.g. MT"),
    db: Session = Depends(get_db),
):
    n_players = db.query(Player).count()
    n_matches = db.query(Match).count()
    stats_q = db.query(PlayerMatchStat).join(Player, Player.id == PlayerMatchStat.player_id).join(Team, Team.id == Player.team_id)
    if date_from is not None:
        stats_q = stats_q.filter(PlayerMatchStat.match_date >= date_from)
    if date_to is not None:
        stats_q = stats_q.filter(PlayerMatchStat.match_date <= date_to)
    if team:
        stats_q = stats_q.filter(Team.short_code == team.upper())

    avg_pts = stats_q.with_entities(PlayerMatchStat.fantasy_points).all()
    avg = sum(x[0] for x in avg_pts) / len(avg_pts) if avg_pts else 0
    teams = db.query(Team).all()
    team_avgs: list[dict[str, Any]] = []
    for t in teams:
        team_q = db.query(PlayerMatchStat).join(Player).filter(Player.team_id == t.id)
        if date_from is not None:
            team_q = team_q.filter(PlayerMatchStat.match_date >= date_from)
        if date_to is not None:
            team_q = team_q.filter(PlayerMatchStat.match_date <= date_to)
        pts = team_q.with_entities(PlayerMatchStat.fantasy_points).all()
        if pts:
            team_avgs.append(
                {"team": t.short_code, "avg_fantasy": round(sum(x[0] for x in pts) / len(pts), 1)}
            )

    role_q = db.query(Player.role, PlayerMatchStat.fantasy_points).join(PlayerMatchStat, Player.id == PlayerMatchStat.player_id).join(Team, Team.id == Player.team_id)
    if date_from is not None:
        role_q = role_q.filter(PlayerMatchStat.match_date >= date_from)
    if date_to is not None:
        role_q = role_q.filter(PlayerMatchStat.match_date <= date_to)
    if team:
        role_q = role_q.filter(Team.short_code == team.upper())
    role_rows = role_q.all()
    role_bucket: dict[str, list[float]] = {}
    for role, fp in role_rows:
        role_bucket.setdefault(role, []).append(float(fp))
    role_averages = [
        {
            "role": role,
            "avg_fantasy": round(sum(vals) / len(vals), 2),
            "samples": len(vals),
        }
        for role, vals in role_bucket.items()
        if vals
    ]

    top_players_q = (
        db.query(Player.name, Team.short_code, Player.role, PlayerMatchStat.fantasy_points, PlayerMatchStat.match_date)
        .join(Team, Team.id == Player.team_id)
        .join(PlayerMatchStat, PlayerMatchStat.player_id == Player.id)
    )
    if date_from is not None:
        top_players_q = top_players_q.filter(PlayerMatchStat.match_date >= date_from)
    if date_to is not None:
        top_players_q = top_players_q.filter(PlayerMatchStat.match_date <= date_to)
    if team:
        top_players_q = top_players_q.filter(Team.short_code == team.upper())
    top_players_q = top_players_q.all()
    player_bucket: dict[str, dict[str, Any]] = {}
    for name, team_code, role, points, _d in top_players_q:
        key = f"{name}|{team_code}|{role}"
        if key not in player_bucket:
            player_bucket[key] = {"name": name, "team": team_code, "role": role, "points": []}
        player_bucket[key]["points"].append(float(points))
    top_players = []
    for item in player_bucket.values():
        pts = item["points"]
        top_players.append(
            {
                "name": item["name"],
                "team": item["team"],
                "role": item["role"],
                "avg_fantasy": round(sum(pts) / len(pts), 2),
                "matches": len(pts),
            }
        )
    top_players.sort(key=lambda x: x["avg_fantasy"], reverse=True)
    top_players = top_players[:12]

    trend_q = db.query(PlayerMatchStat.match_date, PlayerMatchStat.fantasy_points).join(Player, Player.id == PlayerMatchStat.player_id).join(Team, Team.id == Player.team_id)
    if date_from is not None:
        trend_q = trend_q.filter(PlayerMatchStat.match_date >= date_from)
    if date_to is not None:
        trend_q = trend_q.filter(PlayerMatchStat.match_date <= date_to)
    if team:
        trend_q = trend_q.filter(Team.short_code == team.upper())
    trend_rows = trend_q.order_by(PlayerMatchStat.match_date.asc()).all()
    trend_bucket: dict[str, list[float]] = {}
    for d, p in trend_rows:
        key = d.isoformat()
        trend_bucket.setdefault(key, []).append(float(p))
    fantasy_trend = [
        {"date": d, "avg_fantasy": round(sum(vals) / len(vals), 2), "samples": len(vals)}
        for d, vals in trend_bucket.items()
    ]
    fantasy_trend.sort(key=lambda x: x["date"])

    outlier_summary = {"count": 0, "lower_bound": None, "upper_bound": None}
    anomaly_rows = []
    if avg_pts:
        values = [float(x[0]) for x in avg_pts]
        q1 = float(pd.Series(values).quantile(0.25))
        q3 = float(pd.Series(values).quantile(0.75))
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        outlier_summary = {
            "count": int(sum(1 for v in values if v < lower or v > upper)),
            "lower_bound": round(lower, 2),
            "upper_bound": round(upper, 2),
        }

        anomaly_q = (
            db.query(Player.name, Team.short_code, Player.role, PlayerMatchStat.fantasy_points, PlayerMatchStat.match_date)
            .join(Player, Player.id == PlayerMatchStat.player_id)
            .join(Team, Team.id == Player.team_id)
        )
        if date_from is not None:
            anomaly_q = anomaly_q.filter(PlayerMatchStat.match_date >= date_from)
        if date_to is not None:
            anomaly_q = anomaly_q.filter(PlayerMatchStat.match_date <= date_to)
        if team:
            anomaly_q = anomaly_q.filter(Team.short_code == team.upper())
        raw_anomaly = anomaly_q.all()
        for name, team_code, role, fp, d in raw_anomaly:
            if fp < lower or fp > upper:
                anomaly_rows.append(
                    {
                        "name": name,
                        "team": team_code,
                        "role": role,
                        "fantasy_points": round(float(fp), 2),
                        "match_date": d.isoformat(),
                    }
                )
        anomaly_rows = sorted(anomaly_rows, key=lambda x: x["fantasy_points"], reverse=True)[:20]

    return {
        "total_players": n_players,
        "total_matches_scheduled": n_matches,
        "global_avg_fantasy": round(avg, 1),
        "filters_applied": {
            "date_from": date_from.isoformat() if date_from else None,
            "date_to": date_to.isoformat() if date_to else None,
            "team": team.upper() if team else None,
        },
        "team_averages": team_avgs,
        "role_averages": role_averages,
        "top_players": top_players,
        "fantasy_trend": fantasy_trend,
        "outlier_summary": outlier_summary,
        "anomaly_players": anomaly_rows,
    }


@app.get("/api/ml/monitoring")
def ml_monitoring(db: Session = Depends(get_db)):
    status = get_ml_status()
    audits = db.query(PredictionAudit).order_by(PredictionAudit.created_at.asc()).all()
    by_day: dict[str, int] = {}
    recent_scores: list[float] = []
    for a in audits:
        d = a.created_at.date().isoformat()
        by_day[d] = by_day.get(d, 0) + 1
        try:
            payload = json.loads(a.response_json)
            top_score = payload.get("best_choice", {}).get("predicted_points")
            if top_score is not None:
                recent_scores.append(float(top_score))
        except Exception:
            continue
    prediction_volume = [{"date": k, "count": v} for k, v in sorted(by_day.items(), key=lambda x: x[0])]
    avg_top_pred = round(sum(recent_scores) / len(recent_scores), 2) if recent_scores else None
    return {
        "model_status": status,
        "prediction_audit_count": len(audits),
        "prediction_volume": prediction_volume,
        "recent_top_prediction_avg": avg_top_pred,
    }


@app.post("/api/admin/player")
def admin_add_player(body: AdminPlayerIn, db: Session = Depends(get_db)):
    team = db.query(Team).filter(Team.short_code == body.team_short.upper()).first()
    if not team:
        raise HTTPException(status_code=400, detail="Unknown team short code")
    p = Player(name=body.name, team_id=team.id, role=body.role.upper()[:8], base_value=body.base_value)
    db.add(p)
    db.commit()
    db.refresh(p)
    return {"id": p.id, "message": "Player created"}


@app.post("/api/admin/stat")
def admin_add_stat(body: AdminStatIn, db: Session = Depends(get_db)):
    p = db.query(Player).filter(Player.id == body.player_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Player not found")
    md = body.match_date or date.today()
    st = PlayerMatchStat(
        player_id=body.player_id,
        match_id=None,
        match_date=md,
        fantasy_points=body.fantasy_points,
        venue=body.venue,
    )
    db.add(st)
    db.commit()
    return {"message": "Stat recorded"}


@app.get("/api/ml/status", response_model=MlStatusOut)
def ml_status():
    return get_ml_status()


@app.post("/api/ml/train", response_model=MlTrainOut)
def ml_train(db: Session = Depends(get_db)):
    try:
        return train_model_from_match_dataset(db, force=True)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/ml/import-stats-csv", response_model=CsvImportOut)
async def ml_import_stats_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid CSV: {e}") from e

    df.columns = [str(c).strip() for c in df.columns]
    required = {"player_id", "fantasy_points"}
    if not required.issubset(set(df.columns)):
        raise HTTPException(
            status_code=400,
            detail=f"CSV must include columns: {sorted(required)}. Found: {list(df.columns)}",
        )
    imported = 0
    for _, row in df.iterrows():
        pid = int(row["player_id"])
        pts = float(row["fantasy_points"])
        p = db.query(Player).filter(Player.id == pid).first()
        if not p:
            continue
        md = date.today()
        if "match_date" in df.columns and pd.notna(row.get("match_date")):
            try:
                md = pd.to_datetime(row["match_date"], errors="coerce").date()
            except Exception:
                md = date.today()
        venue = ""
        if "venue" in df.columns and pd.notna(row.get("venue")):
            venue = str(row["venue"])[:200]
        st = PlayerMatchStat(
            player_id=pid,
            match_id=None,
            match_date=md,
            fantasy_points=pts,
            venue=venue,
        )
        db.add(st)
        imported += 1
    db.commit()
    return {"rows_imported": imported, "message": "Re-train model with POST /api/ml/train to pick up new data."}


@app.post("/api/ml/upload-dataset", response_model=DatasetUploadOut)
async def ml_upload_dataset(
    file: UploadFile = File(...),
    ingest_to_stats: bool = True,
    train_after_ingest: bool = True,
    db: Session = Depends(get_db),
):
    """
    Upload a match dataset CSV, return analysis, optionally ingest rows into PlayerMatchStat,
    and optionally train/retrain ML model.
    Expected ingest columns: player_id, fantasy_points, optional match_date, venue.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a CSV file.")

    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid CSV: {e}") from e

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV is empty.")

    df.columns = [str(c).strip() for c in df.columns]
    validation = _validate_upload_df(df)
    if not validation["valid"]:
        raise HTTPException(
            status_code=422,
            detail={
                "message": "Dataset validation failed.",
                "validation": validation,
            },
        )

    rows_count, cols_count = df.shape
    duplicate_rows = int(df.duplicated().sum())
    missing_by_column = {col: int(val) for col, val in df.isna().sum().to_dict().items()}
    numeric_cols = df.select_dtypes(include=["number"]).columns.tolist()
    categorical_cols = df.select_dtypes(exclude=["number"]).columns.tolist()

    numeric_summary: dict[str, Any] = {}
    if numeric_cols:
        describe_df = df[numeric_cols].describe().round(4).fillna(0)
        numeric_summary = describe_df.to_dict()

    target_distribution = None
    if "fantasy_points" in df.columns:
        fp = pd.to_numeric(df["fantasy_points"], errors="coerce")
        target_distribution = {
            "count": int(fp.notna().sum()),
            "mean": float(fp.mean()) if fp.notna().any() else None,
            "std": float(fp.std()) if fp.notna().sum() > 1 else 0.0,
            "min": float(fp.min()) if fp.notna().any() else None,
            "max": float(fp.max()) if fp.notna().any() else None,
        }

    correlation_with_target = None
    if "fantasy_points" in df.columns and numeric_cols:
        corr_series = df[numeric_cols].corr(numeric_only=True).get("fantasy_points")
        if corr_series is not None:
            correlation_with_target = {
                k: float(v)
                for k, v in corr_series.dropna().sort_values(ascending=False).head(15).to_dict().items()
            }

    uploads_dir = Path(__file__).resolve().parent.parent / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    safe_name = file.filename.replace(" ", "_")
    save_path = uploads_dir / safe_name
    save_path.write_bytes(raw)

    ingest_result = {"ingested": False, "rows_imported": 0, "message": "Skipped ingest."}
    can_ingest = {"player_id", "fantasy_points"}.issubset(set(df.columns))

    if ingest_to_stats and can_ingest:
        pid_series = pd.to_numeric(df["player_id"], errors="coerce")
        fp_series = pd.to_numeric(df["fantasy_points"], errors="coerce")
        parsed_dates = pd.to_datetime(df["match_date"], errors="coerce") if "match_date" in df.columns else None
        imported = 0
        skipped = 0
        for _, row in df.iterrows():
            if pd.isna(row.get("player_id")) or pd.isna(row.get("fantasy_points")):
                skipped += 1
                continue

            row_idx = row.name
            pid_val = pid_series.iloc[row_idx]
            pts_val = fp_series.iloc[row_idx]
            if pd.isna(pid_val) or pd.isna(pts_val):
                skipped += 1
                continue

            pid = int(pid_val)
            pts = float(pts_val)
            player = db.query(Player).filter(Player.id == pid).first()
            if not player:
                skipped += 1
                continue

            md = date.today()
            if "match_date" in df.columns and pd.notna(row.get("match_date")):
                parsed = parsed_dates.iloc[row_idx] if parsed_dates is not None else pd.NaT
                if pd.notna(parsed):
                    md = parsed.date()
            venue = ""
            if "venue" in df.columns and pd.notna(row.get("venue")):
                venue = str(row["venue"])[:200]

            db.add(
                PlayerMatchStat(
                    player_id=pid,
                    match_id=None,
                    match_date=md,
                    fantasy_points=pts,
                    venue=venue,
                )
            )
            imported += 1
        db.commit()
        ingest_result = {
            "ingested": True,
            "rows_imported": imported,
            "rows_skipped": skipped,
            "message": "Rows imported into player_match_stats.",
        }
    elif ingest_to_stats and not can_ingest:
        ingest_result = {
            "ingested": False,
            "rows_imported": 0,
            "message": "CSV missing required ingest columns: player_id, fantasy_points.",
        }

    train_result = None
    if train_after_ingest and ingest_result["ingested"]:
        try:
            train_result = train_model_from_match_dataset(db, force=True)
        except Exception as e:  # noqa: BLE001
            train_result = {"message": f"Training failed: {e}"}

    # Always attempt CSV-native ML predictions regardless of DB ingest success
    model_recommendations = None
    try:
        model_recommendations = predict_from_csv_df(df)
    except Exception as e:  # noqa: BLE001
        model_recommendations = {"error": str(e)}

    analysis_payload = {
        "shape": {"rows": rows_count, "columns": cols_count},
        "columns": df.columns.tolist(),
        "numeric_columns": numeric_cols,
        "categorical_columns": categorical_cols,
        "duplicate_rows": duplicate_rows,
        "missing_by_column": missing_by_column,
        "numeric_summary": numeric_summary,
        "target_distribution": target_distribution,
        "top_correlations_with_fantasy_points": correlation_with_target,
    }
    upload_log = DatasetUpload(
        file_name=file.filename,
        file_path=str(save_path),
        rows_count=rows_count,
        columns_count=cols_count,
        ingest_to_stats=bool(ingest_result["ingested"]),
        rows_imported=int(ingest_result["rows_imported"]),
        analysis_json=json.dumps(analysis_payload),
    )
    db.add(upload_log)
    db.commit()

    return {
        "file_name": file.filename,
        "saved_to": str(save_path),
        "validation": validation,
        "analysis": analysis_payload,
        "ingest_result": ingest_result,
        "train_result": train_result,
        "model_recommendations": model_recommendations,
    }


@app.get("/api/players")
def list_players(db: Session = Depends(get_db)):
    players = db.query(Player).options(joinedload(Player.team)).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "team": p.team.short_code,
            "role": p.role,
            "base_value": p.base_value,
        }
        for p in players
    ]
