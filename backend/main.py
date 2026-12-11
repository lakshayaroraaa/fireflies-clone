from fastapi import FastAPI
from database import engine, Base
import models

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Fireflies Clone API")

@app.get("/")
def read_root():
    return {"message": "Hello, Fireflies clone is running!"}
