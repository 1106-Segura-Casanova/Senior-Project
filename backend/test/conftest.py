# Purpose: the setup/config file for unit tests

import os

os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("FIREBASE_PROJECT_ID", "jomini-test")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database.connection import Base, get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models.artifact import Artifact
from app.models.choice import Choice
from app.models.message import Message
from app.models.question import Question
from app.models.question_type import QuestionType
from app.models.strategy import Strategy
from app.models.test import Test
from app.models.test_run import TestRun
from app.models.user import User

QUESTIONS = [
    (10, "warehousing", "Cross-Docking Basics", "Warehousing", "Easy"),
    (11, "warehousing", "Slotting Optimization", "Warehousing", "Hard"),
    (15, "warehousing", "Truckload vs. LTL", "Transportation", "Easy"),
    (22, "industrial", "Little's Law", "Queuing", "Medium"),
]

SCORING = {
    "optimal_strategy": "C",
    "optimal_points": 4,
    "other_points": 2,
    "decision_points": 1,
    "max_decisions": 3,
    "note_points": 1,
    "max_notes": 3,
    "max_points": 10,
}

STRATEGIES = [("A", "Transfer"), ("B", "Expedite"), ("C", "Combine")]

def make_question(qid, category, prompt, topic, difficulty, question_type):
    question = Question(
        question_id=qid,
        prompt=prompt,
        context={"category": category, "topic": topic, "difficulty": difficulty, "title": "The Reno–Sacramento Stockout"},
        question_type=question_type,
        scoring_criteria=SCORING,
    )
    question.strategies = [
        Strategy(option_key=key, name=name, description=f"{name} it", expected_tradeoffs="Trade-offs")
        for key, name in STRATEGIES
    ]
    question.artifacts = [
        Artifact(type="snapshot", metadata_={"name": "Reno DC", "lines": ["On hand: 180"], "status": {"tone": "risk", "text": "Low"}})
    ]
    return question


@pytest.fixture
def db_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(engine)
        engine.dispose()

@pytest.fixture
def users(db_session):
    me = User(id=1, firebase_uid="uid-me", email="me@example.com", display_name="Test User")
    other = User(id=2, firebase_uid="uid-other", email="other@example.com", display_name="Other")
    db_session.add_all([me, other])
    db_session.commit()
    return {"me": me, "other": other}

@pytest.fixture
def question_type(db_session):
    qt = QuestionType(
        question_type_id=1,
        type_name="case-study",
        input_format={"stages": [{"number": 1}, {"number": 2}, {"number": 3}]},
        validation_rules={"strategy_required": False, "decision_count": 3, "max_notes_length": 5000},
    )
    db_session.add(qt)
    db_session.commit()
    return qt

@pytest.fixture
def questions(db_session, question_type):
    rows = [make_question(*row, question_type) for row in QUESTIONS]
    db_session.add_all(rows)
    db_session.commit()
    return {q.question_id: q for q in rows}

def make_test(db_session, questions, slug, title, question_ids, creator=None):
    test = Test(test_id=slug, title=title, description="", created_by=creator.id if creator else None, creator=creator)
    for qid in question_ids:
        test.add_question(questions[qid])
    db_session.add(test)
    db_session.commit()
    return test

def make_choice(question, option=None, decisions=(), observations="", justification="", answer=""):
    choice = Choice(question_id=question.question_id, question=question)
    choice.select_option(option, question.find_strategy(option))
    choice.set_decisions(list(decisions))
    choice.set_observations(observations)
    choice.set_justification(justification)
    choice.set_answer_text(answer)
    return choice

@pytest.fixture
def seeded(db_session, users, questions):
    shared = make_test(db_session, questions, "warehouse-supervisor", "Warehouse Supervisor", [10, 11, 15])
    mine = make_test(db_session, questions, "my-picks", "My Picks", [22, 10], creator=users["me"])
    theirs = make_test(db_session, questions, "their-picks", "Their Picks", [15], creator=users["other"])
    run = TestRun.start_run(shared, candidate_name="Maya Thompson")
    run.submit_answer(make_choice(questions[10], "A", ["x", "y", "z"], observations="Reno is short."))
    run.submit_answer(make_choice(questions[11], "C", ["x", "y", "z"]))
    run.submit_answer(make_choice(questions[15], "C", ["x", "y", "z"], justification="why", answer="how"))
    run.complete_run()
    run.start_time = None
    run.end_time = run.end_time
    their_run = TestRun.start_run(theirs, candidate_name="Hidden")
    their_run.complete_run()
    db_session.add_all([run, their_run])
    db_session.commit()
    return {"shared": shared, "mine": mine, "theirs": theirs, "run": run, "their_run": their_run}

@pytest.fixture
def client(db_session, users):
    previous = dict(app.dependency_overrides)

    def override_get_db():
        yield db_session

    def override_get_current_user():
        return users["me"]

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous)
