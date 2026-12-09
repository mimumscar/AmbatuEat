"""Start an isolated copy of the project's travel API for Expo Go on this laptop."""
import os
from pathlib import Path
import secrets
import sys
import tempfile

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / "output/ambatueat-deliverable2"))
os.environ["DATABASE_PATH"] = os.environ.get(
    "AMBATUEAT_DEMO_DATABASE",
    str(Path(tempfile.gettempdir()) / "ambatueat-atlas-mobile-dev.sqlite"),
)
for key in ("ADMIN_PASSWORD", "DEMO_PASSWORD", "MOVE_API_KEY", "FOOD_API_KEY"):
    os.environ[key] = secrets.token_urlsafe(32)

from app.main import app, db, password_hash
from fastapi import HTTPException
from pydantic import BaseModel, Field
import sqlite3
import uvicorn

class Registration(BaseModel):
    username: str = Field(min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=12, max_length=128)

@app.post("/api/v1/auth/register", status_code=201)
def register(body: Registration):
    salt = secrets.token_hex(16)
    uid = secrets.token_hex(16)
    try:
        with db() as connection:
            connection.execute("INSERT INTO users VALUES(?,?,?,?,?)", (uid, body.username, salt, password_hash(body.password, salt), "user"))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Nama pengguna sudah dipakai.")
    return {"data": {"username": body.username}}

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=int(os.environ.get("AMBATUEAT_CORE_PORT", "8311")), access_log=False)
