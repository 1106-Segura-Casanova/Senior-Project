# Purpose: import every model so SQLAlchemy can resolve relationships by class


from app.models.user import User
from app.models.message import Message
from app.models.question_type import QuestionType
from app.models.question import Question
from app.models.strategy import Strategy, DecisionStep, DecisionOption
from app.models.artifact import Artifact
from app.models.test import Test, TestQuestion
from app.models.test_run import TestRun
from app.models.choice import Choice, ChoiceDecision

__all__ = [
    "User", "Message", "QuestionType", "Question", "Strategy", "DecisionStep", "DecisionOption",
    "Artifact", "Test", "TestQuestion", "TestRun", "Choice", "ChoiceDecision",
]
