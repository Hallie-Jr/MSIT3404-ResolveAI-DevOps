"""Persistent incident API. Existing /api/analyze remains a non-saving API."""
import csv
import io
import json
import socket

import psycopg
from flask import Blueprint, jsonify, request, Response, current_app

import database as db
from ai_engine import analyze_incident, AnalysisRefused


def csv_cell(value):
    """Neutralize common spreadsheet formula prefixes in untrusted text."""
    text = '' if value is None else str(value)
    if text.lstrip().startswith(('=', '+', '-', '@')) or text.startswith(('\t', '\r', '\n')):
        return "'" + text
    return text


def register_incident_routes(app, validate_incident, error_response, categories, severities):
    api = Blueprint('incident_records', __name__, url_prefix='/api')

    def ok(**fields):
        return jsonify(status='success', **fields)

    def failure(error):
        current_app.logger.warning('Database operation failed: %s', type(error).__name__)
        return error_response('Database unavailable. Check PostgreSQL and retry.', 503)

    @api.errorhandler(psycopg.Error)
    def database_error(error):
        return failure(error)

    def filters():
        q = request.args.get('q', '').strip()
        category = request.args.get('category', '')
        severity = request.args.get('severity', '')
        status = request.args.get('status', '')
        if len(q) > 200 or (category and category not in categories) or (severity and severity not in severities) or (status and status not in db.STATUSES):
            return None
        return dict(q=q, category=category, severity=severity, status=status)

    def read_details():
        if not request.is_json:
            return None, error_response('Content-Type must be application/json.', 415)
        incident, error = validate_incident(request.get_json(silent=True))
        if error:
            return None, error_response(error, 400)
        if any('\x00' in value for value in incident.values()):
            return None, error_response('Text must not contain null characters.', 400)
        return incident, None

    def run_analysis(incident):
        try:
            return analyze_incident(incident), None
        except AnalysisRefused:
            return None, error_response('AI could not provide an analysis for this incident.', 422)
        except Exception as error:
            current_app.logger.error('Incident analysis failed: %s', type(error).__name__)
            return None, error_response('An unexpected analysis error occurred.', 500)

    @api.get('/database/health')
    def database_health():
        db.health()
        return jsonify(status='healthy', service='postgresql')

    @api.get('/incidents')
    def list_records():
        options = filters()
        if options is None:
            return error_response('Invalid search or filter.', 400)
        records = db.list_incidents(**options)
        return ok(incidents=records, count=len(records))

    @api.post('/incidents')
    def create_record():
        incident, error = read_details()
        if error is not None:
            return error
        # Avoid a paid model call when the database is already unavailable.
        db.health()
        result, error = run_analysis(incident)
        if error is not None:
            return error
        record = db.create_incident(incident, result, socket.gethostname())
        return ok(incident=record), 201

    @api.get('/incidents/<uuid:incident_id>')
    def read_record(incident_id):
        record = db.get_incident(incident_id)
        return ok(incident=record) if record else error_response('Incident not found.', 404)

    @api.patch('/incidents/<uuid:incident_id>')
    def patch_record(incident_id):
        if not request.is_json:
            return error_response('Content-Type must be application/json.', 415)
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or not data or set(data) - {'status', 'resolutionNotes'}:
            return error_response('Provide status and/or resolutionNotes only.', 400)
        if 'status' in data and data['status'] not in db.STATUSES:
            return error_response('Invalid incident status.', 400)
        if 'resolutionNotes' in data:
            notes = data['resolutionNotes']
            if not isinstance(notes, str) or len(notes) > 3000 or '\x00' in notes:
                return error_response('Resolution notes must be text, at most 3000 characters.', 400)
            data['resolutionNotes'] = notes.strip()
        record = db.update_resolution(incident_id, data)
        return ok(incident=record) if record else error_response('Incident not found.', 404)

    @api.put('/incidents/<uuid:incident_id>')
    def edit_record(incident_id):
        incident, error = read_details()
        if error is not None:
            return error
        if db.get_incident(incident_id) is None:
            return error_response('Incident not found.', 404)
        # A changed description requires new analysis to avoid stale recommendations.
        result, error = run_analysis(incident)
        if error is not None:
            return error
        record = db.replace_details(incident_id, incident, result, socket.gethostname())
        return ok(incident=record) if record else error_response('Incident not found.', 404)

    @api.delete('/incidents/<uuid:incident_id>')
    def remove_record(incident_id):
        if not db.delete_incident(incident_id):
            return error_response('Incident not found.', 404)
        return ok(deleted=True)

    @api.get('/incidents/export.csv')
    def export_records():
        options = filters()
        if options is None:
            return error_response('Invalid search or filter.', 400)
        records = db.list_incidents(**options)
        columns = ['id','title','category','severity','status','whatHappened','reaction','cause',
                   'resolutionNotes','analysisMode','aiModel','createdAt','updatedAt','analysis']
        output = io.StringIO(newline='')
        writer = csv.writer(output)
        writer.writerow(columns)
        for record in records:
            writer.writerow([csv_cell(json.dumps(record[k], ensure_ascii=False) if k == 'analysis' else record[k]) for k in columns])
        return Response(output.getvalue(), mimetype='text/csv', headers={
            'Content-Disposition': 'attachment; filename="resolveai-incidents.csv"',
            'Cache-Control': 'no-store'
        })

    @api.after_request
    def prevent_cache(response):
        response.headers['Cache-Control'] = 'no-store'
        return response

    app.register_blueprint(api)
