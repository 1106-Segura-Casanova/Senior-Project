# Purpose: Define the table for strategies (Represents a  overall approach and its trade-offs)
from sqlalchemy import String, Integer, Text, ForeignKey, event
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

    # NULL for a Stage 2 strategy
    parent_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("strategies.strategy_id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    # What the candidate picks: "A".."E" for strategies, "A1", "A1.2" … for sub-strategies
    option_key: Mapped[str] = mapped_column(String(20), nullable=False)

    name: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    expected_tradeoffs: Mapped[str] = mapped_column(Text, nullable=False, default="")

    points: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    question = relationship("Question", viewonly=True)

    # Stage 3 branching: the sub-strategies shown as buttons
    children = relationship(
        "Strategy",
        back_populates="parent",
        order_by="Strategy.option_key",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    parent = relationship("Strategy", back_populates="children", remote_side="Strategy.strategy_id")

    choices = relationship("Choice", back_populates="strategy")

    # Stage 4 decision steps
    steps = relationship(
        "DecisionStep",
        back_populates="strategy",
        order_by="DecisionStep.step_number",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    def get_description(self) -> str:
        return self.description or ""

    def get_tradeoffs(self) -> str:
        return self.expected_tradeoffs or ""

    def get_steps(self) -> list:
        return list(self.steps)

    def find_step(self, step_id: int | None):
        if step_id is None:
            return None
        return next((s for s in self.steps if s.step_id == step_id), None)

    def get_children(self) -> list:
        return list(self.children)

    def find_child(self, option_key: str | None):
        if not option_key:
            return None
        key = option_key.strip().upper()
        return next((c for c in self.children if c.option_key == key), None)

    @property
    def is_leaf(self) -> bool:
        return not self.children


@event.listens_for(Strategy, "before_insert")
def _inherit_question_id(mapper, connection, target):
    if target.question_id is None and target.parent is not None:
        target.question_id = target.parent.question_id



class DecisionStep(Base):
    __tablename__ = "decision_steps"

    step_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    strategy_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("strategies.strategy_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    step_number: Mapped[int] = mapped_column(Integer, nullable=False)

    code: Mapped[str] = mapped_column(String(10), nullable=False, default="")

    question: Mapped[str] = mapped_column(Text, nullable=False)

    strategy = relationship("Strategy", back_populates="steps")

    options = relationship(
        "DecisionOption",
        back_populates="step",
        order_by="DecisionOption.option_id",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    def get_options(self) -> list:
        return list(self.options)

    def find_option(self, option_id: int | None):
        if option_id is None:
            return None
        return next((o for o in self.options if o.option_id == option_id), None)


class DecisionOption(Base):
    __tablename__ = "decision_options"

    option_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    step_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("decision_steps.step_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    label: Mapped[str] = mapped_column(String(300), nullable=False)

    points: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    step = relationship("DecisionStep", back_populates="options")
