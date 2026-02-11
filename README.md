# SmartCal — AI Smart Calendar & Home Hub

An open-source AI-powered calendar and home hub running on a desktop Mac, accessed via a Raspberry Pi 5 (15.6" touchscreen kiosk) and any LAN browser.

## Features

- **Google Calendar** — Full CRUD with bidirectional sync
- **Voice Assistant** — Wake word → STT → Claude → TTS pipeline
- **Smart Home** — Home Assistant integration with room-based controls
- **AI Agents** — Scheduled agents for briefings, meal plans, workday planning
- **Alerts** — Configurable rules with Discord/iMessage/screen notifications
- **Productivity** — Workday timeline, goal tracking, meal planning

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Zustand |
| Backend | Python FastAPI, APScheduler, structlog |
| Database | Supabase (PostgreSQL) with Realtime |
| Voice | Whisper.cpp (STT), Piper (TTS), openWakeWord, Silero VAD |
| AI | Claude Agent SDK |
| Smart Home | Home Assistant WebSocket API |

## Quick Start

```bash
# 1. Clone and setup
git clone <repo-url>
cd ClaudeCalendar
./scripts/setup.sh

# 2. Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
# Edit both files with your API keys

# 3. Run development servers
./scripts/dev.sh
```

## Development

```bash
# Frontend only
cd frontend && npm run dev

# Backend only
cd backend && uvicorn app.main:app --reload --port 8000

# Both (recommended)
./scripts/dev.sh
```

## Project Structure

```
ClaudeCalendar/
├── frontend/          # Next.js 15 (App Router)
├── backend/           # Python FastAPI
├── supabase/          # Database migrations
├── voice_models/      # Downloaded ML models (git-ignored)
├── agent_context/     # Persistent agent memory (git-ignored)
├── scripts/           # Setup and utility scripts
└── docker-compose.yml # Optional containerization
```

## Environment Variables

See `backend/.env.example` and `frontend/.env.local.example` for all required configuration.

## Raspberry Pi Kiosk Setup

```bash
./scripts/setup_pi.sh
```

This configures Chromium in kiosk mode pointing to your Mac's IP.

## License

MIT
