# Backend (FastAPI + Scikit-learn)

## Setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API base URL: `http://127.0.0.1:8000`

Docs: `http://127.0.0.1:8000/docs`

## Endpoints

- `POST /predict/player`
- `POST /compare/players`
- `POST /predict/team-win`
- `GET /recommendations/top-players?limit=10`
- `GET /analytics/trend/{player_name}`
- `GET /model/metadata`
