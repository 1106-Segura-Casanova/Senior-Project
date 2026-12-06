# Purpose: unit test for the test run schema

from app.schemas.test_run_schema import TestRunCreate, ChoiceCreate
from app.schemas.question_schema import ArtifactResponse
from app.models.artifact import Artifact

def test_test_run_create_defaults():
    body = TestRunCreate.model_validate({})
    assert body.candidate_name is None
    assert body.start_time is None
    assert body.choices == []

def test_choice_create_defaults():
    choice = ChoiceCreate.model_validate({"questionId": 4, "selectedOption": "C"})
    assert choice.question_id == 4
    assert choice.observations_text == ""
    assert choice.decisions == []
    assert choice.model_dump(by_alias=True)["questionId"] == 4

def test_choice_create_parses_decision_picks():
    choice = ChoiceCreate.model_validate({"questionId": 4, "decisions": [{"stepId": 7, "optionId": 70}]})
    assert [(d.step_id, d.option_id) for d in choice.decisions] == [(7, 70)]

def test_artifact_response_exposes_metadata():
    artifact = Artifact(artifact_id=1, question_id=2, type="snapshot", metadata_={"name": "Reno DC"})
    dumped = ArtifactResponse.model_validate(artifact).model_dump(by_alias=True)
    assert dumped["metadata"] == {"name": "Reno DC"}
    assert dumped["fileLocation"] is None
