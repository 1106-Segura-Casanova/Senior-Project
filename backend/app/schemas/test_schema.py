# Purpose: define what tests look like for API requests/responses

from pydantic import Field, field_validator
from app.schemas.base_schema import CamelModel

class TestCreate(CamelModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=2000)
    question_ids: list[int] = Field(min_length=1)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("title must not be blank")
        return value

    @field_validator("question_ids")
    @classmethod
    def unique_question_ids(cls, value: list[int]) -> list[int]:
        if len(set(value)) != len(value):
            raise ValueError("questionIds must not repeat")
        return value

class TestResponse(CamelModel):
    test_id: str
    title: str
    description: str = ""
    created_by: int | None = None
    author: str
    question_ids: list[int]
