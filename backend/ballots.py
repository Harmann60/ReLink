"""Short-lived, anonymous classroom polls. A single room is one atomic record."""
import json
import os
import secrets
import sqlite3
import time
from collections import Counter
from contextlib import closing
from pathlib import Path
from typing import Annotated, Literal
from urllib.error import URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, ConfigDict, Field

router = APIRouter(prefix="/api/polls")
TTL = 1800
CAPACITY = 500
Room = Annotated[str, Field(pattern=r"^[a-f0-9]{24}$")]
Token = Annotated[str, Field(pattern=r"^[a-f0-9]{32}$")]


class Ballot(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    voter: Token
    pick: Literal["chungling", "peo"]


class Close(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    host: Token


def change(record, op, data):
    """Apply the same rules regardless of storage. Return the public view only."""
    if not record or record["expires"] <= time.time():
        raise HTTPException(404, "Poll expired or not found")
    votes = record["votes"]
    if op == "close":
        if not secrets.compare_digest(record["host"], data.host):
            raise HTTPException(403, "Presenter required")
        record["closed"] = True
    if op == "vote":
        if record["closed"]:
            raise HTTPException(409, "Poll closed")
        if len(votes) >= CAPACITY and data.voter not in votes:
            raise HTTPException(429, "Poll full")
        votes[data.voter] = data.pick
    result = dict(closed=record["closed"], total=len(votes))
    if record["closed"]:
        counts = Counter(votes.values())
        result.update(chungling=counts["chungling"], peo=counts["peo"])
    return result


def local(room, op, data):
    path = Path(os.getenv("RELINK_POLLS_DB", Path.home() / ".relink" / "polls.sqlite3"))
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(path, timeout=3)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS polls(id TEXT PRIMARY KEY, expires INT, body TEXT)")
        if op != "read":
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM polls WHERE expires<=?", (time.time(),))
        if op == "new":
            if db.execute("SELECT count(*) FROM polls").fetchone()[0] >= 100:
                raise HTTPException(429, "Too many active rooms")
            record = data
        else:
            row = db.execute("SELECT body FROM polls WHERE id=?", (room,)).fetchone()
            record = json.loads(row[0]) if row else None
        result = change(record, op, data)
        if op != "read":
            db.execute("INSERT OR REPLACE INTO polls VALUES(?,?,?)",
                       (room, record["expires"], json.dumps(record)))
        return result


# Serverless instances cannot share SQLite. Commit only if the previous snapshot
# is still current. KEEPTTL ensures repeated updates cannot extend a poll.
CAS = """if redis.call('GET', KEYS[1]) == ARGV[1] then
  redis.call('SET', KEYS[1], ARGV[2], 'KEEPTTL')
  return 1
end
return 0"""


def shared(room, op, data, endpoint, token):
    def command(*args):
        req = Request(endpoint, data=json.dumps(args).encode(), headers={
            "Authorization": "Bearer " + token, "Content-Type": "application/json"})
        with urlopen(req, timeout=3) as r:
            return json.load(r)["result"]

    key = "relink:poll:" + room
    if op == "new":
        if command("SET", key, json.dumps(data), "EX", TTL, "NX") != "OK":
            raise HTTPException(503, "Try another room")
        return change(data, op, data)
    for _ in range(8):
        raw = command("GET", key)
        record = json.loads(raw) if raw else None
        result = change(record, op, data)
        if op == "read" or command("EVAL", CAS, 1, key, raw, json.dumps(record)) == 1:
            return result
    raise HTTPException(503, "Poll busy, retry")


def run(response, room, op, data=None):
    response.headers["Cache-Control"] = "no-store"
    endpoint = os.getenv("UPSTASH_REDIS_REST_URL", "")
    token = os.getenv("UPSTASH_REDIS_REST_TOKEN")
    try:
        if endpoint.startswith("https://") and token:
            return shared(room, op, data, endpoint, token)
        if not (os.getenv("VERCEL") or endpoint or token):
            return local(room, op, data)
    except (OSError, URLError, ValueError, KeyError, sqlite3.Error):
        pass
    raise HTTPException(503, "Shared voting unavailable. Use a show of hands.")


@router.post("", status_code=201)
def start(response: Response):
    room, host = secrets.token_hex(12), secrets.token_hex(16)
    record = dict(host=host, expires=time.time() + TTL, closed=False, votes={})
    return dict(room=room, host=host, **run(response, room, "new", record))


@router.get("/{room}")
def read(room: Room, response: Response):
    return run(response, room, "read")


@router.put("/{room}")
def vote(room: Room, ballot: Ballot, response: Response):
    return run(response, room, "vote", ballot)


@router.post("/{room}/close")
def close(room: Room, body: Close, response: Response):
    return run(response, room, "close", body)
