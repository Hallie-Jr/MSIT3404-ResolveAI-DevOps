"""Integration tests: opt-in, real PostgreSQL test database, no paid AI calls."""
import os
import csv
import io
import unittest
from uuid import uuid4
from unittest.mock import patch

import psycopg
from app import app
import database as db
from incident_routes import csv_cell
from ai_engine import AnalysisRefused


class IncidentUnitTests(unittest.TestCase):
    def test_invalid_payload(self):
        response = app.test_client().post('/api/incidents', json={})
        self.assertEqual(response.status_code, 400)

    def test_invalid_filter(self):
        response = app.test_client().get('/api/incidents?status=Wrong')
        self.assertEqual(response.status_code, 400)

    def test_database_unavailable(self):
        with patch('database.health', side_effect=psycopg.OperationalError('test')):
            response = app.test_client().get('/api/database/health')
        self.assertEqual(response.status_code, 503)

    def test_no_ai_call_when_database_down(self):
        data = {'title':'Test','category':'Technical','severity':'High',
                'whatHappened':'Server failed.','reaction':'Checked logs.','cause':'Unknown.'}
        with patch('database.health', side_effect=psycopg.OperationalError('test')), patch('incident_routes.analyze_incident') as ai:
            response = app.test_client().post('/api/incidents', json=data)
            self.assertEqual(response.status_code, 503)
            ai.assert_not_called()

    def test_refusal_does_not_save(self):
        data = {'title':'Test','category':'Technical','severity':'High',
                'whatHappened':'Server failed.','reaction':'Checked logs.','cause':'Unknown.'}
        with patch('database.health'), patch('incident_routes.analyze_incident', side_effect=AnalysisRefused()), patch('database.create_incident') as save:
            response = app.test_client().post('/api/incidents', json=data)
            self.assertEqual(response.status_code, 422)
            save.assert_not_called()

    def test_csv_formula_protection(self):
        self.assertEqual(csv_cell('=1+1'), "'=1+1")
        self.assertEqual(csv_cell(' ordinary text'), ' ordinary text')


@unittest.skipUnless(os.getenv('RESOLVEAI_TEST_DB_NAME') == 'resolveai_test',
                     'Set RESOLVEAI_TEST_DB_NAME=resolveai_test to run PostgreSQL integration tests.')
class IncidentDatabaseTests(unittest.TestCase):
    def setUp(self):
        p = patch.dict(os.environ, {'DB_NAME':'resolveai_test','RESOLVEAI_AI_ENABLED':'false'})
        p.start()
        self.addCleanup(p.stop)
        db.initialize()
        self.client = app.test_client()
        self.marker = str(uuid4())
        self.payload = {'title':'Test '+self.marker, 'category':'Technical', 'severity':'High',
                        'whatHappened':'A fictional server failed.', 'reaction':'Checked logs.', 'cause':'Possible config error.'}
        self.ids = []
        self.addCleanup(self.clean_records)

    def clean_records(self):
        for incident_id in self.ids:
            db.delete_incident(incident_id)

    def create(self):
        response = self.client.post('/api/incidents', json=self.payload)
        self.assertEqual(response.status_code, 201, response.get_data(as_text=True))
        record = response.get_json()['incident']
        self.ids.append(record['id'])
        return record

    def test_health(self):
        self.assertEqual(self.client.get('/api/database/health').status_code, 200)

    def test_create_read_and_unique_id(self):
        a, b = self.create(), self.create()
        self.assertNotEqual(a['id'], b['id'])
        self.assertEqual(a['status'], 'Open')
        self.assertEqual(a['analysisMode'], 'backend-rules')
        # A new HTTP client and connection can retrieve the record.
        r = app.test_client().get('/api/incidents/'+a['id'])
        self.assertEqual(r.get_json()['incident']['id'], a['id'])

    def test_search_and_filter(self):
        a = self.create()
        r = self.client.get('/api/incidents', query_string={'q':self.marker,'category':'Technical','severity':'High','status':'Open'})
        self.assertEqual([x['id'] for x in r.get_json()['incidents']], [a['id']])
        r = self.client.get('/api/incidents', query_string={'q':self.marker,'status':'Resolved'})
        self.assertEqual(r.get_json()['count'], 0)

    def test_update_and_reanalyze(self):
        a = self.create(); path = '/api/incidents/'+a['id']
        r = self.client.patch(path, json={'status':'Resolved','resolutionNotes':'Configuration corrected.'})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()['incident']['status'], 'Resolved')
        changed = dict(self.payload, title='Updated '+self.marker)
        r = self.client.put(path, json=changed)
        self.assertEqual(r.status_code, 200)
        record = r.get_json()['incident']
        self.assertEqual(record['title'], changed['title'])
        self.assertEqual(record['resolutionNotes'], 'Configuration corrected.')
        self.assertEqual(record['status'], 'Resolved')
        self.assertIn(changed['title'], record['analysis']['summary'])

    def test_invalid_update(self):
        a = self.create()
        r = self.client.patch('/api/incidents/'+a['id'], json={'status':'Wrong'})
        self.assertEqual(r.status_code, 400)

    def test_export(self):
        a = self.create()
        r = self.client.get('/api/incidents/export.csv', query_string={'q':self.marker})
        self.assertEqual(r.status_code, 200)
        rows = list(csv.DictReader(io.StringIO(r.get_data(as_text=True))))
        self.assertEqual([x['id'] for x in rows], [a['id']])

    def test_delete(self):
        a = self.create(); path = '/api/incidents/'+a['id']
        self.assertEqual(self.client.delete(path).status_code, 200)
        self.assertEqual(self.client.get(path).status_code, 404)


if __name__ == '__main__':
    unittest.main()
