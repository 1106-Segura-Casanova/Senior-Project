# Purpose: unit test for the test schema

import pytest
from pydantic import ValidationError
from app.schemas.test_schema import TestCreate, TestResponse

def test_test_create_accepts_camel_case():
    body = TestCreate.model_validate({"title": " Supply Planner ", "questionIds": [2, 3, 6]})
    assert body.title == "Supply Planner"
    assert body.description == ""
    assert body.question_ids == [2, 3, 6]

def test_test_create_rejects_blank_title_and_duplicates():
    with pytest.raises(ValidationError):
        TestCreate.model_validate({"title": "   ", "questionIds": [1]})
    with pytest.raises(ValidationError):
        TestCreate.model_validate({"title": "Dupes", "questionIds": [1, 1]})

def test_test_response_serializes_camel_case():
    response = TestResponse(test_id="supply-planner", title="Supply Planner", author="JominiLibrary", question_ids=[2, 3])
    assert response.model_dump(by_alias=True) == {
        "testId": "supply-planner",
        "title": "Supply Planner",
        "description": "",
        "createdBy": None,
        "author": "JominiLibrary",
        "questionIds": [2, 3],
    }
