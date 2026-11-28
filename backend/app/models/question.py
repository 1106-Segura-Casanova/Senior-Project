# Purpose: Define the table for questions (Stores question content, type, and evaluation criteria).

from sqlalchemy import String, Integer, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base

class Question(Base):
   __tablename__ = "questions"


   question_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)


   # The question title
   prompt: Mapped[str] = mapped_column(String(300), nullable=False)

   context: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

   question_type_id: Mapped[int] = mapped_column(
       Integer,
       ForeignKey("question_types.question_type_id"),
       nullable=False,
       index=True,
   )

   #Scoring 
   scoring_criteria: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

   question_type = relationship("QuestionType", back_populates="questions", lazy="joined")
  
   strategies = relationship(
       "Strategy",
       back_populates="question",
       order_by="Strategy.option_key",
       cascade="all, delete-orphan",
       lazy="selectin",
   )

   artifacts = relationship(
       "Artifact",
       back_populates="question",
       order_by="Artifact.artifact_id",
       cascade="all, delete-orphan",
       lazy="selectin",
   )

   @property
   def category(self) -> str:
       return (self.context or {}).get("category", "")

   @property
   def topic(self) -> str:
       return (self.context or {}).get("topic", "")

   @property
   def difficulty(self) -> str:
       return (self.context or {}).get("difficulty", "")

   @property
   def max_points(self) -> int:
       return int((self.scoring_criteria or {}).get("max_points", 10))

   def get_prompt(self) -> str:
       return self.prompt

   def get_strategies(self) -> list:
       return list(self.strategies)

   def get_artifacts(self) -> list:
       return list(self.artifacts)

   def find_strategy(self, option_key: str | None):
       if not option_key:
           return None
       key = option_key.strip().upper()
       return next((s for s in self.strategies if s.option_key == key), None)

   def validate_answer(self, choice) -> list[str]:
       errors: list[str] = []

       if choice.selected_option and self.find_strategy(choice.selected_option) is None:
           errors.append(f"Unknown strategy '{choice.selected_option}'.")

       if self.question_type is not None:
           errors.extend(self.question_type.validate_input(choice.as_answer()))

       return errors


   def score_choice(self, choice) -> int:
       criteria = self.scoring_criteria or {}
       points = 0


       strategy = choice.strategy or self.find_strategy(choice.selected_option)
       if strategy is not None:
           points += strategy.evaluate_against_criteria(criteria)


       decisions = [d for d in (choice.decisions or []) if str(d).strip()]
       points += min(len(decisions), int(criteria.get("max_decisions", 3))) * int(
           criteria.get("decision_points", 1)
       )


       notes = (choice.observations_text, choice.justification_text, choice.answer_text)
       filled = sum(1 for note in notes if note and note.strip())
       points += min(filled, int(criteria.get("max_notes", 3))) * int(criteria.get("note_points", 1))


       return min(points, self.max_points)


