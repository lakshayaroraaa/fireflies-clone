from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import os

import models
from database import engine, Base

from routers import meetings, action_items, ingest, notifications, annotations, tags, search, export, ask

Base.metadata.create_all(bind=engine)

# A fresh hosted database starts empty, so load the demo meetings once. Set SEED_ON_START=false to skip.
if os.getenv("SEED_ON_START", "true").lower() != "false":
    from seed import seed_if_empty
    seed_if_empty()

# Comma separated list. Add your deployed frontend URL here (env var CORS_ORIGINS) in production.
ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]

app = FastAPI(title="Fireflies Clone API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest.router)
app.include_router(meetings.router)
app.include_router(action_items.router)
app.include_router(notifications.router)
app.include_router(annotations.router)
app.include_router(tags.router)
app.include_router(search.router)
app.include_router(export.router)
app.include_router(ask.router)


@app.get("/")
def read_root():
    return {"message": "Hello, Fireflies clone is running!"}
