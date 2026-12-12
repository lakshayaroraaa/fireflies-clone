from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models
from database import engine, Base
from routers import meetings, action_items, ingest, notifications

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Fireflies Clone API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest.router)
app.include_router(meetings.router)
app.include_router(action_items.router)
app.include_router(notifications.router)


@app.get("/")
def read_root():
    return {"message": "Hello, Fireflies clone is running!"}
