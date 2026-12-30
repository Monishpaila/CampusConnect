# Intellipaat Events API

Flask API for browsing events and creating/listing registrations with Supabase.

## Run locally

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `backend/.env`.
3. Install dependencies and start Flask:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The API listens on `http://localhost:5000` by default. Set `PORT` to use a
different port.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/events` | Browse events; optional `?status=` filter |
| GET | `/api/events/<id>` | Get one event |
| POST | `/api/registrations` | Create a registration |
| GET | `/api/me/registrations?user_id=<uuid>` | List one user's registrations |
| GET | `/api/events/<id>/registrations` | List registrations for an event |

Registration requests use this JSON body:

```json
{
  "user_id": "user-uuid",
  "event_id": "event-uuid"
}
```

Authentication and authorization are intentionally not enabled. CORS allows
requests from any origin. Since the app uses the Supabase publishable key,
Supabase Row Level Security policies still need to allow the requested
operations.

## Deploy to Render

The included `render.yaml` configures a Python web service with `backend` as
its root directory, installs `backend/requirements.txt`, and starts Gunicorn.

In Render, create a Blueprint from this repository, then set these environment
variables when prompted:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Never commit `backend/.env` or any Supabase secret key. The repository ignores
local environment files automatically.
