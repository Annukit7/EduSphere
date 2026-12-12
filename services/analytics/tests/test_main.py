from fastapi.testclient import TestClient
from app.main import app
client = TestClient(app)

def test_health():
    assert client.get('/health').json()['status'] == 'ok'

def test_grading():
    r = client.post('/grading/mcq', json={'answers': {'q1': 1}, 'answer_key': {'q1': 1, 'q2': 0}})
    assert r.status_code == 200
    assert r.json()['percentage'] == 50

def test_cohort_at_risk():
    r = client.post('/analytics/cohort', json={'learners': [{'learner_id': 2, 'lessons_total': 4, 'lessons_completed': 2, 'assessment_average': 80, 'days_since_active': 9}]})
    assert r.json()['at_risk_learner_ids'] == [2]
