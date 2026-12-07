"""
ResolveAI Backend API
MSIT 3404 - DevOps Project
"""

import os
import socket

from datetime import datetime, timezone

from flask import (
    Flask,
    jsonify,
    render_template,
    request
)

from flask_cors import CORS

from ai_engine import (
    analyze_incident,
    ai_configured,
    get_model,
    AnalysisRefused
)

from incident_routes import register_incident_routes


# Create the Flask application

app = Flask(__name__)


# Application configuration

APP_VERSION = "3.0.0"

INSTANCE_NAME = socket.gethostname()

app.config["MAX_CONTENT_LENGTH"] = 256 * 1024


# Allow local frontend development requests

CORS(
    app,
    resources={
        r"/api/*": {
            "origins": [
                "http://127.0.0.1:5500",
                "http://localhost:5500"
            ]
        }
    }
)


# Allowed incident categories

ALLOWED_CATEGORIES = {
    "Workplace",
    "Academic",
    "Communication",
    "Relationship",
    "Personal",
    "Technical",
    "Other"
}


# Allowed severity levels

ALLOWED_SEVERITIES = {
    "Low",
    "Medium",
    "High"
}


# Required input fields and character limits

FIELD_LIMITS = {
    "title": 100,
    "category": 50,
    "severity": 20,
    "whatHappened": 3000,
    "reaction": 3000,
    "cause": 3000
}


# Generate a consistent API error response

def error_response(message, status_code):

    return jsonify({
        "status": "error",
        "message": message
    }), status_code


# Validate incident data

def validate_incident(data):

    if not isinstance(data, dict):
        return None, "A JSON object is required."

    cleaned_data = {}

    for field, limit in FIELD_LIMITS.items():

        value = data.get(field)

        if not isinstance(value, str):
            return None, f"{field} must be text."

        value = value.strip()

        if not value:
            return None, f"{field} is required."

        if len(value) > limit:
            return None, (
                f"{field} must not exceed "
                f"{limit} characters."
            )

        cleaned_data[field] = value

    if cleaned_data["category"] not in ALLOWED_CATEGORIES:
        return None, "Invalid incident category."

    if cleaned_data["severity"] not in ALLOWED_SEVERITIES:
        return None, "Invalid severity level."

    return cleaned_data, None


# ==========================================
# BACKEND HOMEPAGE AND JPG IMAGE
# ==========================================

@app.get("/")
@app.get("/image")
def home():

    return render_template(
        "backend.html",
        instance=INSTANCE_NAME
    )


# ==========================================
# HEALTH CHECK ENDPOINT
# ==========================================

@app.get("/api/health")
def health():

    return jsonify({
        "status": "healthy",
        "service": "resolveai-backend",
        "version": APP_VERSION,
        "instance": INSTANCE_NAME,
        "timestamp": datetime.now(
            timezone.utc
        ).isoformat()
    })


# ==========================================
# APPLICATION INFORMATION ENDPOINT
# ==========================================

@app.get("/api/info")
def info():

    configured = ai_configured()

    return jsonify({
        "application": "ResolveAI",
        "service": "backend",
        "framework": "Flask",
        "version": APP_VERSION,

        "analysis_mode": (
            "openai" if configured
            else "backend-rules"
        ),

        "ai_enabled": configured,

        "ai_model": (
            get_model() if configured
            else None
        ),

        "database_enabled": True,
        "database_engine": "PostgreSQL",

        "instance": INSTANCE_NAME,

        "endpoints": [
            "GET /",
            "GET /image",
            "GET /api/health",
            "GET /api/info",
            "POST /api/analyze",
            "GET /api/database/health",
            "GET /api/incidents",
            "POST /api/incidents",
            "GET /api/incidents/{id}",
            "PUT /api/incidents/{id}",
            "PATCH /api/incidents/{id}",
            "DELETE /api/incidents/{id}",
            "GET /api/incidents/export.csv"
        ]
    })


# ==========================================
# INCIDENT ANALYSIS ENDPOINT
# ==========================================

@app.post("/api/analyze")
def analyze():

    if not request.is_json:

        return error_response(
            "Content-Type must be application/json.",
            415
        )

    data = request.get_json(silent=True)

    incident, error = validate_incident(data)

    if error:

        return error_response(
            error,
            400
        )

    try:

        result = analyze_incident(incident)

    except AnalysisRefused:

        return error_response(
            "AI could not provide an analysis for "
            "this incident. Consider appropriate "
            "human or professional assistance.",
            422
        )

    except Exception as error:

        app.logger.error(
            "Incident analysis failed: %s",
            type(error).__name__
        )

        return error_response(
            "An unexpected analysis error occurred.",
            500
        )

    return jsonify({

        "status": "success",

        "mode": result["mode"],

        "model": result["model"],

        "warning": result["warning"],

        "processing_ms": result["processing_ms"],

        "instance": INSTANCE_NAME,

        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),

        "analysis": result["analysis"]
    })



# ==========================================
# ERROR HANDLING
# ==========================================

@app.errorhandler(413)
def request_too_large(error):

    return error_response(
        "The submitted request is too large.",
        413
    )


@app.errorhandler(404)
def not_found(error):

    return error_response(
        "The requested endpoint was not found.",
        404
    )


@app.errorhandler(405)
def method_not_allowed(error):

    return error_response(
        "This HTTP method is not allowed.",
        405
    )


register_incident_routes(
    app,
    validate_incident,
    error_response,
    ALLOWED_CATEGORIES,
    ALLOWED_SEVERITIES
)


# ==========================================
# START APPLICATION
# ==========================================

if __name__ == "__main__":

    app.run(
        host=os.getenv("HOST", "127.0.0.1"),
        port=5000,
        debug=False
    )
