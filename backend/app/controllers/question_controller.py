# Purpsoe: get all the questions from the database

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.dependencies.auth import get_current_user
from app.models.question import Question
from app.models.user import User
from app.schemas.question_schema import QuestionResponse

router = APIRouter(
    prefix="/api/questions",
    tags=["Questions"],
)

# get all the questions
@router.get("/", response_model=list[QuestionResponse])
def get_questions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Question).order_by(Question.question_id).all()
