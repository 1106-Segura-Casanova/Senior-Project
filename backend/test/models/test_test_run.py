# Purpose: unit test for the test run model.

from datetime import datetime, timezone
from app.models.choice import Choice
from app.models.question import Question
from app.models.strategy import Strategy
from app.models.test import Test
from app.models.test_run import TestRun

CRITERIA = {"optimal_strategy": "C", "optimal_points": 4, "other_points": 2, "max_points": 10}

def q(qid):
    question = Question(question_id=qid, prompt=f"Q{qid}", context={"topic": "T"}, scoring_criteria=CRITERIA)
    question.strategies = [Strategy(option_key="A", name="Transfer"), Strategy(option_key="C", name="Combine")]
    return question

def build_test():
    test = Test(test_id="stock-controller", title="Stock Controller")
    for qid in (1, 3):
        test.add_question(q(qid))
    return test

def test_start_submit_complete_and_score():
    test = build_test()
    run = TestRun.start_run(test, candidate_name="  Kevin Tran ", start_time=datetime(2026, 10, 19, 10, 0, 0))
    assert run.status == "in_progress"
    assert run.candidate_name == "Kevin Tran"
    assert run.start_time.tzinfo is not None
    assert run.max_score == 20
    first = Choice(question_id=1)
    first.select_option("C", test.get_questions()[0].find_strategy("C"))
    first.set_decisions(["x"])
    assert run.submit_answer(first) is True
    replacement = Choice(question_id=1)
    replacement.select_option("A", test.get_questions()[0].find_strategy("A"))
    assert run.submit_answer(replacement) is True
    assert [c.selected_option for c in run.choices] == ["A"]
    assert run.submit_answer(Choice(question_id=99)) is False
    assert run.question_scores() == [
        {"question_id": 1, "score": 2, "max": 10},
        {"question_id": 3, "score": 0, "max": 10},
    ]
    assert run.calculate_score() == 2
    score = run.complete_run(end_time=datetime(2026, 10, 19, 10, 28, 5, tzinfo=timezone.utc))
    assert score == 2
    assert run.score == 2
    assert run.status == "completed"
    assert run.duration_seconds == 28 * 60 + 5
    assert run.run_id is None
