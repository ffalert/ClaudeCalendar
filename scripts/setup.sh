#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "=== SmartCal Setup ==="
echo ""

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "Error: Node.js is required. Install from https://nodejs.org"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "Error: Python 3 is required."; exit 1; }
command -v pip3 >/dev/null 2>&1 || { echo "Error: pip3 is required."; exit 1; }

echo "Node.js: $(node --version)"
echo "Python:  $(python3 --version)"
echo ""

# Setup frontend
echo "--- Setting up frontend ---"
cd "$ROOT_DIR/frontend"
npm install
echo "Frontend dependencies installed."
echo ""

# Setup backend
echo "--- Setting up backend ---"
cd "$ROOT_DIR/backend"
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
echo "Backend dependencies installed."
echo ""

# Create env files if they don't exist
if [ ! -f "$ROOT_DIR/backend/.env" ]; then
    cp "$ROOT_DIR/backend/.env.example" "$ROOT_DIR/backend/.env" 2>/dev/null || echo "Note: Create backend/.env from .env.example"
fi

if [ ! -f "$ROOT_DIR/frontend/.env.local" ]; then
    cp "$ROOT_DIR/frontend/.env.local.example" "$ROOT_DIR/frontend/.env.local" 2>/dev/null || echo "Note: Create frontend/.env.local from .env.local.example"
fi

# Download voice models
echo "--- Downloading voice models ---"
"$ROOT_DIR/scripts/download_models.sh"
echo ""

echo "=== Setup complete ==="
echo "Run ./scripts/dev.sh to start development servers."
