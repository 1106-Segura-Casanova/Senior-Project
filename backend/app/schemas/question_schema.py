# Purpose: define what questions look like for API requests/responses

from pydantic import Field, AliasChoices
from app.schemas.base_schema import CamelModel

class QuestionTypeResponse(CamelModel):
    question_type_id: int
    type_name: str
    input_format: dict
    validation_rules: dict

class StrategyResponse(CamelModel):
    strategy_id: int
    question_id: int
    option_key: str
    name: str
    description: str
    expected_tradeoffs: str

class ArtifactResponse(CamelModel):
    artifact_id: int
    question_id: int
    type: str
    file_location: str | None = None
    # this thing helps avoid naming conflicts
    metadata_: dict = Field(
        default_factory=dict,
        serialization_alias="metadata",
        validation_alias=AliasChoices("metadata_", "metadata"),
    )

class QuestionResponse(CamelModel):
    question_id: int
    prompt: str
    category: str
    topic: str
    difficulty: str
    context: dict
    question_type_id: int
    scoring_criteria: dict
    question_type: QuestionTypeResponse
    strategies: list[StrategyResponse]
    artifacts: list[ArtifactResponse]
