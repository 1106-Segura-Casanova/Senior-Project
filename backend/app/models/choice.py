# Purpose: Define the table for choices (Stores a selected option or written response)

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

    # The strategy picked in Stage 2 ("Strategy has Choice")
    strategy_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("strategies.strategy_id"),
        nullable=True,
    )

    # Stage 2: the strategy's options
    selected_option: Mapped[str | None] = mapped_column(String(5), nullable=True)

    # Stage 3: the sub-strategies 
    path: Mapped[list] = mapped_column(JSON, nullable=False, default=list)

    # Stage 3 notes
    implementation_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Stage 4 notes
    answer_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Stage 2: strategy stage
    justification_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    # Stage 1: notes 
    observations_text: Mapped[str] = mapped_column(Text, nullable=False, default="")

    run = relationship("TestRun", back_populates="choices")
    question = relationship("Question", lazy="joined")
    strategy = relationship("Strategy", back_populates="choices", lazy="joined")

    # Stage 4: the option picked at each step 
    decisions = relationship(
        "ChoiceDecision",
        back_populates="choice",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


    def select_option(self, option_key: str | None, strategy=None) -> None:
        self.selected_option = option_key.strip().upper() if option_key else None
        self.strategy = strategy
        self.strategy_id = strategy.strategy_id if strategy is not None else None

    def set_path(self, keys: list[str] | None) -> None:
        self.path = [key.strip().upper() for key in (keys or []) if key and key.strip()]

    def set_implementation(self, text: str | None) -> None:
        self.implementation_text = text or ""

    def set_answer_text(self, text: str | None) -> None:
        self.answer_text = text or ""

    def set_justification(self, text: str | None) -> None:
        self.justification_text = text or ""

    def set_observations(self, text: str | None) -> None:
        self.observations_text = text or ""

    def set_decisions(self, options: list | None) -> None:
        by_step = {}
        for option in options or []:
            by_step[option.step_id] = option
        self.decisions = [
            ChoiceDecision(step_id=option.step_id, step=option.step, option_id=option.option_id, option=option)
            for option in by_step.values()
        ]

    def as_answer(self) -> dict:
        return {
            "selected_option": self.selected_option,
            "path": list(self.path or []),
            "decisions": [d.option_id for d in (self.decisions or [])],
            "observations_text": self.observations_text,
            "justification_text": self.justification_text,
            "implementation_text": self.implementation_text,
            "answer_text": self.answer_text,
        }

    def validate(self, question=None) -> list[str]:
        question = question or self.question
        if question is not None:
            return question.validate_answer(self)
        return []


# The option a candidate picked at one Stage 4 step
class ChoiceDecision(Base):
    __tablename__ = "choice_decisions"

    choice_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("choices.choice_id", ondelete="CASCADE"),
        primary_key=True,
    )

    step_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("decision_steps.step_id"),
        primary_key=True,
    )

    option_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("decision_options.option_id"),
        nullable=False,
    )

    choice = relationship("Choice", back_populates="decisions")
    step = relationship("DecisionStep", lazy="joined")
    option = relationship("DecisionOption", lazy="joined")

    @property
    def points(self) -> int:
        return int(self.option.points) if self.option is not None else 0
