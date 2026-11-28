# Purpose: database operations for tests.

import re

from fastapi import HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.models.question import Question
from app.models.test import Test
from app.models.user import User


def visible_to(user: User):
    return or_(Test.created_by.is_(None), Test.created_by == user.id)


def get_visible_test(db: Session, test_id: str, user: User) -> Test:
    test = db.query(Test).filter(Test.test_id == test_id, visible_to(user)).first()
    if test is None:
        raise HTTPException(status_code=404, detail="Test not found")
    return test


def slugify(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return slug or "test"


def unique_slug(db: Session, title: str) -> str:
    base = slugify(title)
    slug = base
    n = 2
    while db.query(Test.test_id).filter(Test.test_id == slug).first() is not None:
        slug = f"{base}-{n}"
        n += 1
    return slug


def load_questions(db: Session, question_ids: list[int]) -> dict[int, Question]:
    found = {
        q.question_id: q
        for q in db.query(Question).filter(Question.question_id.in_(question_ids)).all()
    }
    missing = [qid for qid in question_ids if qid not in found]
    if missing:
        raise HTTPException(status_code=404, detail=f"Unknown question ids: {missing}")
    return found


def create_test(db: Session, title: str, description: str, question_ids: list[int], user: User) -> Test:
    questions = load_questions(db, question_ids)

    test = Test(
        test_id=unique_slug(db, title),
        title=title,
        description=description or "",
        created_by=user.id,
    )
    for qid in question_ids:
        test.add_question(questions[qid])

    db.add(test)
    db.commit()
    db.refresh(test)
    return test


def to_test_response(test: Test) -> dict:
    return {
        "test_id": test.test_id,
        "title": test.title,
        "description": test.description or "",
        "created_by": test.created_by,
        "author": test.author,
        "question_ids": test.question_ids,
    }
