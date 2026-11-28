# Purpose: Define the table for choices (Stores a selected option or written response).
from sqlalchemy import String, Integer, Text, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base


class Choice(Base):
    __tablename__ = "choices"

    choice_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # The test run this answer belongs to ("TestRun has Choices")
    run_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("test_runs.run_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    question_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("questions.question_id"),
        nullable=False,
        index=True,
    )

    # The strategy picked in Stage 2 
    strategy_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("strategies.strategy_id"),
        nullable=True,
    )

    # Stage 2: the strategy options(A-E)
    selected_option: Mapped[str | None] = mapped_column(String(5), nullable=True)

    # Stage 3: textbox justification
    answer_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Stage 2: why this strategy
    justification_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Stage 1: notes about the situation and the data
    observations_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Stage 3: the option picked at each decision step (A1, A2, A3)
    decisions: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    run = relationship("TestRun", back_populates="choices")
    question = relationship("Question", lazy="joined")
    strategy = relationship("Strategy", back_populates="choices", lazy="joined")



    def select_option(self, option_key: str | None, strategy=None) -> None:
        self.selected_option = option_key.strip().upper() if option_key else None
        self.strategy = strategy
        self.strategy_id = strategy.strategy_id if strategy is not None else None

    def set_answer_text(self, text: str | None) -> None:
        self.answer_text = text or ""

    def set_justification(self, text: str | None) -> None:
        self.justification_text = text or ""

    def set_observations(self, text: str | None) -> None:
        self.observations_text = text or ""

    def set_decisions(self, decisions: list | None) -> None:
        self.decisions = [str(d) for d in (decisions or [])]

    def as_answer(self) -> dict:
        return {
            "selected_option": self.selected_option,
            "decisions": self.decisions or [],
            "observations_text": self.observations_text,
            "justification_text": self.justification_text,
            "answer_text": self.answer_text,
        }

    def validate(self, question=None) -> list[str]:
        question = question or self.question
        if question is not None:
            return question.validate_answer(self)
        return []
