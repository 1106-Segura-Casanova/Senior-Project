# Purpose: Define the table for artifacts (Stores supporting files and information for questions).

from sqlalchemy import String, Integer, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base

# Artifact types in frontend 
ARTIFACT_TYPES = ("snapshot", "document", "image", "link")


class Artifact(Base):
    __tablename__ = "artifacts"

    artifact_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    question_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("questions.question_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    type: Mapped[str] = mapped_column(String(50), nullable=False)

    # Path or URL of a stored file, NULL for data such in a Distribution Center snapshot
    file_location: Mapped[str | None] = mapped_column(String(500), nullable=True)

    
    metadata_: Mapped[dict] = mapped_column("metadata", JSON, nullable=False, default=dict)

    question = relationship("Question", back_populates="artifacts")

    def get_metadata(self) -> dict:
        return self.metadata_ or {}

    def get_content(self) -> dict:
        """What the frontend renders: inline metadata plus the file location, if any."""
        content = dict(self.get_metadata())
        if self.file_location:
            content["file_location"] = self.file_location
        return content

    def validate_format(self) -> bool:
        return self.type in ARTIFACT_TYPES
