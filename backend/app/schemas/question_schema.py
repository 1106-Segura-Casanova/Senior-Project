# Purpose: define what questions look like for API requests/responses

from pydantic import Field, AliasChoices
from app.schemas.base_schema import CamelModel

class QuestionTypeResponse(CamelModel):
    question_type_id: int
    type_name: str
    input_format: dict
    validation_rules: dict

class DecisionOptionResponse(CamelModel):
    option_id: int
    step_id: int
    label: str
    points: int

class DecisionStepResponse(CamelModel):
    step_id: int
    strategy_id: int
    step_number: int
    code: str
    question: str
    options: list[DecisionOptionResponse]

class StrategyResponse(CamelModel):
    strategy_id: int
    question_id: int
    parent_id: int | None = None
    option_key: str
    name: str
    description: str
    expected_tradeoffs: str
    points: int = 0
    children: list["StrategyResponse"] = Field(default_factory=list)
    steps: list[DecisionStepResponse] = Field(default_factory=list)

StrategyResponse.model_rebuild()

class ArtifactResponse(CamelModel):
    artifact_id: int
    question_id: int
    type: str
    file_location: str | None = None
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
    title: str
    kind: str
    brief: str
    instructions: str
    artifact_notes: str
    # The fields below are from the old version of the question table
    context: dict
    question_type_id: int
    scoring_criteria: dict
    question_type: QuestionTypeResponse
    strategies: list[StrategyResponse]
    artifacts: list[ArtifactResponse]
