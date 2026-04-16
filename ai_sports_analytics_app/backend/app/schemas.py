from pydantic import BaseModel, Field


class PlayerStats(BaseModel):
    matches_played: int = Field(..., ge=1)
    average_score: float = Field(..., ge=0)
    strike_rate: float = Field(..., ge=0)
    fitness_level: float = Field(..., ge=0, le=100)
    opponent_difficulty: float = Field(..., ge=1, le=10)


class ComparePlayersRequest(BaseModel):
    player_a: PlayerStats
    player_b: PlayerStats


class TeamWinRequest(BaseModel):
    team_a_strength: float = Field(..., ge=0, le=100)
    team_b_strength: float = Field(..., ge=0, le=100)
    team_a_form: float = Field(..., ge=0, le=100)
    team_b_form: float = Field(..., ge=0, le=100)
    team_a_avg_fitness: float = Field(..., ge=0, le=100)
    team_b_avg_fitness: float = Field(..., ge=0, le=100)


class PlayerProfile(BaseModel):
    player_name: str
    matches_played: int = Field(..., ge=1)
    average_score: float = Field(..., ge=0)
    strike_rate: float = Field(..., ge=0)
    fitness_level: float = Field(..., ge=0, le=100)
    opponent_difficulty: float = Field(..., ge=1, le=10)
