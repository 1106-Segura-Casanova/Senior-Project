# Purpose: unit test for the question controller. 

from app.dependencies.auth import get_current_user
from app.main import app

def test_get_questions_returns_bank_in_order(client, questions):
    response = client.get("/api/questions/")
    assert response.status_code == 200
    body = response.json()
    assert [q["questionId"] for q in body] == [10, 11, 15, 22]
    first = body[0]
    assert first["prompt"] == "Cross-Docking Basics"
    assert first["category"] == "warehousing"
    assert first["topic"] == "Warehousing"
    assert first["difficulty"] == "Easy"
    assert first["title"] == "Cross-Docking Basics"
    assert first["instructions"] == "Placeholder instructions."
    assert first["artifactNotes"] == "Artifact 1, Artifact 2"
    assert first["context"]["brief"] == "Placeholder brief."
    assert first["questionTypeId"] == 1
    assert first["questionType"]["typeName"] == "case-study"
    assert first["scoringCriteria"]["explanation"] == "C ranks highest."
    # checl for the strategies in stage 2
    assert [(s["optionKey"], s["points"]) for s in first["strategies"]] == [("A", 2), ("B", 1), ("C", 4)]
    assert first["strategies"][0]["expectedTradeoffs"] == "Trade-offs"
    assert first["strategies"][0]["parentId"] is None
    # check for the branching strategies in stage 3
    a = first["strategies"][0]
    assert [c["optionKey"] for c in a["children"]] == ["A1", "A2"]
    assert a["children"][0]["parentId"] == a["strategyId"]
    assert [c["optionKey"] for c in a["children"][1]["children"]] == ["A2.1"]
    assert a["steps"] == []
    # check for the decision steps belong to the correct strategies
    b = first["strategies"][1]
    assert b["children"] == []
    assert [step["code"] for step in b["steps"]] == ["B-1", "B-2", "B-3"]
    step = b["steps"][0]
    assert step["stepNumber"] == 1
    assert step["question"] == "B step 1?"
    assert [(o["label"], o["points"]) for o in step["options"]] == [("Wait", 0), ("Act", 1)]
    assert step["options"][0]["stepId"] == step["stepId"]
    # also check that the artifacts are there
    assert first["artifacts"][0]["type"] == "image"
    assert first["artifacts"][0]["metadata"]["name"] == "Artifact 1"


def test_get_questions_requires_authentication(client, questions):
    del app.dependency_overrides[get_current_user]
    response = client.get("/api/questions/")
    assert response.status_code in (401, 403)
