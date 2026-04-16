from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Team(Base):
    __tablename__ = "teams"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    short_code: Mapped[str] = mapped_column(String(8), nullable=False)

    players: Mapped[list["Player"]] = relationship(back_populates="team")


class Player(Base):
    __tablename__ = "players"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)  # BAT, BOWL, AR, WK
    base_value: Mapped[float] = mapped_column(Float, default=8.0)  # salary proxy for value pick

    team: Mapped["Team"] = relationship(back_populates="players")
    stats: Mapped[list["PlayerMatchStat"]] = relationship(back_populates="player")


class Match(Base):
    __tablename__ = "matches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    home_team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"), nullable=False)
    away_team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"), nullable=False)
    venue: Mapped[str] = mapped_column(String(200), nullable=False)
    match_date: Mapped[date] = mapped_column(Date, nullable=False)
    format: Mapped[str] = mapped_column(String(16), default="T20")  # T20, ODI
    pitch_type: Mapped[str] = mapped_column(String(64), default="balanced")  # batting, bowling, balanced
    weather_factor: Mapped[float] = mapped_column(Float, default=1.0)  # 0.85-1.15
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class PlayerMatchStat(Base):
    __tablename__ = "player_match_stats"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    player_id: Mapped[int] = mapped_column(ForeignKey("players.id"), nullable=False)
    match_id: Mapped[int | None] = mapped_column(ForeignKey("matches.id"), nullable=True)
    match_date: Mapped[date] = mapped_column(Date, nullable=False)
    fantasy_points: Mapped[float] = mapped_column(Float, nullable=False)
    venue: Mapped[str] = mapped_column(String(200), default="")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    player: Mapped["Player"] = relationship(back_populates="stats")


class DatasetUpload(Base):
    __tablename__ = "dataset_uploads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    rows_count: Mapped[int] = mapped_column(Integer, default=0)
    columns_count: Mapped[int] = mapped_column(Integer, default=0)
    ingest_to_stats: Mapped[bool] = mapped_column(default=False)
    rows_imported: Mapped[int] = mapped_column(Integer, default=0)
    analysis_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class PredictionAudit(Base):
    __tablename__ = "prediction_audit"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    match_id: Mapped[int] = mapped_column(ForeignKey("matches.id"), nullable=False)
    model_name: Mapped[str] = mapped_column(String(128), default="RandomForestRegressor")
    model_trained_at: Mapped[str | None] = mapped_column(String(64), nullable=True)
    request_meta_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    response_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
