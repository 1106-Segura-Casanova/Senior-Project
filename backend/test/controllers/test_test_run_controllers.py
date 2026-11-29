# Purpose: unit tests for the test run controllers.

from app.models.test_run import TestRun

def test_get_runs_for_test(client, seeded):
    response = client.get("/api/assessments/warehouse-supervisor/runs")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    run = body[0]
    assert run["runId"] == seeded["run"].run_id
    assert run["testId"] == "warehouse-supervisor"
    assert run["candidateName"] == "Maya Thompson"
    assert run["score"] == 22
    assert run["maxScore"] == 30
    assert run["status"] == "completed"
    assert run["endTime"]
    assert run["durationSeconds"] is None  # no start time recorded

def test_get_runs_hidden_for_another_users_test(client, seeded):
    assert client.get("/api/assessments/their-picks/runs").status_code == 404

def test_create_run_grades_choices(client, db_session, seeded, users):
    response = client.post(
        "/api/assessments/warehouse-supervisor/runs",
        json={
            "candidateName": "Jordan Lee",
            "candidateEmail": "jordan@example.com",
            "candidatePhone": "(555) 123-4567",
            "startTime": "2026-11-20T10:00:00Z",
            "choices": [
                {
                    "questionId": 10,
                    "selectedOption": "C",
                    "decisions": ["24 pallets (1 truck)", "Next scheduled run", "Escalate to planning"],
                    "observationsText": "a",
                    "justificationText": "b",
                    "answerText": "c",
                },
                {
                    "questionId": 11,
                    "selectedOption": "a",
                    "decisions": ["24 pallets (1 truck)", "", ""],
                    "justificationText": "why",
                },
                {"questionId": 999, "selectedOption": "C"},
            ],
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["testId"] == "warehouse-supervisor"
    assert body["testTitle"] == "Warehouse Supervisor"
    assert body["status"] == "completed"
    assert body["candidate"] == {"name": "Jordan Lee", "email": "jordan@example.com", "phone": "(555) 123-4567"}
    assert body["score"] == 14
    assert body["maxScore"] == 30
    assert body["pct"] == 47
    assert body["level"] == "Beginning"
    assert body["grader"] == "davedirect3"
    assert body["durationSeconds"] >= 0
    assert [q["score"] for q in body["questionScores"]] == [10, 4, 0]
    assert body["questionScores"][0]["question"]["prompt"] == "Cross-Docking Basics"
    assert body["categories"] == [
        {"name": "Warehousing", "score": 14, "max": 20, "questions": 2, "pct": 70},
        {"name": "Transportation", "score": 0, "max": 10, "questions": 1, "pct": 0},
    ]
    assert [c["questionId"] for c in body["choices"]] == [10, 11]
    assert body["choices"][1]["selectedOption"] == "A"
    assert body["choices"][1]["strategyId"] is not None
    stored = db_session.get(TestRun, body["runId"])
    assert stored.submitted_by == users["me"].id
    assert stored.score == 14
    assert stored.calculate_score() == 14
    assert len(stored.choices) == 2


def test_create_run_without_details_or_choices(client, seeded):
    response = client.post("/api/assessments/warehouse-supervisor/runs", json={})
    assert response.status_code == 201
    body = response.json()
    assert body["candidate"] == {"name": None, "email": None, "phone": None}
    assert body["score"] == 0
    assert body["maxScore"] == 30
    assert body["durationSeconds"] is None
    assert body["choices"] == []

def test_create_run_on_hidden_test(client, seeded):
    assert client.post("/api/assessments/their-picks/runs", json={}).status_code == 404

def test_get_run_report(client, seeded):
    response = client.get(f"/api/runs/{seeded['run'].run_id}")
    assert response.status_code == 200
    body = response.json()
    assert body["score"] == 22
    assert body["maxScore"] == 30
    assert body["pct"] == 73
    assert body["level"] == "Proficient"
    assert body["grader"] == "davedirect3"
    assert body["categories"] == [
        {"name": "Warehousing", "score": 13, "max": 20, "questions": 2, "pct": 65},
        {"name": "Transportation", "score": 9, "max": 10, "questions": 1, "pct": 90},
    ]
    assert [(q["question"]["questionId"], q["score"], q["max"]) for q in body["questionScores"]] == [
        (10, 6, 10),
        (11, 7, 10),
        (15, 9, 10),
    ]
    first = body["choices"][0]
    assert first["questionId"] == 10
    assert first["selectedOption"] == "A"
    assert first["observationsText"] == "Reno is short."

def test_get_run_not_found(client, seeded):
    response = client.get("/api/runs/9999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Run not found"}

def test_user_cannot_read_run_of_another_users_test(client, seeded):
    assert client.get(f"/api/runs/{seeded['their_run'].run_id}").status_code == 404
