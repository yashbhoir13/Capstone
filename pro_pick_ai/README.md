# ProPick AI

Full-stack **Player Prediction** web app: React (Vite) frontend, **FastAPI** backend, **scikit-learn** models, **PostgreSQL** storage.

## Features

- **Predictions per match** using historical stats, recent form, consistency, venue/pitch/weather-style factors.
- Pick categories:
  - **Best choice** · **Safe choice** · **Risky choice** · **Value choice**
  - **Captain** · **Vice-captain**
  - **3 backup** options
- Each player card: name, team, role, predicted points, confidence %, last-5 form, short rationale.
- **Pages**: Home, Match selection, Prediction dashboard (ranking + form line + feature importance), Compare players, Analytics, Admin (add players / log stats).

## Quick start (Docker — recommended)

```bash
cd pro_pick_ai
docker compose up --build
```

- **Web UI**: [http://localhost:8080](http://localhost:8080) (nginx → API `/api`)
- **API**: [http://localhost:8000](http://localhost:8000)  
- **API docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

The API container runs `python -m app.seed` once to create tables and demo data (skipped if already seeded).

## Local development (without Docker for frontend)

### 1. PostgreSQL

Create database and user matching `DATABASE_URL` (default in `backend/app/config.py`), or start only the DB:

```bash
docker compose up -d db
```

### 2. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
set DATABASE_URL=postgresql+psycopg2://propick:propick@localhost:5432/propick
python -m app.seed
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` to `http://127.0.0.1:8000`.

## Tech stack

| Layer    | Stack                                      |
|----------|---------------------------------------------|
| Frontend | React 18, Vite, Tailwind, React Router, Recharts |
| Backend  | FastAPI, SQLAlchemy 2, psycopg2-binary      |
| ML       | scikit-learn (Random Forest regressor, etc.) |
| DB       | PostgreSQL 15                               |

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/matches` | List upcoming matches |
| GET | `/api/matches/{id}/predict` | Full prediction payload (uses saved **RandomForest** when available) |
| GET | `/api/ml/status` | Last train metadata (`models/propick_model_meta.json`) |
| POST | `/api/ml/train` | Retrain on DB match dataset, save `models/propick_fantasy_model.joblib` |
| POST | `/api/ml/import-stats-csv` | Upload CSV (`player_id`, `fantasy_points`, optional `match_date`, `venue`) → more training rows |
| POST | `/api/ml/upload-dataset` | Upload dataset CSV, run analysis, optional ingest + auto-train |
| GET | `/api/players/compare?p1=&p2=&match_id=` | Side-by-side compare |
| GET | `/api/analytics/summary` | League aggregates |
| GET | `/api/players` | All players (for dropdowns) |
| POST | `/api/admin/player` | Add player |
| POST | `/api/admin/stat` | Append fantasy stat |

### ML pipeline (short)

1. Historical rows in `player_match_stats` are turned into rolling **5-match** feature vectors (form, consistency, venue fit, pitch/role signals).
2. **RandomForestRegressor** predicts next-match fantasy points.
3. After the first train (or any `/api/ml/train`), the model is **persisted**; `/predict` loads it instead of refitting every request.
4. Example CSV: `backend/docs/example_match_stats.csv`.

### Upload dataset from app

Use the **Admin** page:
- `Upload full match dataset + analyze`
- Returns shape, columns, missing values, duplicates, numeric summary, and target stats
- If CSV includes `player_id` and `fantasy_points`, rows are ingested and model is retrained automatically

## Project layout

```
pro_pick_ai/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── ml_service.py
│   │   ├── models_db.py
│   │   ├── database.py
│   │   ├── schemas.py
│   │   └── seed.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

## Notes

- Demo data is synthetic; replace with real league feeds in production.
- Tune model thresholds and add authentication for admin routes in production.
