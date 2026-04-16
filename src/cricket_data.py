from __future__ import annotations

import csv
import io
import zipfile
from pathlib import Path
from typing import Dict, List, Tuple
from urllib.request import urlopen

import numpy as np
import pandas as pd

DEFAULT_CRICSHEET_ZIP_URL = "https://cricsheet.org/downloads/recently_played_30_csv2.zip"


def download_cricsheet_zip(url: str = DEFAULT_CRICSHEET_ZIP_URL, output_path: str = "data/raw/recent_cricket_csv2.zip") -> str:
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    data = urlopen(url, timeout=60).read()
    out_file.write_bytes(data)
    return str(out_file)


def _safe_int_series(series: pd.Series) -> pd.Series:
    return pd.to_numeric(series, errors="coerce").fillna(0).astype(int)


def _parse_info_csv(text: str) -> Tuple[Dict[str, str], Dict[str, str]]:
    winner = ""
    player_of_match = ""
    player_to_team: Dict[str, str] = {}
    for row in csv.reader(text.splitlines()):
        if len(row) >= 3 and row[0] == "info" and row[1] == "winner":
            winner = row[2]
        elif len(row) >= 3 and row[0] == "info" and row[1] == "player_of_match":
            player_of_match = row[2]
        elif len(row) >= 4 and row[0] == "info" and row[1] == "player":
            team = row[2]
            player = row[3]
            player_to_team[player] = team
    return {"winner": winner, "player_of_match": player_of_match}, player_to_team


def build_player_dataset_from_zip(zip_path: str, max_matches: int = 120) -> pd.DataFrame:
    zf = zipfile.ZipFile(zip_path)
    match_files = [n for n in zf.namelist() if n.endswith(".csv") and not n.endswith("_info.csv") and n != "README.txt"]
    match_files = sorted(match_files)[:max_matches]

    rows: List[Dict] = []
    for file_name in match_files:
        info_name = file_name.replace(".csv", "_info.csv")
        if info_name not in zf.namelist():
            continue

        info_text = zf.read(info_name).decode("utf-8", errors="ignore")
        meta, player_to_team = _parse_info_csv(info_text)
        match_df = pd.read_csv(io.StringIO(zf.read(file_name).decode("utf-8", errors="ignore")))

        for col in ["runs_off_bat", "extras", "wides", "noballs", "byes", "legbyes", "penalty"]:
            if col in match_df.columns:
                match_df[col] = _safe_int_series(match_df[col])

        bat = (
            match_df.groupby("striker", dropna=True)
            .agg(
                batting_runs=("runs_off_bat", "sum"),
                balls_faced=("ball", "count"),
                fours=("runs_off_bat", lambda s: int((s == 4).sum())),
                sixes=("runs_off_bat", lambda s: int((s == 6).sum())),
            )
            .reset_index()
            .rename(columns={"striker": "player"})
        )

        dismissals = (
            match_df.loc[match_df["player_dismissed"].notna() & (match_df["player_dismissed"] != "")]
            .groupby("player_dismissed")
            .size()
            .rename("dismissals")
            .reset_index()
            .rename(columns={"player_dismissed": "player"})
        )
        bat = bat.merge(dismissals, on="player", how="left").fillna({"dismissals": 0})
        bat["dismissals"] = bat["dismissals"].astype(int)
        bat["strike_rate"] = (bat["batting_runs"] / bat["balls_faced"].replace(0, np.nan) * 100).fillna(0.0)

        match_df["runs_conceded_ball"] = match_df["runs_off_bat"] + match_df["extras"]
        bowl = (
            match_df.groupby("bowler", dropna=True)
            .agg(
                balls_bowled=("ball", "count"),
                runs_conceded=("runs_conceded_ball", "sum"),
                wickets=("wicket_type", lambda s: int(s.notna().sum())),
            )
            .reset_index()
            .rename(columns={"bowler": "player"})
        )
        bowl["economy_rate"] = (bowl["runs_conceded"] / bowl["balls_bowled"].replace(0, np.nan) * 6).fillna(0.0)

        player_df = bat.merge(bowl, on="player", how="outer").fillna(0)
        player_df["match_id"] = file_name.replace(".csv", "")
        player_df["team"] = player_df["player"].map(player_to_team).fillna("Unknown")
        player_df["winner"] = meta["winner"]
        player_df["player_of_match"] = (player_df["player"] == meta["player_of_match"]).astype(int)
        player_df["win_flag"] = (player_df["team"] == player_df["winner"]).astype(int)
        rows.extend(player_df.to_dict(orient="records"))

    if not rows:
        raise ValueError("No cricket rows parsed from zip.")

    full_df = pd.DataFrame(rows)
    full_df["workload"] = full_df["balls_faced"] + full_df["balls_bowled"]
    full_df["fantasy_points"] = (
        full_df["batting_runs"]
        + full_df["fours"] * 1
        + full_df["sixes"] * 2
        + full_df["wickets"] * 20
        + full_df["player_of_match"] * 25
    )
    full_df["injury_risk"] = (
        (full_df["workload"] > full_df["workload"].quantile(0.80))
        | (full_df["balls_bowled"] > full_df["balls_bowled"].quantile(0.85))
    ).astype(int)

    full_df["performance_tier"] = pd.qcut(
        full_df["fantasy_points"].rank(method="first"), q=3, labels=["low", "medium", "high"]
    )

    out_path = Path("data/processed/cricket_player_dataset.csv")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    full_df.to_csv(out_path, index=False)
    return full_df
