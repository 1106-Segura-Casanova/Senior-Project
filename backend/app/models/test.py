# Purpose: Define the tables for tests (Manages tests and the question order)

from sqlalchemy import String, Integer, Text, ForeignKey
from sqlalchemy.ext.orderinglist import ordering_list
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base

DEFAULT_AUTHOR = "Jomini Library"


class Test(Base):
    __tablename__ = "tests"

    test_id: Mapped[str] = mapped_column(String(120), primary_key=True)

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")

    created_by: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )

    creator = relationship("User")

    question_links = relationship(
        "TestQuestion",
        order_by="TestQuestion.position",
        collection_class=ordering_list("position"),
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    # Test launches TestRun
    runs = relationship("TestRun", back_populates="test", cascade="all, delete-orphan")

    @property
    def author(self) -> str:
        if self.creator is None:
            return DEFAULT_AUTHOR
        return self.creator.display_name or self.creator.email.split("@")[0]

    @property
    def question_ids(self) -> list[int]:
        return [link.question_id for link in self.question_links]


    def get_questions(self) -> list:
        return [link.question for link in self.question_links if link.question is not None]

    def add_question(self, question, position: int | None = None) -> None:
        if question.question_id in self.question_ids:
            return
        link = TestQuestion(question=question, question_id=question.question_id)
        if position is None or position >= len(self.question_links):
            self.question_links.append(link)
        else:
            self.question_links.insert(max(position, 0), link)

    def remove_question(self, question_id: int) -> bool:
        for link in list(self.question_links):
            if link.question_id == question_id:
                self.question_links.remove(link)
                self.question_links.reorder()
                return True
        return False

    def reorder_questions(self, question_ids: list[int]) -> None:
        by_id = {link.question_id: link for link in self.question_links}
        ordered = [by_id[qid] for qid in question_ids if qid in by_id]
        ordered += [link for link in self.question_links if link.question_id not in question_ids]
        self.question_links[:] = ordered
        self.question_links.reorder()


class TestQuestion(Base):

    __tablename__ = "test_questions"

    test_id: Mapped[str] = mapped_column(
        String(120),
        ForeignKey("tests.test_id", ondelete="CASCADE"),
        primary_key=True,
    )

    question_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("questions.question_id"),
        primary_key=True,
    )

    position: Mapped[int] = mapped_column(Integer, nullable=False)

    question = relationship("Question", lazy="joined")
