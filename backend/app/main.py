from __future__ import annotations
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import actions, cases, frontend, health, players, recommendations
from . import config
from .services.storage import STORE

@asynccontextmanager
async def lifespan(_: FastAPI):
    STORE.init()
    yield

app = FastAPI(title="AI Mystery Investigation Backend", version="0.2.0", lifespan=lifespan)

# The browser app runs on another origin in development (Vite). Origins come from CORS_ORIGINS.
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])

for module in (health, cases, actions, players, recommendations, frontend):
    app.include_router(module.router)

# Single-server mode: if the frontend was built (../frontend/dist), serve it from this app too.
# API routes above take priority; anything else falls back to the SPA's index.html.
_DIST = config.PROJECT_ROOT.parent / "frontend" / "dist"
if _DIST.is_dir():
    from fastapi.responses import FileResponse
    from fastapi.staticfiles import StaticFiles

    app.mount("/assets", StaticFiles(directory=_DIST / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        target = (_DIST / path).resolve()
        if path and target.is_file() and _DIST.resolve() in target.parents:
            return FileResponse(target)
        return FileResponse(_DIST / "index.html")
