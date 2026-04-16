# AI Sports Analytics - Player Performance Prediction App

Modern mobile + AI backend system to predict player performance and analyze team outcomes.

## Architecture

- Mobile App: React Native (Expo)
- Backend API: FastAPI
- ML: Scikit-learn (Linear Regression, Decision Tree, Random Forest, Logistic Regression)
- Data: Demo sports dataset generated and stored in `backend/data/players_demo.csv`
- Visualizations: Mobile chart components (line, bar, pie)

## Features Implemented

1. Player Performance Prediction
- Inputs: matches played, average score, strike rate, fitness level, opponent difficulty
- Outputs:
  - Expected runs/goals
  - Performance rating (Poor, Average, Good, Excellent)
  - Win contribution percentage

2. Player Comparison
- Compare two players side by side
- Graphical bar comparison
- Better player recommendation

3. Team Winning Probability
- Team A vs Team B probability
- Pie chart visualization

4. Player Recommendation System
- Ranked top players based on expected performance and contribution

5. Performance Trend Analysis
- Runs/goals trend line
- Rating trend line
- Improvement-over-time metrics (API ready)
6. Authentication + Saved Profiles
- API key protected routes (`x-api-key`)
- Save and list player profiles (`/profiles`)
7. Radar Chart
- Dedicated radar comparison screen in mobile app

## Backend Run

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Mobile Run

```bash
cd mobile
npm install
npm run start
```

Update backend URL in `mobile/src/api.js` if needed.

## API Routes

- `POST /predict/player`
- `POST /compare/players`
- `POST /predict/team-win`
- `GET /recommendations/top-players?limit=10`
- `GET /analytics/trend/{player_name}`
- `GET /model/metadata`
- `GET /profiles`
- `POST /profiles`

All protected endpoints require header:
- `x-api-key: sports-secret-123`

## Docker Deployment

```bash
cd ai_sports_analytics_app
docker compose up --build
```

Backend: `http://localhost:8000`
