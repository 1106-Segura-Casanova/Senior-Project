# Purpose: unit tests for the test run controllers.

from app.models.test_run import TestRun

def picks(question, key, labels, path=()):
    steps = question.decision_owner(key, list(path)).get_steps()
    return [
        {"stepId": step.step_id, "optionId": next(o.option_id for o in step.options if o.label == label)}
        for step, label in zip(steps, labels)
    ]

def test_get_runs_for_test(client, seeded):
    response = client.get("/api/assessments/warehouse-supervisor/runs")
    assert response.status_code == 200
    body = response.json()
    assert len(body) == 1
    run = body[0]
    assert run["runId"] == seeded["run"].run_id
    assert run["testId"] == "warehouse-supervisor"
    assert run["candidateName"] == "Antoine-Henri Jomini"
    assert run["score"] == 37
    assert run["maxScore"] == 45
    assert run["status"] == "completed"
    assert run["endTime"]
    assert run["durationSeconds"] is None  # no start time recorded

def test_get_runs_hidden_for_another_users_test(client, seeded):
    assert client.get("/api/assessments/their-picks/runs").status_code == 404

def test_create_run_grades_choices(client, db_session, seeded, users, questions):
    response = client.post(
        "/api/assessments/warehouse-supervisor/runs",
        json={
            "candidateName": "Antonine-Henri Jomini",
            "candidateEmail": "name@example.com",
            "candidatePhone": "(123) 123-4567",
            "startTime": "2026-11-20T10:00:00Z",
            "choices": [
                {
                    "questionId": 10,
                    "selectedOption": "C",
                    "path": ["C1"],
                    "decisions": picks(questions[10], "C", ["Act", "Act", "Act"], ["C1"]),
                    "observationsText": "a",
                    "justificationText": "b",
                    "implementationText": "path notes",
                    "answerText": "c",
                },
                {
                    "questionId": 11,
                    "selectedOption": "a",
                    "path": ["a2", "A2.1"],
                    "decisions": picks(questions[11], "A", ["Act"], ["A2", "A2.1"]),
                    "justificationText": "why",
                },
                {
                    "questionId": 999, "selectedOption": "C",
                },
            ],
        },
    )
    assert response.status_code == 201, response.json()
    body = response.json()
    assert body["testId"] == "warehouse-supervisor"
    assert body["testTitle"] == "Warehouse Supervisor"
    assert body["status"] == "completed"
    assert body["candidate"] == {"name": "Antonine-Henri Jomini", "email": "name@example.com", "phone": "(123) 123-4567"}
    assert body["score"] == 20
    assert body["maxScore"] == 45
    assert body["pct"] == 44
    assert body["level"] == "Beginning"
    assert body["grade"] == "F"
    assert body["grader"] == "Jomini Library"
    assert body["durationSeconds"] >= 0
    assert [q["score"] for q in body["questionScores"]] == [15, 5, 0]
    assert [(s["stage"], s["grade"], s["points"]) for s in body["questionScores"][1]["stages"]] == [
        (2, "F", 1), (3, "C", 3), (4, "F", 1),
    ]
    assert body["questionScores"][2]["stages"] == []
    assert body["questionScores"][0]["question"]["prompt"] == "Cross-Docking Basics"
    assert body["categories"] == [
        {"name": "Warehousing", "score": 20, "max": 30, "questions": 2, "pct": 67},
        {"name": "Transportation", "score": 0, "max": 15, "questions": 1, "pct": 0},
    ]
    assert [c["questionId"] for c in body["choices"]] == [10, 11]
    assert body["choices"][0]["implementationText"] == "path notes"
    assert body["choices"][1]["selectedOption"] == "A"
    assert body["choices"][1]["path"] == ["A2", "A2.1"]
    assert body["choices"][1]["strategyId"] is not None
    assert body["choices"][1]["decisions"] == picks(questions[11], "A", ["Act"], ["A2", "A2.1"])

    stored = db_session.get(TestRun, body["runId"])
    assert stored.submitted_by == users["me"].id
    assert stored.score == 20
    assert stored.calculate_score() == 20
    assert len(stored.choices) == 2


def test_create_run_without_details_or_choices(client, seeded):
    response = client.post("/api/assessments/warehouse-supervisor/runs", json={})
    assert response.status_code == 201
    body = response.json()
    assert body["candidate"] == {"name": None, "email": None, "phone": None}
    assert body["score"] == 0
    assert body["maxScore"] == 45
    assert body["durationSeconds"] is None
    assert body["choices"] == []

def test_create_run_on_hidden_test(client, seeded):
    assert client.post("/api/assessments/their-picks/runs", json={}).status_code == 404

def test_get_run_report(client, seeded):
    response = client.get(f"/api/runs/{seeded['run'].run_id}")
    assert response.status_code == 200
    body = response.json()
    assert body["score"] == 37
    assert body["maxScore"] == 45
    assert body["pct"] == 82
    assert body["level"] == "Proficient"
    assert body["grader"] == "Jomini Library"
    assert body["categories"] == [
        {"name": "Warehousing", "score": 26, "max": 30, "questions": 2, "pct": 87},
        {"name": "Transportation", "score": 11, "max": 15, "questions": 1, "pct": 73},
    ]
    assert [(q["question"]["questionId"], q["score"], q["max"]) for q in body["questionScores"]] == [
        (10, 11, 15),
        (11, 15, 15),
        (15, 11, 15),
    ]
    first = body["choices"][0]
    assert first["questionId"] == 10
    assert first["selectedOption"] == "A"
    assert first["path"] == ["A1"]
    assert first["observationsText"] == "Reno is short."

def test_get_run_not_found(client, seeded):
    response = client.get("/api/runs/9999")
    assert response.status_code == 404
    assert response.json() == {"detail": "Run not found"}

def test_user_cannot_read_run_of_another_users_test(client, seeded):
    assert client.get(f"/api/runs/{seeded['their_run'].run_id}").status_code == 404

def test_create_run_scores_strategy_without_sub_strategies(client, seeded, questions):
    response = client.post(
        "/api/assessments/warehouse-supervisor/runs",
        json={"choices": [{"questionId": 10, "selectedOption": "B", "decisions": picks(questions[10], "B", ["Act", "Wait", "Act"])}]},
    )
    assert response.status_code == 201
    assert response.json()["questionScores"][0]["score"] == 8


def test_create_run_rejects_decisions_from_another_branch(client, seeded, questions):
    response = client.post(
        "/api/assessments/warehouse-supervisor/runs",
        json={"choices": [{
            "questionId": 10, "selectedOption": "C", "path": ["C1"],
            "decisions": picks(questions[10], "A", ["Act"], ["A1"]),
        }]},
    )
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert detail["questionId"] == 10
    assert "does not belong to strategy 'C1'" in detail["errors"][0]

def test_create_run_rejects_a_path_that_does_not_branch_from_the_strategy(client, seeded):
    response = client.post(
        "/api/assessments/warehouse-supervisor/runs",
        json={"choices": [{"questionId": 10, "selectedOption": "C", "path": ["A1"]}]},
    )

    assert response.status_code == 422
    assert response.json()["detail"]["errors"] == ["'A1' is not a sub-strategy of 'C'."]

def test_create_run_rejects_decisions_without_strategy(client, seeded, questions):
    response = client.post(
        "/api/assessments/warehouse-supervisor/runs",
        json={"choices": [{"questionId": 10, "decisions": picks(questions[10], "B", ["Act"])}]},
    )
    assert response.status_code == 422
