# Fireflies Clone: Meeting Notes and Transcription Platform

A full-stack clone of [Fireflies.ai](https://fireflies.ai): a meetings library, an interactive transcript with a player, AI-style notes (summary, action items, chapters), full create / edit / delete, and a set of bonus features. Built for the Scaler SDE Fullstack assignment.

| | |
|---|---|
| **Live demo** | https://fireflies-clone-psi-lime.vercel.app |
| **API (Swagger docs)** | https://fireflies-clone-ogeh.onrender.com/docs |
| **Repository** | https://github.com/lakshayaroraaa/fireflies-clone |

> The hosted backend runs on a free tier with an ephemeral database: it can take about a minute to wake up, and meetings you add are reset when it restarts. See [Assumptions and limitations](#assumptions-and-limitations).

---

## Features

### Core
| Area | What it does |
|---|---|
| **Home** | Greeting, stats (meetings, hours recorded, open and overdue action items), recent meetings and a cross-meeting to-do list where you can tick items off. |
| **Meetings library** | List with title, date, duration, participants and summary snippet. Search by title / participant / tag, filter by participant and date range, sort newest or oldest. Top bar with profile, settings, notifications and a Capture menu. |
| **Meeting detail** | Interactive transcript with speaker labels and timestamps. Player with seek bar, play / pause, speed and ±10s skip. Click a line to seek, and the transcript follows the player. In-transcript search with highlighted matches and next / previous. Speaker talk-time panel that filters the transcript. |
| **AI notes** | Summary, action items (with owner and due date) and chapters / topics. Generated automatically for every new transcript, and can be regenerated. |
| **CRUD** | Create a meeting from a **form**, **pasted transcript** or **uploaded file** (`.txt`, `.vtt`, `.json`). Edit title, participants, date and tags. Delete from the library or detail page. Add, edit, complete and delete action items. Everything persists in SQLite. |
| **Fireflies look and feel** | Dark theme, icon rail, promo banner, channels sidebar, Ask Fred panel, modals, toasts, notification panel, settings and profile placeholders. "Coming soon" toasts for live bots, real speech-to-text, integrations, team sharing and auth. |

### Bonus
| Feature | Details |
|---|---|
| **Highlights, comments, soundbites** | Hover a transcript line to star it, comment on it, or save it as a soundbite (a clip range). All are listed in a "Highlights and soundbites" section and included in exports. |
| **Export** | Download a meeting as **PDF**, **Markdown** or **plain text**. |
| **Global search** | `Ctrl/Cmd + K` searches titles, summaries, tags, transcript lines and action items. A transcript result opens the meeting at that moment. |
| **Tags / topics filtering** | Tags are auto-generated, editable, and filterable from clickable chips in the library. |
| **Ask Fred (chat)** | Ask questions about one meeting or all meetings, with clickable source lines. Works offline; uses Claude if `ANTHROPIC_API_KEY` is set. |
| **Dark mode** | Dark by default, with a light theme switch in Settings (remembered in the browser). |

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React, **TypeScript**, Tailwind CSS v4, lucide-react icons |
| Backend | **FastAPI** (Python), Pydantic v2, SQLAlchemy 2 ORM, `python-multipart` for uploads, `fpdf2` for PDF export |
| Database | **SQLite** (a single file, `backend/fireflies.db`) |
| Hosting | Vercel (frontend), Render (backend) |

---

## Architecture

```
┌───────────────────────────┐        JSON over HTTP        ┌──────────────────────────────┐
│  Next.js frontend (Vercel) │ ───────────────────────────▶ │  FastAPI backend (Render)     │
│  React client components   │ ◀─────────────────────────── │                              │
│  lib/*.ts = API client     │   NEXT_PUBLIC_API_URL        │  routers/   HTTP endpoints    │
└───────────────────────────┘                              │  services/  business logic    │
                                                           │  models.py  SQLAlchemy tables │
                                                           │  schemas.py Pydantic shapes   │
                                                           └──────────────┬───────────────┘
                                                                          │ SQLAlchemy
                                                                   ┌──────▼──────┐
                                                                   │   SQLite    │
                                                                   └─────────────┘
```

**Why it is laid out this way**

- **Routers stay thin.** A router validates input, calls a service, and returns a schema. Logic that is more than a few lines lives in `services/`, which makes it easy to test and read.
- **Schemas are separate from models.** `models.py` describes the database; `schemas.py` describes what the API accepts and returns, so the two can change independently.
- **The frontend has one API layer.** Components never call `fetch` directly. They use the typed functions in `src/lib/`, so a backend change touches one place.
- **No heavy state library.** Pages own their data with `useState` / `useEffect`, and a small context provides toasts.
- **Generated notes are pure functions.** `services/summary.py` takes transcript segments and returns notes, with no database access.

### Project structure
```
backend/
  main.py              app, CORS, router registration, first-run seeding
  database.py          engine and session
  models.py            SQLAlchemy tables
  schemas.py           Pydantic request / response shapes
  seed.py              demo data (python seed.py resets the database)
  routers/             meetings, ingest (upload + summarize), action_items, annotations,
                       tags, search, export, ask, notifications
  services/            transcript (parsers), summary (notes generator), meeting_builder,
                       participants, tags, export, ask
frontend/src/
  app/                 page.tsx (Home), meetings/page.tsx (library), meeting/[id]/page.tsx (detail), layout, globals.css
  components/          shell (IconRail, Topbar, modals, toasts), library, meeting/ (player,
                       transcript, summary, action items), AskChat, GlobalSearch, SettingsModal
  lib/                 API client, types and helpers
samples/               example .txt / .vtt / .json transcripts for testing uploads
```

---

## Getting started

You need **Python 3.10+** and **Node.js 20+**.

### 1. Backend
```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
The API runs at http://127.0.0.1:8000 with interactive docs at http://127.0.0.1:8000/docs.
On first start the database is created and filled with 5 demo meetings. To reset it to the demo data at any time: `python seed.py`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000. The frontend talks to `http://127.0.0.1:8000` unless `NEXT_PUBLIC_API_URL` says otherwise.

### Try it
- Capture ▸ **Add transcript** ▸ upload a file from `samples/` and watch the notes appear.
- Press `Ctrl/Cmd + K` and search for "pilot".
- Open a meeting, hover a transcript line, and star, comment or clip it.
- Open the **Ask Fred** tab and ask "What are the action items?".

### Environment variables
| Variable | Where | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | frontend | `http://127.0.0.1:8000` | Base URL of the API (no trailing slash). |
| `CORS_ORIGINS` | backend | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated frontend URLs allowed to call the API. |
| `SEED_ON_START` | backend | `true` | Set to `false` to stop loading demo data into an empty database. |
| `ANTHROPIC_API_KEY` | backend | _unset_ | Optional. Lets Ask Fred answer with Claude; without it a built-in keyword engine answers. |
| `ASK_MODEL` | backend | `claude-haiku-5-5` | Optional. Model used when the key is set. |

---

## Database schema

SQLite, 10 tables. Deleting a meeting removes its transcript, action items, topics and annotations (cascade).

```
participants ──┐                          ┌── tags
   id, name,   │   meeting_participants   │      id, name (unique)
   email       ├──────────┐   ┌───────────┤
               │          ▼   ▼           │   meeting_tags
               │        meetings ◀────────┘   (meeting_id, tag_id)
               │          id, title, date, duration_sec, media_url,
               │          summary, created_at
               │            │
        ┌──────┴──┬─────────┼──────────────┬─────────────┐
        ▼         ▼         ▼              ▼             ▼
 transcript_   action_    topics       annotations   (notifications:
  segments      items                                 standalone)
```

| Table | Key columns | Notes |
|---|---|---|
| `meetings` | `title`, `date`, `duration_sec`, `summary`, `media_url` | `media_url` is reserved for a real recording. Indexed on `title` and `date` for search and sorting. |
| `participants` | `name`, `email` (unique) | A person can attend many meetings. |
| `meeting_participants` | `meeting_id`, `participant_id` | Many-to-many link. |
| `transcript_segments` | `meeting_id`, `speaker`, `start_sec`, `end_sec`, `text` | One row per spoken line. Timestamps drive the player and click-to-seek. |
| `action_items` | `meeting_id`, `text`, `assignee`, `due_date`, `done` | |
| `topics` | `meeting_id`, `title`, `start_sec` | The chapters / outline. |
| `tags` / `meeting_tags` | `name` (unique) | Many-to-many, so a tag is stored once and shared by meetings. |
| `annotations` | `meeting_id`, `segment_id`, `kind`, `body`, `start_sec`, `end_sec` | `kind` is `highlight`, `comment` or `soundbite`. One table for all three keeps the code small. |
| `notifications` | `tab`, `icon`, `title`, `body`, `action`, `unread` | Powers the bell panel. |

**Design choices**
- **Speakers are plain text on each segment**, not a foreign key, because uploaded transcripts often contain speakers who are not registered participants. Participants are added automatically from the speakers.
- **Segments are individual rows**, not one big text blob. That makes click-to-seek, in-transcript search, speaker filtering and per-line annotations simple queries.
- **Annotations copy `start_sec` / `end_sec`** from their line, so a soundbite is a self-contained clip range.

---

## API overview

Interactive documentation: `/docs` (Swagger UI).

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/meetings` | List. Query: `q`, `participant`, `tag`, `date_from`, `date_to`, `sort` (`newest` / `oldest`). |
| POST | `/meetings` | Create from JSON (`title`, `participants`, optional `transcript`, `date`). |
| POST | `/meetings/upload` | Create from a `.txt`, `.vtt` or `.json` file (multipart; optional `title`, `participants`, `date`). |
| GET | `/meetings/{id}` | Detail: transcript, action items, topics, tags, annotations. |
| PATCH | `/meetings/{id}` | Edit `title`, `participants`, `tags`, `date`. |
| DELETE | `/meetings/{id}` | Delete (cascades). |
| GET | `/meetings/{id}/transcript?q=` | Transcript lines matching a query. |
| POST | `/meetings/{id}/summarize` | Regenerate summary and topics (existing action items are kept). |
| GET | `/meetings/{id}/export?format=pdf\|md\|txt` | Download the meeting. |
| GET | `/action-items?done=&limit=` | Action items from every meeting, with the meeting title (used by Home). |
| POST | `/meetings/{id}/action-items` | Add an action item. |
| PATCH / DELETE | `/action-items/{id}` | Edit (`text`, `assignee`, `due_date`, `done`) or delete. |
| POST | `/meetings/{id}/annotations` | Highlight, comment on or clip a transcript line. |
| PATCH / DELETE | `/annotations/{id}` | Edit a comment or remove an annotation. |
| GET | `/tags` | Tags in use, with counts. |
| GET | `/search?q=` | Global search across meetings, transcript lines and action items. |
| POST | `/ask` | Ask a question (`question`, optional `meeting_id`). |
| GET / DELETE | `/notifications` | List, or clear all. |
| PATCH / DELETE | `/notifications/{id}` | Mark read, or dismiss. |

Errors use standard status codes: `404` for a missing record, `422` for invalid input (bad file type, empty transcript, empty comment).

---

## How the generated notes work

There is no paid LLM behind the summaries. `services/summary.py` uses explainable heuristics, which makes the output deterministic, free and fast.

- **Summary**: an opening line (who spoke and the main themes) plus the two most informative sentences. Sentences score higher for frequent topic words and decision cues ("agreed", "deadline", "priority"), and lower for greetings and first-person asides.
- **Action items**: sentences where someone commits ("I'll…") or is asked ("Can you…?"). They are rewritten as short imperatives, assigned to the speaker or the person addressed, and given a due date when the text says "by Friday", "tomorrow" or "next week".
- **Topics**: the transcript is split into chunks and each chunk is titled with its most distinctive word or phrase (TF-IDF across chunks).
- **Transcript parsing** (`services/transcript.py`): plain text (`Speaker: words`, optional `[mm:ss]`), WebVTT (including `<v Speaker>` tags) and JSON (a list, or an object with `segments` / `transcript`).
- **Ask Fred**: the local engine scores transcript lines by keyword overlap and answers by quoting the best matches with clickable timestamps. It also handles questions about action items, summary, topics, participants and duration. With `ANTHROPIC_API_KEY` set, Claude answers instead, and any failure falls back to the local engine.

To swap in a real LLM for summaries, replace `generate_notes` with a function that returns the same dictionary shape.

---

## Assumptions and limitations

- **No real speech-to-text.** As allowed by the brief, transcripts are seeded, pasted or uploaded. The player is a simulated clock with a "placeholder player" label, since there is no audio.
- **No real authentication.** There is a single built-in user ("Lakshay"). Login, team sharing, the live meeting bot and integrations show "Coming soon".
- **Notes are heuristic**, so quality on long or messy transcripts is limited compared with a real LLM.
- **Hosted data is not permanent.** SQLite on Render's free tier lives on an ephemeral disk, so the database resets when the service restarts. On start-up it reloads the 5 demo meetings. A persistent deployment would use a Render disk or PostgreSQL; only `database.py` would need to change.
- **Cold starts.** The free backend sleeps after inactivity, so the first request can take around a minute.
- **PDF export** uses a built-in Latin-1 font, so characters outside it are replaced with `?`.
- **Dates** for new meetings are stored as UTC; the date picker sets the calendar day.
- **Fireflies resemblance** is based on screenshots of the home, library and notification screens. The meeting detail page follows Fireflies' structure but was built from public descriptions, not a screenshot.

---

## Deployment

**Backend (Render, Web Service)**: root directory `backend`; build command `pip install -r requirements.txt`; start command `uvicorn main:app --host 0.0.0.0 --port $PORT`; environment variable `CORS_ORIGINS` set to the Vercel URL. A `render.yaml` blueprint with the same settings is included.

**Frontend (Vercel)**: root directory `frontend`; environment variable `NEXT_PUBLIC_API_URL` set to the Render URL. Redeploy after changing it, because it is baked in at build time.

---

## Sample files

`samples/` has one transcript in each supported format (`sprint-planning.txt`, `design-sync.vtt`, `customer-call.json`) for testing uploads.
