# Purpose: unit test for the test controller.

from app.models.test import Test

def test_get_tests_lists_shared_and_own_only(client, seeded):
    response = client.get("/api/assessments/")
    assert response.status_code == 200
    body = response.json()
    assert {t["testId"] for t in body} == {"warehouse-supervisor", "my-picks"}
    shared = next(t for t in body if t["testId"] == "warehouse-supervisor")
    assert shared == {
        "testId": "warehouse-supervisor",
        "title": "Warehouse Supervisor",
        "description": "",
        "createdBy": None,
        "author": "Jomini Library",
        "questionIds": [10, 11, 15],
    }
    mine = next(t for t in body if t["testId"] == "my-picks")
    assert mine["createdBy"] == 1
    assert mine["author"] == "Test User"
    assert mine["questionIds"] == [22, 10]

def test_get_test_by_id(client, seeded):
    response = client.get("/api/assessments/my-picks")
    assert response.status_code == 200
    assert response.json()["title"] == "My Picks"

def test_user_cannot_read_another_users_test(client, seeded):
    response = client.get("/api/assessments/their-picks")
    assert response.status_code == 404
    assert response.json() == {"detail": "Test not found"}

def test_get_test_not_found(client, seeded):
    assert client.get("/api/assessments/does-not-exist").status_code == 404

def test_create_test(client, db_session, seeded, users):
    response = client.post(
        "/api/assessments/",
        json={"title": "  Night Shift Lead ", "description": "Evening crew", "questionIds": [15, 10, 22]},
    )
    assert response.status_code == 201
    assert response.json() == {
        "testId": "night-shift-lead",
        "title": "Night Shift Lead",
        "description": "Evening crew",
        "createdBy": 1,
        "author": "Test User",
        "questionIds": [15, 10, 22],
    }
    stored = db_session.get(Test, "night-shift-lead")
    assert stored.created_by == users["me"].id
    assert stored.question_ids == [15, 10, 22]

def test_create_test_makes_slug_unique(client, seeded):
    response = client.post("/api/assessments/", json={"title": "Warehouse Supervisor", "questionIds": [10]})
    assert response.status_code == 201
    assert response.json()["testId"] == "warehouse-supervisor-2"


def test_create_test_rejects_unknown_question(client, seeded):
    response = client.post("/api/assessments/", json={"title": "Broken", "questionIds": [10, 999]})
    assert response.status_code == 404
    assert "999" in response.json()["detail"]

def test_create_test_validates_body(client, seeded):
    assert client.post("/api/assessments/", json={"title": "", "questionIds": [10]}).status_code == 422
    assert client.post("/api/assessments/", json={"title": "Empty", "questionIds": []}).status_code == 422
    assert client.post("/api/assessments/", json={"title": "Dupes", "questionIds": [10, 10]}).status_code == 422
