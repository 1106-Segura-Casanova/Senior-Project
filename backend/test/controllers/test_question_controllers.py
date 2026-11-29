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
    assert first["context"]["title"] == "The Reno–Sacramento Stockout"
    assert first["questionTypeId"] == 1
    assert first["questionType"]["typeName"] == "case-study"
    assert first["scoringCriteria"]["optimal_strategy"] == "C"
    assert [s["optionKey"] for s in first["strategies"]] == ["A", "B", "C"]
    assert first["strategies"][0]["expectedTradeoffs"] == "Trade-offs"
    assert first["artifacts"][0]["type"] == "snapshot"
    assert first["artifacts"][0]["metadata"]["name"] == "Reno DC"


def test_get_questions_requires_authentication(client, questions):
    del app.dependency_overrides[get_current_user]
    response = client.get("/api/questions/")
    assert response.status_code in (401, 403)
