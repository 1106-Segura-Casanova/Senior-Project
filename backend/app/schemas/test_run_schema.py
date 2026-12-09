# Purpose: define what test runs look like for API requests/responses

from datetime import datetime
from pydantic import Field
from app.schemas.base_schema import CamelModel
from app.schemas.question_schema import QuestionResponse

class DecisionPick(CamelModel):
    step_id: int
    option_id: int

class ChoiceCreate(CamelModel):
    question_id: int
    selected_option: str | None = None
    path: list[str] = Field(default_factory=list)
    observations_text: str = ""     # Stage 1 notes
    justification_text: str = ""    # Stage 2 notes
    implementation_text: str = ""   # Stage 3 notes
    answer_text: str = ""           # Stage 4 notes
    decisions: list[DecisionPick] = Field(default_factory=list)

class ChoiceResponse(CamelModel):
    choice_id: int
    question_id: int
    strategy_id: int | None = None
    selected_option: str | None = None
    path: list[str] = Field(default_factory=list)
    observations_text: str = ""
    justification_text: str = ""
    implementation_text: str = ""
    answer_text: str = ""
    decisions: list[DecisionPick] = Field(default_factory=list)

class TestRunCreate(CamelModel):
    candidate_name: str | None = Field(default=None, max_length=150)
    candidate_email: str | None = Field(default=None, max_length=255)
    candidate_phone: str | None = Field(default=None, max_length=50)
    start_time: datetime | None = None
    choices: list[ChoiceCreate] = Field(default_factory=list)

class TestRunSummary(CamelModel):
    run_id: int
    test_id: str
    candidate_name: str | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None
    duration_seconds: int | None = None
    score: int
    max_score: int
    status: str

class CandidateDetails(CamelModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None

class CategoryScore(CamelModel):
    name: str
    score: int
    max: int
    questions: int
    pct: int

class StageScore(CamelModel):
    stage: int
    score: float
    grade: str
    points: int
    decisions: int

class QuestionScore(CamelModel):
    question: QuestionResponse
    score: int
    max: int
    stages: list[StageScore] = Field(default_factory=list)

class TestRunReport(CamelModel):
    run_id: int
    test_id: str
    test_title: str
    candidate: CandidateDetails
    start_time: datetime | None = None
    end_time: datetime | None = None
    duration_seconds: int | None = None
    status: str
    score: int
    max_score: int
    pct: int
    level: str
    grade: str
    grader: str
    categories: list[CategoryScore]
    question_scores: list[QuestionScore]
    choices: list[ChoiceResponse]
