# Purpose: Define the table for questions (Stores question content, type, and evaluation criteria").

from sqlalchemy import String, Integer, Text, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.connection import Base

# From Jomini Library Brainstorming Goodnotes, updated scoring for question including the stages and branching
# A-F Grading Scale
GRADE_SCALE = [(0.9, "A", 5), (0.8, "B", 4), (0.7, "C", 3), (0.6, "D", 2), (0.0, "F", 1)]
STAGE_POINTS = 5
SCORED_STAGES = (2, 3, 4)


def grade_for(score: float) -> tuple[str, int]:
    for floor, letter, points in GRADE_SCALE:
        if score >= floor:
            return letter, points
    return "F", 1


def rank_ratio(picked, available: list) -> float:
    best = max((int(item.points or 0) for item in available), default=0)
    if best <= 0:
        return 1.0
    return max(0, int(picked.points or 0)) / best


class Question(Base):
    __tablename__ = "questions"

    question_id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    prompt: Mapped[str] = mapped_column(String(300), nullable=False)

    # Library labels and the Stage 1 content
    category: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    topic: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    difficulty: Mapped[str] = mapped_column(String(50), nullable=False, default="")
    title: Mapped[str] = mapped_column(String(300), nullable=False, default="")   # case title
    kind: Mapped[str] = mapped_column(String(100), nullable=False, default="")    # "Case study"
    brief: Mapped[str] = mapped_column(Text, nullable=False, default="")
    instructions: Mapped[str] = mapped_column(Text, nullable=False, default="")
    artifact_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")

    question_type_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("question_types.question_type_id"),
        nullable=False,
        index=True,
    )


    scoring_criteria: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    question_type = relationship("QuestionType", back_populates="questions", lazy="joined")


    strategies = relationship(
        "Strategy",
        primaryjoin="and_(Question.question_id == Strategy.question_id, Strategy.parent_id.is_(None))",
        order_by="Strategy.option_key",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    artifacts = relationship(
        "Artifact",
        back_populates="question",
        order_by="Artifact.artifact_id",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    @property
    def context(self) -> dict:
        return {
            "category": self.category or "",
            "topic": self.topic or "",
            "difficulty": self.difficulty or "",
            "title": self.title or "",
            "kind": self.kind or "",
            "brief": self.brief or "",
            "instructions": self.instructions or "",
            "artifacts_note": self.artifact_notes or "",
        }

    @property
    def max_points(self) -> int:
        return STAGE_POINTS * len(SCORED_STAGES)

    @property
    def optimal_strategy(self):
        return max(self.strategies, key=lambda s: int(s.points or 0), default=None)

    def get_prompt(self) -> str:
        return self.prompt

    def get_strategies(self) -> list:
        return list(self.strategies)

    def get_artifacts(self) -> list:
        return list(self.artifacts)

    def find_strategy(self, option_key: str | None):
        if not option_key:
            return None
        key = option_key.strip().upper()
        return next((s for s in self.strategies if s.option_key == key), None)

    def resolve_path(self, option_key: str | None, path: list[str] | None) -> tuple[list, list[str]]:
        
        if not path:
            return [], []
        node = self.find_strategy(option_key)
        if node is None:
            return [], ["Sub-strategies were sent without a valid strategy."]

        nodes = []
        for key in path:
            child = node.find_child(key)
            if child is None:
                return nodes, [f"'{key}' is not a sub-strategy of '{node.option_key}'."]
            nodes.append(child)
            node = child
        return nodes, []

    def decision_owner(self, option_key: str | None, path: list[str] | None):
        nodes, errors = self.resolve_path(option_key, path)
        if errors:
            return None
        return nodes[-1] if nodes else self.find_strategy(option_key)

    def resolve_decisions(
        self, option_key: str | None, picks: list[tuple[int, int]], path: list[str] | None = None
    ) -> tuple[list, list[str]]:
        if not picks:
            return [], []
        owner = self.decision_owner(option_key, path)
        if owner is None:
            return [], ["Decisions were sent without a valid strategy."]

        options, errors = [], []
        for step_id, option_id in picks:
            step = owner.find_step(step_id)
            if step is None:
                errors.append(f"Step {step_id} does not belong to strategy '{owner.option_key}'.")
                continue
            option = step.find_option(option_id)
            if option is None:
                errors.append(f"Option {option_id} does not belong to step {step_id}.")
                continue
            options.append(option)
        return options, errors

    def validate_answer(self, choice) -> list[str]:
        errors: list[str] = []

        strategy = self.find_strategy(choice.selected_option)
        if choice.selected_option and strategy is None:
            errors.append(f"Unknown strategy '{choice.selected_option}'.")

        _, path_errors = self.resolve_path(choice.selected_option, choice.path)
        errors.extend(path_errors)

        owner = self.decision_owner(choice.selected_option, choice.path)
        step_ids = {step.step_id for step in owner.get_steps()} if owner is not None else set()
        for decision in choice.decisions or []:
            if decision.step_id not in step_ids:
                errors.append(f"Step {decision.step_id} does not belong to the selected strategy.")

        if self.question_type is not None:
            errors.extend(self.question_type.validate_input(choice.as_answer()))

        return errors

    def score_stages(self, choice) -> list[dict]:
       
        strategy = (choice.strategy or self.find_strategy(choice.selected_option)) if choice else None
        nodes, _ = self.resolve_path(choice.selected_option, choice.path) if choice else ([], [])

        def result(stage, ratios=None, applicable=True):
            if not applicable:
                return {"stage": stage, "score": 1.0, "grade": "A", "points": STAGE_POINTS, "decisions": 0}
            if not ratios:
                return {"stage": stage, "score": 0.0, "grade": "", "points": 0, "decisions": 0}
            score = sum(ratios) / len(ratios)
            letter, points = grade_for(score)
            return {"stage": stage, "score": round(score, 3), "grade": letter, "points": points, "decisions": len(ratios)}

        # Stage 2: one decision, ranked against the other strategies
        stage2 = result(2, [rank_ratio(strategy, self.strategies)] if strategy else [])

        # Stage 3: branching sub strategies 
        if strategy is None:
            stage3 = result(3)
        elif not strategy.children:
            stage3 = result(3, applicable=False)
        else:
            parent, ratios = strategy, []
            for node in nodes:
                ratios.append(rank_ratio(node, parent.children))
                parent = node
            stage3 = result(3, ratios)

        # Stage 4: every step of the reached leaf, ranked against that step's options
        owner = nodes[-1] if nodes else strategy
        if owner is None or owner.children:
            stage4 = result(4) 
        elif not owner.steps:
            stage4 = result(4, applicable=False)
        else:
            picked = {d.step_id: d.option for d in (choice.decisions or []) if d.option is not None}
            ratios = [rank_ratio(picked[s.step_id], s.options) if s.step_id in picked else 0.0 for s in owner.steps]
            stage4 = result(4, ratios if picked else [])

        return [stage2, stage3, stage4]

    def score_choice(self, choice) -> int:
        if choice is None:
            return 0
        return sum(stage["points"] for stage in self.score_stages(choice))
