# Frontend

React and Vite client for AI Mystery Investigation. During development, Vite serves the interface on `http://localhost:3000` and proxies `/api` requests to the FastAPI backend at `http://127.0.0.1:8000`.

## Run locally

1. Start the backend using the steps in the root [README](../README.md).
2. In this directory, run `npm ci` once, then `npm run dev`.
3. Open `http://localhost:3000` and choose **Enter as Guest** or create an account.

For a single-server run, use `npm run build` here, then start the backend. FastAPI serves the built site at `http://localhost:8000` when `dist/` exists.

## Verify

- `npm test` runs frontend API session tests.
- `npm run lint` runs TypeScript checks.
- `npm run build` creates the production client.

The client never calls an LLM directly. The backend can use Gemini for exhibit-pair analysis and theory feedback when configured; official suspect decisions and the game score remain server-controlled. Without the backend API key, it uses deterministic local review.
