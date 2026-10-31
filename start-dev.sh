#!/usr/bin/env bash
# Starts backend (:8000) and frontend (:3000). Run the installs from README.md once first.
cd "$(dirname "$0")"
(cd backend && python -m uvicorn app.main:app --reload --port 8000) &
BE=$!
trap "kill $BE" EXIT
cd frontend && npm run dev
