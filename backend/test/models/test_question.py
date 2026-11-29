# Purpose: unit test for the question model.

from app.models.artifact import Artifact
from app.models.choice import Choice
from app.models.question import Question
from app.models.question_type import QuestionType
from app.models.strategy import Strategy

CRITERIA = {"optimal_strategy": "C", "optimal_points": 4, "other_points": 2, "max_points": 10}

def build_question():
    qt = QuestionType(type_name="case-study", validation_rules={"decision_count": 3, "max_notes_length": 10})
    question = Question(prompt="Safety Stock Levels", context={"category": "inventory", "topic": "Inventory", "difficulty": "Easy"}, question_type=qt, scoring_criteria=CRITERIA)
    question.strategies = [Strategy(option_key="A", name="Transfer"), Strategy(option_key="C", name="Combine")]
    question.artifacts = [Artifact(type="snapshot", metadata_={"name": "Reno DC"}), Artifact(type="weird", metadata_={})]
    return question

def test_question_accessors():
    question = build_question()
    assert question.get_prompt() == "Safety Stock Levels"
    assert question.category == "inventory" and question.topic == "Inventory" and question.difficulty == "Easy"
    assert [s.option_key for s in question.get_strategies()] == ["A", "C"]
    assert question.find_strategy("c").name == "Combine"
    assert question.find_strategy("Z") is None
    assert question.question_id is None

def test_strategy_evaluates_against_criteria():
    question = build_question()
    assert question.find_strategy("C").evaluate_against_criteria(CRITERIA) == 4
    assert question.find_strategy("A").evaluate_against_criteria(CRITERIA) == 2
    assert question.find_strategy("A").get_description() == ""

def test_artifact_content_and_format():
    snapshot, weird = build_question().get_artifacts()
    assert snapshot.validate_format() is True
    assert weird.validate_format() is False
    assert snapshot.get_metadata() == {"name": "Reno DC"}
    snapshot.file_location = "/files/reno.png"
    assert snapshot.get_content() == {"name": "Reno DC", "file_location": "/files/reno.png"}

def test_question_scores_choice():
    question = build_question()
    choice = Choice()
    choice.select_option("C", question.find_strategy("C"))
    choice.set_decisions(["x", "y", "z", "extra"])
    choice.set_observations("a")
    choice.set_justification(" ")
    choice.set_answer_text("c")
    assert question.score_choice(choice) == 9
    assert question.score_choice(Choice()) == 0

def test_question_type_validates_input():
    question = build_question()
    bad = Choice()
    bad.select_option("Z")
    bad.set_decisions(["1", "2", "3", "4"])
    bad.set_answer_text("x" * 11)
    errors = question.validate_answer(bad)
    assert any("Unknown strategy" in e for e in errors)
    assert any("At most 3 decisions" in e for e in errors)
    assert any("answer_text" in e for e in errors)
    assert question.question_type.get_type_name() == "case-study"
    assert question.question_type.render_input() == {}
    assert bad.validate(question) == errors
    assert Choice().validate(question) == []
