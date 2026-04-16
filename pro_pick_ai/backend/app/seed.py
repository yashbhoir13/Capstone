"""Seed demo data into PostgreSQL. Run: python -m app.seed"""
from __future__ import annotations

import random
from datetime import date, timedelta

from app.database import SessionLocal, engine
from app.models_db import Base, Match, Player, PlayerMatchStat, Team


def run_seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Team).count() > 0:
            print("Database already seeded.")
            return

        teams_data = [
            ("Mumbai Titans", "MT"),
            ("Delhi Strikers", "DS"),
            ("Chennai Kings", "CK"),
            ("Bangalore Royals", "BR"),
        ]
        teams = []
        for name, code in teams_data:
            t = Team(name=name, short_code=code)
            db.add(t)
            teams.append(t)
        db.flush()

        roles_cycle = ["BAT", "BAT", "BOWL", "AR", "WK", "BOWL", "BAT", "AR"]
        players: list[Player] = []
        for ti, team in enumerate(teams):
            for pi in range(6):
                p = Player(
                    name=f"{team.short_code} Player {pi+1}",
                    team_id=team.id,
                    role=roles_cycle[(ti * 6 + pi) % len(roles_cycle)],
                    base_value=round(7 + random.random() * 4, 1),
                )
                db.add(p)
                players.append(p)
        db.flush()

        today = date.today()
        venues = ["Wankhede", "Chinnaswamy", "Chepauk", "Arun Jaitley"]
        pitches = ["batting", "bowling", "balanced"]

        for m in range(8):
            mt = Match(
                home_team_id=teams[m % 4].id,
                away_team_id=teams[(m + 1) % 4].id,
                venue=venues[m % len(venues)],
                match_date=today + timedelta(days=m * 3),
                format="T20",
                pitch_type=pitches[m % len(pitches)],
                weather_factor=0.98 + random.random() * 0.06,
            )
            db.add(mt)
        db.flush()

        for p in players:
            base = 25 + random.random() * 40
            for g in range(8):
                d = today - timedelta(days=7 * (g + 1))
                fp = max(0, base + random.gauss(0, 18) + g * random.uniform(-2, 3))
                st = PlayerMatchStat(
                    player_id=p.id,
                    match_id=None,
                    match_date=d,
                    fantasy_points=round(fp, 1),
                    venue=random.choice(venues),
                )
                db.add(st)

        db.commit()
        print("Seeded teams, players, matches, and historical stats.")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
