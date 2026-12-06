# Purpose: unit test for the question model.

from app.models.artifact import Artifact
from app.models.choice import Choice
from app.models.question import Question, grade_for
from app.models.question_type import QuestionType
from app.models.strategy import Strategy, DecisionStep, DecisionOption

def step(step_id, code, options):
    return DecisionStep(
        step_id=step_id,
        step_number=step_id % 10,
        code=code,
        question=f"{code}?",
        options=[
            DecisionOption(option_id=step_id * 100 + i, step_id=step_id, label=label, points=points)
            for i, (label, points) in enumerate(options)
        ],
    )


def build_question():
    qt = QuestionType(type_name="case-study", validation_rules={"max_notes_length": 10})
    question = Question(
        prompt="Safety Stock Levels", category="inventory", topic="Inventory", difficulty="Easy",
        title="Safety Stock Levels", brief="Brief", instructions="Do it", artifact_notes="Artifact 1",
        question_type=qt, scoring_criteria={"explanation": "A ranks highest."},
    )
    a = Strategy(option_key="A", name="Transfer", points=3)
    a1 = Strategy(option_key="A1", name="Small", points=1)
    a1.children = [
        Strategy(option_key="A1.1", name="Truck", points=2, steps=[
            step(11, "D1", [("Best", 3), ("Okay", 2), ("Poor", 0)]),
            step(12, "D2", [("Yes", 1), ("No", 0)]),
        ]),
        Strategy(option_key="A1.2", name="Rail", points=1, steps=[step(21, "D1", [("Go", 1)])]),
    ]
    a.children = [a1, Strategy(option_key="A2", name="Large", points=2, steps=[step(31, "D1", [("Go", 1)])])]
    c = Strategy(option_key="C", name="Combine", points=1, steps=[step(41, "D1", [("Go", 1), ("Stop", 0)])])
    question.strategies = [a, c]
    question.artifacts = [Artifact(type="image", metadata_={"name": "Artifact 1"}), Artifact(type="weird", metadata_={})]
    return question

def answer(question, key=None, path=(), labels=()):
    choice = Choice()
    choice.select_option(key, question.find_strategy(key))
    choice.set_path(list(path))
    owner = question.decision_owner(key, list(path))
    choice.set_decisions([
        next(o for o in s.options if o.label == label) for s, label in zip(owner.get_steps(), labels)
    ] if labels else [])
    return choice

def test_question_columns_and_context():
    question = build_question()
    assert question.get_prompt() == "Safety Stock Levels"
    assert question.category == "inventory" and question.topic == "Inventory" and question.difficulty == "Easy"
    assert question.instructions == "Do it"
    assert question.context["artifacts_note"] == "Artifact 1"
    assert question.context["instructions"] == "Do it"
    assert [s.option_key for s in question.get_strategies()] == ["A", "C"]
    assert question.find_strategy("c").name == "Combine"
    assert question.find_strategy("Z") is None
    assert question.optimal_strategy.option_key == "A"
    assert question.max_points == 15

def test_sub_strategy_tree_and_paths():
    question = build_question()
    a = question.find_strategy("A")
    assert [c.option_key for c in a.get_children()] == ["A1", "A2"]
    assert a.find_child("a1").find_child("A1.1").is_leaf
    assert not a.is_leaf
    nodes, errors = question.resolve_path("A", ["A1", "A1.1"])
    assert [n.option_key for n in nodes] == ["A1", "A1.1"] and errors == []
    assert question.resolve_path("A", []) == ([], [])
    _, errors = question.resolve_path("A", ["A1", "A2"])
    assert errors == ["'A2' is not a sub-strategy of 'A1'."]
    _, errors = question.resolve_path(None, ["A1"])
    assert errors == ["Sub-strategies were sent without a valid strategy."]
    assert question.decision_owner("A", ["A1", "A1.2"]).option_key == "A1.2"
    assert question.decision_owner("C", []).option_key == "C"
    assert question.decision_owner("A", ["Z"]) is None

def test_grade_scale():
    assert grade_for(1.0) == ("A", 5)
    assert grade_for(0.9) == ("A", 5)
    assert grade_for(0.85) == ("B", 4)
    assert grade_for(0.75) == ("C", 3)
    assert grade_for(0.6) == ("D", 2)
    assert grade_for(0.59) == ("F", 1)

def test_scores_each_stage():
    question = build_question()
    stages = question.score_stages(answer(question, "A", ["A1", "A1.1"], ["Okay", "Yes"]))
    assert [(s["stage"], s["grade"], s["points"], s["decisions"]) for s in stages] == [
        (2, "A", 5, 1), (3, "C", 3, 2), (4, "B", 4, 2),
    ]
    assert stages[1]["score"] == 0.75
    assert question.score_choice(answer(question, "A", ["A1", "A1.1"], ["Okay", "Yes"])) == 12

def test_depth_is_normalised():
    question = build_question()
    assert question.score_stages(answer(question, "A", ["A2"], ["Go"]))[1]["points"] == 5
    deep = question.score_stages(answer(question, "A", ["A1", "A1.1"], ["Best", "Yes"]))
    assert deep[1]["score"] == 0.75

def test_unfinished_or_missing_stages():
    question = build_question()
    stages = question.score_stages(answer(question, "C", [], ["Stop"]))
    assert [s["points"] for s in stages] == [1, 5, 1]
    stages = question.score_stages(answer(question, "A", ["A1"]))
    assert [s["points"] for s in stages] == [5, 1, 0]
    stages = question.score_stages(answer(question, "A", ["A2"]))
    assert stages[2]["points"] == 0
    assert question.score_choice(Choice()) == 0
    assert question.score_choice(None) == 0

def test_artifact_content_and_format():
    image, weird = build_question().get_artifacts()
    assert image.validate_format() is True
    assert weird.validate_format() is False
    assert image.get_metadata() == {"name": "Artifact 1"}
    image.file_location = "/files/forecast.png"
    assert image.get_content() == {"name": "Artifact 1", "file_location": "/files/forecast.png"}

def test_set_decisions_keeps_one_pick_per_step():
    question = build_question()
    best, okay, _ = question.decision_owner("A", ["A1", "A1.1"]).find_step(11).get_options()
    choice = Choice()
    choice.set_decisions([best, okay])
    assert [(d.step_id, d.option_id) for d in choice.decisions] == [(11, okay.option_id)]
    assert choice.as_answer()["decisions"] == [okay.option_id]

def test_question_type_validates_input():
    question = build_question()
    bad = Choice()
    bad.select_option("Z")
    bad.set_path(["A1"])
    bad.set_decisions([question.find_strategy("C").find_step(41).get_options()[0]])
    bad.set_answer_text("x" * 11)
    errors = question.validate_answer(bad)
    assert any("Unknown strategy" in e for e in errors)
    assert any("without a valid strategy" in e for e in errors)
    assert any("does not belong to the selected strategy" in e for e in errors)
    assert any("answer_text" in e for e in errors)
    assert question.question_type.get_type_name() == "case-study"
    assert question.question_type.render_input() == {}
    assert bad.validate(question) == errors
    assert Choice().validate(question) == []


def test_decisions_must_belong_to_the_reached_node():
    question = build_question()
    choice = answer(question, "A", ["A2"])
    choice.set_decisions([question.find_strategy("C").find_step(41).get_options()[0]])
    assert question.validate_answer(choice) == ["Step 41 does not belong to the selected strategy."]

def test_resolve_decisions_against_stored_question(questions):
    question = questions[10]
    c1_steps = question.decision_owner("C", ["C1"]).get_steps()
    a1_step = question.decision_owner("A", ["A1"]).get_steps()[0]
    picks = [(s.step_id, s.options[1].option_id) for s in c1_steps]
    assert {n.question_id for n in question.find_strategy("A").get_children()} == {10}
    options, errors = question.resolve_decisions("c", picks, ["C1"])
    assert errors == []
    assert [o.label for o in options] == ["Act", "Act", "Act"]
    assert question.resolve_decisions("C", [], ["C1"]) == ([], [])
    _, errors = question.resolve_decisions(None, picks)
    assert errors == ["Decisions were sent without a valid strategy."]
    _, errors = question.resolve_decisions("C", [(a1_step.step_id, a1_step.options[0].option_id)], ["C1"])
    assert errors == [f"Step {a1_step.step_id} does not belong to strategy 'C1'."]
    _, errors = question.resolve_decisions("C", [(c1_steps[0].step_id, a1_step.options[0].option_id)], ["C1"])
    assert errors == [f"Option {a1_step.options[0].option_id} does not belong to step {c1_steps[0].step_id}."]
