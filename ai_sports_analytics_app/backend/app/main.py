from __future__ import annotations

import os

from fastapi import FastAPI, Query
from fastapi import Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.ml import compare_players, get_player_trend, get_top_recommendations, load_or_train_models, predict_player, predict_team_win
from app.profiles import list_profiles, save_profile
from app.schemas import ComparePlayersRequest, PlayerProfile, PlayerStats, TeamWinRequest

app = FastAPI(title="AI Sports Analytics API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MODELS = load_or_train_models()
API_KEY = os.getenv("SPORTS_API_KEY", "sports-secret-123")


def check_api_key(x_api_key: str | None = Header(default=None)) -> None:
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


@app.get("/")
def health():
    return {"status": "ok", "service": "AI Sports Analytics – Player Performance Prediction API"}


@app.get("/model/metadata")
def model_metadata(x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return MODELS.metadata


@app.post("/predict/player")
def predict_player_performance(payload: PlayerStats, x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return predict_player(MODELS, payload.model_dump())


@app.post("/compare/players")
def compare(payload: ComparePlayersRequest, x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return compare_players(MODELS, payload.player_a.model_dump(), payload.player_b.model_dump())


@app.post("/predict/team-win")
def team_win(payload: TeamWinRequest, x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return predict_team_win(MODELS, payload.model_dump())


@app.get("/recommendations/top-players")
def top_players(limit: int = Query(default=10, ge=3, le=30), x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return get_top_recommendations(limit=limit)


@app.get("/analytics/trend/{player_name}")
def trend(player_name: str, x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return get_player_trend(player_name)


@app.get("/profiles")
def get_profiles(x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return {"profiles": list_profiles()}


@app.post("/profiles")
def upsert_profile(payload: PlayerProfile, x_api_key: str | None = Header(default=None)):
    check_api_key(x_api_key)
    return {"saved": save_profile(payload.model_dump())}
