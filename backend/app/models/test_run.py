# Purpose: Define the table for test runs (Tracks an individual test attempt and its results)

from datetime import datetime, timezone
from sqlalchemy import String, Integer, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base

STATUS_IN_PROGRESS = "in_progress"
STATUS_COMPLETED = "completed"


class TestRun(Base):
    __tablename__ = "test_runs"

    run_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    test_id: Mapped[str] = mapped_column(
        String(120),
        ForeignKey("tests.test_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # The signed-in user
    submitted_by: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )


    candidate_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    candidate_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    candidate_phone: Mapped[str | None] = mapped_column(String(50), nullable=True)

    start_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    end_time: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=True,
    )

    score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default=STATUS_IN_PROGRESS)

    test = relationship("Test", back_populates="runs", lazy="joined")
    submitter = relationship("User")

    choices = relationship(
        "Choice",
        back_populates="run",
        order_by="Choice.choice_id",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


    @property
    def duration_seconds(self) -> int | None:
        if self.start_time is None or self.end_time is None:
            return None
        start, end = self.start_time, self.end_time
        if start.tzinfo is None:
            start = start.replace(tzinfo=timezone.utc)
        if end.tzinfo is None:
            end = end.replace(tzinfo=timezone.utc)
        return max(0, int((end - start).total_seconds()))

    @property
    def max_score(self) -> int:
        return sum(question.max_points for question in self.test.get_questions()) if self.test else 0

    def get_choice(self, question_id: int):
        return next((c for c in self.choices if c.question_id == question_id), None)


    @classmethod
    def start_run(
        cls,
        test,
        candidate_name: str | None = None,
        candidate_email: str | None = None,
        candidate_phone: str | None = None,
        start_time: datetime | None = None,
        submitted_by: int | None = None,
    ) -> "TestRun":
        if start_time is not None and start_time.tzinfo is None:
            start_time = start_time.replace(tzinfo=timezone.utc)
        return cls(
            test=test,
            test_id=test.test_id,
            submitted_by=submitted_by,
            candidate_name=(candidate_name or "").strip() or None,
            candidate_email=(candidate_email or "").strip() or None,
            candidate_phone=(candidate_phone or "").strip() or None,
            start_time=start_time,
            end_time=None,
            status=STATUS_IN_PROGRESS,
            score=0,
        )

    def submit_answer(self, choice) -> bool:
        if choice.question_id not in self.test.question_ids:
            return False
        existing = self.get_choice(choice.question_id)
        if existing is not None:
            self.choices.remove(existing)
        self.choices.append(choice)
        return True

    def question_scores(self) -> list[dict]:
        scores = []
        for question in self.test.get_questions():
            choice = self.get_choice(question.question_id)
            stages = question.score_stages(choice) if choice is not None else []
            points = sum(stage["points"] for stage in stages)
            scores.append({"question_id": question.question_id, "score": points, "max": question.max_points, "stages": stages})
        return scores

    def calculate_score(self) -> int:
        return sum(entry["score"] for entry in self.question_scores())

    def complete_run(self, end_time: datetime | None = None) -> int:
        self.end_time = end_time or datetime.now(timezone.utc)
        self.status = STATUS_COMPLETED
        self.score = self.calculate_score()
        return self.score
