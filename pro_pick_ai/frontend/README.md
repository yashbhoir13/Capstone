# ProPick AI — Frontend only

Responsive React app (Vite + Tailwind + Recharts). **Runs standalone** with built-in mock data — no Python or PostgreSQL required.

## Run

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

## What you get

- **Home** — landing
- **Matches** — pick a fixture
- **Dashboard** — best / safe / risky / value / captain / vice / 3 backups, charts (ranking, form line, feature importance)
- **Compare** — two players + bar chart
- **Analytics** — summary + pie chart
- **Admin** — in demo mode, saves to **localStorage** only

## Optional: real API

Create `.env`:

```env
VITE_USE_API=true
VITE_API_URL=http://127.0.0.1:8000
```

Start the FastAPI backend; Vite proxies `/api` to port 8000 in dev (`vite.config.js`).

If the API is unreachable, the app **falls back to mock data** when `VITE_USE_API=true`.

## Build static files

```bash
npm run build
```

Output in `dist/` — serve with any static host or the provided nginx Docker setup in the parent project.
