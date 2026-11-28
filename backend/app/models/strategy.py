# Purpose: Define the table for strategies (Represents a proposed approach and its pros and cons).


from sqlalchemy import String, Integer, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base

class Strategy(Base):
   __tablename__ = "strategies"


   strategy_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)


   question_id: Mapped[int] = mapped_column(
       Integer,
       ForeignKey("questions.question_id", ondelete="CASCADE"),
       nullable=False,
       index=True,
   )


   # Letter the candidate picks (A-E)
   option_key: Mapped[str] = mapped_column(String(5), nullable=False)


   name: Mapped[str] = mapped_column(String(150), nullable=False)
   description: Mapped[str] = mapped_column(Text, nullable=False, default="")
   expected_tradeoffs: Mapped[str] = mapped_column(Text, nullable=False, default="")


   question = relationship("Question", back_populates="strategies")

   # Strategy has Choice
   choices = relationship("Choice", back_populates="strategy")


   def get_description(self) -> str:
       return self.description or ""


   def get_tradeoffs(self) -> str:
       return self.expected_tradeoffs or ""


   def evaluate_against_criteria(self, criteria: dict) -> int:
       criteria = criteria or {}
       if self.option_key == str(criteria.get("optimal_strategy", "")).upper():
           return int(criteria.get("optimal_points", 4))
       return int(criteria.get("other_points", 2))



