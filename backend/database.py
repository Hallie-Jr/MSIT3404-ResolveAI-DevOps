"""PostgreSQL persistence for ResolveAI. Run this file once to initialize a DB."""
import os
from pathlib import Path
from uuid import uuid4

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / '.env', override=False)

STATUSES = ('Open', 'In Review', 'Resolved')

SCHEMA = """
CREATE TABLE IF NOT EXISTS incidents (
    id UUID PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN
        ('Workplace','Academic','Communication','Relationship','Personal','Technical','Other')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('Low','Medium','High')),
    what_happened TEXT NOT NULL,
    reaction TEXT NOT NULL,
    cause TEXT NOT NULL,
    analysis JSONB NOT NULL,
    analysis_mode TEXT NOT NULL CHECK (analysis_mode IN ('openai','backend-rules')),
    ai_model TEXT,
    processing_ms INTEGER,
    backend_instance TEXT,
    analysis_warning TEXT,
    status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','In Review','Resolved')),
    resolution_notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
)
"""

# Convert database column names to the existing frontend's JSON format.
FIELDS = {
    'what_happened': 'whatHappened', 'analysis_mode': 'analysisMode',
    'ai_model': 'aiModel', 'processing_ms': 'processingMs',
    'backend_instance': 'backendInstance', 'analysis_warning': 'analysisWarning',
    'resolution_notes': 'resolutionNotes', 'created_at': 'createdAt',
    'updated_at': 'updatedAt'
}


def connect():
    return psycopg.connect(
        host=os.getenv('DB_HOST', '127.0.0.1'),
        port=os.getenv('DB_PORT', '5433'),
        dbname=os.getenv('DB_NAME', 'resolveai'),
        user=os.getenv('DB_USER', 'resolveai'),
        password=os.getenv('DB_PASSWORD', ''),
        connect_timeout=5,
        options='-c statement_timeout=5000',
        row_factory=dict_row,
    )


def initialize():
    # Run explicitly before serving traffic; don't race schema creation in replicas.
    with connect() as conn:
        conn.execute(SCHEMA)
        conn.execute('CREATE INDEX IF NOT EXISTS incidents_status_idx ON incidents(status)')
        conn.execute('CREATE INDEX IF NOT EXISTS incidents_category_idx ON incidents(category)')
        conn.execute('CREATE INDEX IF NOT EXISTS incidents_severity_idx ON incidents(severity)')
        conn.execute('CREATE INDEX IF NOT EXISTS incidents_created_idx ON incidents(created_at DESC)')


def health():
    with connect() as conn:
        # Check both connectivity and the presence of the required table.
        conn.execute('SELECT id FROM incidents LIMIT 1').fetchone()


def serialize(row):
    if row is None:
        return None
    result = {FIELDS.get(k, k): v for k, v in row.items()}
    result['id'] = str(result['id'])
    for key in ('createdAt', 'updatedAt'):
        result[key] = result[key].isoformat()
    return result


def analysis_values(incident, result, instance):
    return (
        incident['title'], incident['category'], incident['severity'],
        incident['whatHappened'], incident['reaction'], incident['cause'],
        Jsonb(result['analysis']), result['mode'], result['model'],
        result['processing_ms'], instance, result['warning'],
    )


def create_incident(incident, result, instance):
    sql = """INSERT INTO incidents
        (id,title,category,severity,what_happened,reaction,cause,analysis,
         analysis_mode,ai_model,processing_ms,backend_instance,analysis_warning)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *"""
    with connect() as conn:
        row = conn.execute(sql, (uuid4(), *analysis_values(incident, result, instance))).fetchone()
    return serialize(row)


def list_incidents(q='', category='', severity='', status=''):
    conditions, params = [], []
    if q:
        conditions.append("strpos(lower(concat_ws(' ', id::text, title, what_happened, reaction, cause, resolution_notes)), lower(%s)) > 0")
        params.append(q)
    # Column names are fixed by the program, never supplied directly by the user.
    for column, value in (('category', category), ('severity', severity), ('status', status)):
        if value:
            conditions.append(column + ' = %s')
            params.append(value)
    sql = 'SELECT * FROM incidents'
    if conditions:
        sql += ' WHERE ' + ' AND '.join(conditions)
    sql += ' ORDER BY created_at DESC, id DESC'
    with connect() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [serialize(row) for row in rows]


def get_incident(incident_id):
    with connect() as conn:
        row = conn.execute('SELECT * FROM incidents WHERE id = %s', (incident_id,)).fetchone()
    return serialize(row)


def update_resolution(incident_id, changes):
    assignments, params = [], []
    for key, column in (('status', 'status'), ('resolutionNotes', 'resolution_notes')):
        if key in changes:
            assignments.append(column + ' = %s')
            params.append(changes[key])
    assignments.append('updated_at = CURRENT_TIMESTAMP')
    sql = 'UPDATE incidents SET ' + ', '.join(assignments) + ' WHERE id = %s RETURNING *'
    with connect() as conn:
        row = conn.execute(sql, (*params, incident_id)).fetchone()
    return serialize(row)


def replace_details(incident_id, incident, result, instance):
    # Only update description and analysis; existing resolution information remains.
    sql = """UPDATE incidents SET title=%s,category=%s,severity=%s,
        what_happened=%s,reaction=%s,cause=%s,analysis=%s,analysis_mode=%s,
        ai_model=%s,processing_ms=%s,backend_instance=%s,analysis_warning=%s,
        updated_at=CURRENT_TIMESTAMP WHERE id=%s RETURNING *"""
    with connect() as conn:
        row = conn.execute(sql, (*analysis_values(incident, result, instance), incident_id)).fetchone()
    return serialize(row)


def delete_incident(incident_id):
    with connect() as conn:
        row = conn.execute('DELETE FROM incidents WHERE id = %s RETURNING id', (incident_id,)).fetchone()
    return row is not None


if __name__ == '__main__':
    try:
        initialize()
        health()
        print('ResolveAI database initialized successfully.')
    except psycopg.Error as error:
        print('Database initialization failed:', type(error).__name__)
        raise SystemExit(1)
