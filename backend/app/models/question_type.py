# PUrpose: Define the QuestionType model, which describes how questions of a certain type are structured and validated.

from sqlalchemy import String, Integer, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base


class QuestionType(Base):
   __tablename__ = "question_types"

   question_type_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

   type_name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)

   # How the frontend renders the answer form
   input_format: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

   validation_rules: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

   questions = relationship("Question", back_populates="question_type")

   # Artifacts belong to questions of this type 
   artifacts = relationship(
       "Artifact",
       secondary="questions",
       primaryjoin="QuestionType.question_type_id == Question.question_type_id",
       secondaryjoin="Question.question_id == Artifact.question_id",
       viewonly=True,
   )


   def get_type_name(self) -> str:
       return self.type_name


   def render_input(self) -> dict:
       return self.input_format or {}


   def validate_input(self, answer: dict) -> list[str]:
       rules = self.validation_rules or {}
       errors: list[str] = []


       if rules.get("strategy_required") and not (answer.get("selected_option") or "").strip():
           errors.append("A strategy must be selected.")


       decisions = answer.get("decisions") or []
       max_decisions = rules.get("decision_count")
       if max_decisions is not None and len(decisions) > max_decisions:
           errors.append(f"At most {max_decisions} decisions are allowed.")

       max_length = rules.get("max_notes_length")
       if max_length is not None:
           for field in ("observations_text", "justification_text", "answer_text"):
               text = answer.get(field) or ""
               if len(text) > max_length:
                   errors.append(f"{field} is longer than {max_length} characters.")

       return errors




