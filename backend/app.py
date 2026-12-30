"""Public event and registration API backed by Supabase.

Authentication and authorization are intentionally not implemented. A caller
must provide ``user_id`` when an endpoint needs to know which user is acting.
"""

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
    """Allow browser clients hosted at any origin to call this API."""
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, X-User-Id"
    return response


def error_response(message: str, status_code: int):
    return jsonify({"error": message}), status_code


def valid_uuid(value, field_name: str):
    """Return a normalized UUID string or a 400 response tuple."""
    if not value:
        return None, error_response(f"{field_name} is required", 400)
    try:
        return str(UUID(str(value))), None
    except (ValueError, AttributeError, TypeError):
        return None, error_response(f"{field_name} must be a valid UUID", 400)


def supabase_error(error: APIError):
    return error_response(getattr(error, "message", str(error)), 500)


@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "name": "events-api",
        "status": "ok",
        "endpoints": [
            "GET /api/events",
            "GET /api/events/<id>",
            "POST /api/registrations",
            "GET /api/me/registrations",
            "GET /api/events/<id>/registrations",
        ],
    })


@app.route("/api/events", methods=["GET"])
def list_events():
    """Browse events, optionally filtered by status."""
    try:
        query = supabase.table("events").select("*")
        if request.args.get("status"):
            query = query.eq("status", request.args["status"])
        response = query.execute()
        return jsonify(response.data)
    except APIError as error:
        return supabase_error(error)


@app.route("/api/events/<event_id>", methods=["GET"])
def get_event(event_id):
    event_id, validation_error = valid_uuid(event_id, "event_id")
    if validation_error:
        return validation_error

    try:
        response = (
            supabase.table("events")
            .select("*")
            .eq("id", event_id)
            .limit(1)
            .execute()
        )
        if not response.data:
            return error_response("Event not found", 404)
        return jsonify(response.data[0])
    except APIError as error:
        return supabase_error(error)


@app.route("/api/registrations", methods=["POST"])
def create_registration():
    """Register a user for an event, returning 201 or 409 when unavailable."""
    payload = request.get_json(silent=True) or {}
    user_id, validation_error = valid_uuid(payload.get("user_id"), "user_id")
    if validation_error:
        return validation_error
    event_id, validation_error = valid_uuid(payload.get("event_id"), "event_id")
    if validation_error:
        return validation_error

    try:
        event_response = (
            supabase.table("events")
            .select("*")
            .eq("id", event_id)
            .limit(1)
            .execute()
        )
        if not event_response.data:
            return error_response("Event not found", 404)

        existing_response = (
            supabase.table("registrations")
            .select("id")
            .eq("user_id", user_id)
            .eq("event_id", event_id)
            .limit(1)
            .execute()
        )
        if existing_response.data:
            return error_response("User is already registered for this event", 409)

        capacity = event_response.data[0].get("capacity")
        if capacity is not None:
            registration_count = (
                supabase.table("registrations")
                .select("id")
                .eq("event_id", event_id)
                .execute()
            )
            if len(registration_count.data) >= int(capacity):
                return error_response("Event capacity has been reached", 409)

        response = (
            supabase.table("registrations")
            .insert({"user_id": user_id, "event_id": event_id})
            .execute()
        )
        return jsonify(response.data[0]), 201
    except APIError as error:
        message = getattr(error, "message", str(error))
        if "duplicate" in message.lower() or "unique" in message.lower():
            return error_response("User is already registered for this event", 409)
        return supabase_error(error)


def requested_user_id():
    payload = request.get_json(silent=True) or {}
    return (
        request.args.get("user_id")
        or payload.get("user_id")
        or request.headers.get("X-User-Id")
    )


@app.route("/api/me/registrations", methods=["GET"])
def current_user_registrations():
    """List registrations for the caller-supplied user UUID."""
    user_id, validation_error = valid_uuid(requested_user_id(), "user_id")
    if validation_error:
        return validation_error

    try:
        response = (
            supabase.table("registrations")
            .select("*")
            .eq("user_id", user_id)
            .execute()
        )
        return jsonify(response.data)
    except APIError as error:
        return supabase_error(error)


@app.route("/api/events/<event_id>/registrations", methods=["GET"])
def event_registrations(event_id):
    """List all registrations for an event; this route has no auth gate."""
    event_id, validation_error = valid_uuid(event_id, "event_id")
    if validation_error:
        return validation_error

    try:
        event_response = (
            supabase.table("events")
            .select("id")
            .eq("id", event_id)
            .limit(1)
            .execute()
        )
        if not event_response.data:
            return error_response("Event not found", 404)

        response = (
            supabase.table("registrations")
            .select("*")
            .eq("event_id", event_id)
            .execute()
        )
        return jsonify(response.data)
    except APIError as error:
        return supabase_error(error)


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG", "false").lower() == "true",
    )
