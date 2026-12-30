"""CampusConnect event and registration API backed by Supabase."""

import os
from uuid import UUID

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from postgrest import APIError
from supabase import Client, create_client

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))
app = Flask(__name__)
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_PUBLISHABLE_KEY")
if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-User-Id"
    return response


@app.route("/<path:path>", methods=["OPTIONS"])
@app.route("/", methods=["OPTIONS"])
def options(path=""):
    return "", 204


def error(message, status=400):
    return jsonify({"error": message}), status


def valid_uuid(value, field):
    try:
        if not value:
            raise ValueError()
        return str(UUID(str(value))), None
    except (ValueError, TypeError, AttributeError):
        return None, error(f"{field} must be a valid UUID")


def db_error(exc):
    message = getattr(exc, "message", str(exc))
    lowered = message.lower()
    if "duplicate" in lowered or "unique" in lowered:
        return error("User is already registered for this event", 409)
    if getattr(exc, "code", "") == "42501":
        return error(
            "Supabase denied this write. Run backend/supabase_atomic_registrations.sql "
            "to install the event and registration permissions required by this no-auth app.",
            503,
        )
    return error(message, 500)


def rpc_error(exc):
    message = getattr(exc, "message", str(exc))
    if "schema cache" in message.lower() and "function" in message.lower():
        return error(
            "Supabase cannot see the registration functions yet. Run "
            "backend/supabase_atomic_registrations.sql in Supabase SQL Editor, "
            "then retry after the schema reload.",
            503,
        )
    return message


def acting_user():
    body = request.get_json(silent=True) or {}
    return request.args.get("user_id") or body.get("user_id") or request.headers.get("X-User-Id")


@app.get("/")
def index():
    return jsonify({"name": "events-api", "status": "ok", "endpoints": [
        "GET/POST /api/events", "GET/PATCH/DELETE /api/events/<id>",
        "POST/DELETE /api/registrations", "GET /api/me/registrations",
        "GET /api/events/<id>/registrations",
    ]})


@app.get("/api/events")
def list_events():
    try:
        query = supabase.table("events").select("*")
        status = request.args.get("status")
        if status:
            query = query.eq("status", status)
        return jsonify(query.execute().data)
    except APIError as exc:
        return db_error(exc)


@app.post("/api/events")
def create_event():
    payload = request.get_json(silent=True) or {}
    # Accept event fields as supplied by the database schema; never allow callers
    # to set the database-generated identifier.
    payload.pop("id", None)
    if not payload:
        return error("Event fields are required")
    try:
        result = supabase.table("events").insert(payload).execute()
        return jsonify(result.data[0]), 201
    except APIError as exc:
        return db_error(exc)


@app.get("/api/events/registration-counts")
def registration_counts():
    """Return current registration totals for every event in one request."""
    try:
        counts = {}
        event_rows = supabase.table("events").select("id").execute().data
        for event in event_rows:
            result = (supabase.table("registrations").select("id", count="exact", head=True)
                      .eq("event_id", event["id"]).execute())
            counts[event["id"]] = result.count or 0
        return jsonify(counts)
    except APIError as exc:
        return db_error(exc)


@app.route("/api/events/<event_id>", methods=["GET", "PATCH", "DELETE"])
def event_detail(event_id):
    event_id, invalid = valid_uuid(event_id, "event_id")
    if invalid:
        return invalid
    try:
        table = supabase.table("events")
        if request.method == "GET":
            result = table.select("*").eq("id", event_id).limit(1).execute()
        elif request.method == "PATCH":
            payload = request.get_json(silent=True) or {}
            payload.pop("id", None)
            if not payload:
                return error("At least one event field is required")
            result = table.update(payload).eq("id", event_id).execute()
        else:
            # Keep deletion behavior consistent even when the existing schema
            # does not define ON DELETE CASCADE on registrations.event_id.
            supabase.table("registrations").delete().eq("event_id", event_id).execute()
            result = table.delete().eq("id", event_id).execute()
            return (jsonify({"deleted": True}), 200) if result.data else error("Event not found", 404)
        if not result.data:
            return error("Event not found", 404)
        return jsonify(result.data[0])
    except APIError as exc:
        return db_error(exc)


@app.post("/api/registrations")
def create_registration():
    payload = request.get_json(silent=True) or {}
    user_id, invalid = valid_uuid(payload.get("user_id"), "user_id")
    if invalid:
        return invalid
    event_id, invalid = valid_uuid(payload.get("event_id"), "event_id")
    if invalid:
        return invalid
    try:
        result = supabase.rpc("register_for_event", {"p_event_id": event_id, "p_user_id": user_id}).execute()
        row = result.data
        return jsonify(row[0] if isinstance(row, list) and row else row), 201
    except APIError as exc:
        message = rpc_error(exc)
        if isinstance(message, tuple):
            return message
        code = getattr(exc, "code", "")
        status = 404 if code == "P0002" else 409 if code in ("P0001", "23505") else 500
        if "not found" in message.lower():
            status = 404
        return error(message, status)


@app.delete("/api/registrations")
def delete_registration():
    payload = request.get_json(silent=True) or {}
    user_id, invalid = valid_uuid(payload.get("user_id") or request.args.get("user_id"), "user_id")
    if invalid:
        return invalid
    event_id, invalid = valid_uuid(payload.get("event_id") or request.args.get("event_id"), "event_id")
    if invalid:
        return invalid
    try:
        result = supabase.rpc("deregister_from_event", {"p_event_id": event_id, "p_user_id": user_id}).execute()
        return jsonify({"deleted": True, "registration": result.data})
    except APIError as exc:
        message = rpc_error(exc)
        if isinstance(message, tuple):
            return message
        status = 404 if "not found" in message.lower() else 500
        return error(message, status)


@app.get("/api/me/registrations")
def current_user_registrations():
    user_id, invalid = valid_uuid(acting_user(), "user_id")
    if invalid:
        return invalid
    try:
        return jsonify(supabase.table("registrations").select("*").eq("user_id", user_id).execute().data)
    except APIError as exc:
        return db_error(exc)


@app.get("/api/events/<event_id>/registrations")
def event_registrations(event_id):
    event_id, invalid = valid_uuid(event_id, "event_id")
    if invalid:
        return invalid
    try:
        exists = supabase.table("events").select("id").eq("id", event_id).limit(1).execute()
        if not exists.data:
            return error("Event not found", 404)
        return jsonify(supabase.table("registrations").select("*").eq("event_id", event_id).execute().data)
    except APIError as exc:
        return db_error(exc)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")), debug=os.environ.get("FLASK_DEBUG", "false").lower() == "true")
