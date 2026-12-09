# Derived from Alembic's script template. Creates the class-diagram tables
# (QuestionType, Question, Strategy, Artifact, Test, TestRun, Choice) and seeds
# the Figma placeholder data the frontend used to hard-code.
# github repo https://github.com/sqlalchemy/alembic/blob/1bcba93ea0473c69b48e704f842ca96e9e5348f5/alembic/templates/generic/script.py.mako#L8-L28
"""add question types, questions, strategies, artifacts, tests, test runs and choices

Revision ID: 4f3b9c2d7e81
Revises: 2118997c7b25
Create Date: 2026-11-20 13:10:00.000000

"""
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "4f3b9c2d7e81"
down_revision: Union[str, Sequence[str], None] = "2118997c7b25"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# --------------------------------------------------
# SEED DATA (was frontend/src/data/mock.js)
# --------------------------------------------------

CASE_STUDY_TYPE_ID = 1

CASE_STUDY_TYPE = {
    "question_type_id": CASE_STUDY_TYPE_ID,
    "type_name": "case-study",
    "input_format": {
        "stages": [
            {"number": 1, "title": "The Situation and the Data", "input": "observations_text"},
            {"number": 2, "title": "Choose a Strategy", "input": "selected_option", "notes": "justification_text"},
            {"number": 3, "title": "Execute the Strategy", "input": "decisions", "notes": "answer_text"},
        ]
    },
    "validation_rules": {"strategy_required": False, "decision_count": 3, "max_notes_length": 5000},
}

# (question_id, category, prompt, topic, difficulty)
QUESTIONS = [
    (1, "inventory", "Safety Stock Levels", "Inventory", "Easy"),
    (2, "inventory", "EOQ Calculation", "Inventory", "Medium"),
    (3, "inventory", "Reorder Point Formula", "Inventory", "Easy"),
    (4, "inventory", "The Bullwhip Effect", "Supply Chain", "Medium"),
    (5, "inventory", "ABC Analysis", "Inventory", "Easy"),
    (6, "inventory", "Lead Time Variability", "Supply Chain", "Hard"),
    (7, "inventory", "VMI Programs", "Supply Chain", "Medium"),
    (8, "inventory", "Forecast Error (MAPE)", "Forecasting", "Medium"),
    (9, "inventory", "Inventory Turnover", "Inventory", "Easy"),
    (10, "warehousing", "Cross-Docking Basics", "Warehousing", "Easy"),
    (11, "warehousing", "Slotting Optimization", "Warehousing", "Hard"),
    (12, "warehousing", "FIFO vs. FEFO Picking", "Warehousing", "Easy"),
    (13, "warehousing", "Pick Path Routing", "Warehousing", "Medium"),
    (14, "warehousing", "Dock Door Scheduling", "Warehousing", "Medium"),
    (15, "warehousing", "Truckload vs. LTL", "Transportation", "Easy"),
    (16, "warehousing", "Freight Cost per Mile", "Transportation", "Medium"),
    (17, "warehousing", "Last-Mile Delivery", "Transportation", "Medium"),
    (18, "warehousing", "Incoterms Basics", "Transportation", "Easy"),
    (19, "industrial", "Time & Motion Study", "Work Measurement", "Easy"),
    (20, "industrial", "Line Balancing", "Production", "Medium"),
    (21, "industrial", "Bottleneck Analysis", "Production", "Medium"),
    (22, "industrial", "Little's Law", "Queuing", "Medium"),
    (23, "industrial", "Takt Time Calculation", "Lean", "Easy"),
    (24, "industrial", "Value Stream Mapping", "Lean", "Medium"),
    (25, "industrial", "Six Sigma DMAIC", "Quality", "Medium"),
    (26, "industrial", "Control Charts (SPC)", "Quality", "Hard"),
    (27, "industrial", "OEE Calculation", "Production", "Hard"),
]

# Every question shares the Reno–Sacramento case study until real content exists.
CASE_STUDY_CONTEXT = {
    "title": "The Reno–Sacramento Stockout",
    "kind": "Case study",
    "brief": (
        "A bottled beverage distributor runs two distribution centers. A retail promotion has driven "
        "demand up, and Reno is on pace to run out before its next scheduled replenishment. Sacramento "
        "holds buffer stock, but moving inventory there exposes Sacramento’s own customers."
    ),
    "artifacts_note": (
        "inventory snapshot, demand forecast, transfer and expedite cost sheet, internal escalation memo, "
        "and a supplier notice confirming the inbound date."
    ),
    "stage3_title": "Execute the Strategy (Transfer Branch)",
    "decisions": [
        {
            "code": "A1",
            "question": "How much to transfer?",
            "options": ["24 pallets (1 truck)", "48 pallets (2 trucks)", "72 pallets (3 trucks)"],
        },
        {
            "code": "A2",
            "question": "How urgent?",
            "options": ["Earliest available departure", "Next scheduled run", "Overnight expedited"],
        },
        {
            "code": "A3",
            "question": "Re-check Sacramento",
            "options": [
                "Justify — “tight, but should hold until Friday”",
                "Hold back 20 pallets as buffer",
                "Escalate to planning",
            ],
        },
    ],
}

SCORING_CRITERIA = {
    "optimal_strategy": "C",
    "optimal_points": 4,
    "other_points": 2,
    "decision_points": 1,
    "max_decisions": 3,
    "note_points": 1,
    "max_notes": 3,
    "max_points": 10,
    "explanation": (
        "A smaller transfer covers Reno’s immediate gap while an expedited supplier order refills the "
        "network, so neither DC is drained below safety stock. The candidate’s pick, A. Transfer, protects "
        "Reno through Thursday but leaves Sacramento below its own safety stock — and costs $1,800 for two "
        "trucks plus a potential penalty if Sacramento can’t fulfill its own orders."
    ),
}

# (option_key, name, description, expected_tradeoffs)
STRATEGIES = [
    ("A", "Transfer", "Move stock from Sacramento to Reno",
     "Fastest fix using stock already owned; drains Sacramento below its safety stock and costs two trucks."),
    ("B", "Expedite", "Pay supplier to ship faster",
     "Keeps both DCs whole but adds an expedite premium and depends on the supplier confirming an earlier date."),
    ("C", "Combine", "Transfer plus expedite together",
     "A small transfer bridges Reno while the expedited order refills the network; highest coordination effort."),
    ("D", "Prioritize", "Allocate scarce stock by order",
     "No extra spend, but some Reno customers are shorted and promotion sell-through suffers."),
    ("E", "Wait", "Monitor demand, no emergency spend",
     "Cheapest option; accepts a likely two-day stockout in Reno during the promotion."),
]

# (type, metadata)
ARTIFACTS = [
    ("snapshot", {
        "name": "Reno DC",
        "lines": ["On hand: 180 pallets  •  Avg: 60/day", "Forecast: 85/day  •  Safety: 120", "Next inbound: Thursday"],
        "status": {"tone": "risk", "text": "Stockout risk in ~2.1 days"},
    }),
    ("snapshot", {
        "name": "Sacramento DC",
        "lines": ["On hand: 420 pallets  •  Avg: 70/day", "Forecast: 75/day  •  Safety: 140", "Next inbound: Friday"],
        "status": {"tone": "stable", "text": "Stable, but exposed if drained"},
    }),
    ("document", {
        "name": "Provided documents",
        "items": [
            "inventory snapshot",
            "demand forecast",
            "transfer and expedite cost sheet",
            "internal escalation memo",
            "supplier notice confirming the inbound date",
        ],
    }),
]

# (test_id, title, description, question_ids)
TESTS = [
    ("logistics-manager", "Logistics Manager", "", [1, 2, 4, 6, 7, 15, 16]),
    ("data-center-logistics-specialist", "Data Center Logistics Specialist", "", [3, 5, 8, 9, 22, 27]),
    ("stock-controller", "Stock Controller", "", [1, 3, 5, 9, 12]),
    ("warehouse-supervisor", "Warehouse Supervisor", "", [10, 11, 12, 13, 14, 15, 16, 17, 18]),
    ("distribution-manager", "Distribution Manager", "", [14, 15, 16, 17, 18, 4]),
    ("supply-chain-analyst", "Supply Chain Analyst", "", [4, 6, 7, 8, 24, 22]),
    ("supply-planner", "Supply Planner", "", [2, 3, 6, 8, 23]),
]

# (test_id, candidate, completed, duration, score) — oldest first so run ids ascend
RUNS = [
    ("warehouse-supervisor", "Aisha Patel", "2026-10-12", "46:15", 74),
    ("warehouse-supervisor", "Ethan Brooks", "2026-10-14", "49:02", 69),
    ("warehouse-supervisor", "Sofia Rossi", "2026-10-16", "41:27", 77),
    ("warehouse-supervisor", "Marcus Bell", "2026-10-18", "57:33", 63),
    ("warehouse-supervisor", "Hannah Kim", "2026-10-21", "44:51", 70),
    ("warehouse-supervisor", "Luis Herrera", "2026-10-22", "1:04:18", 58),
    ("warehouse-supervisor", "Priya Raman", "2026-10-24", "39:05", 81),
    ("warehouse-supervisor", "Daniel Okafor", "2026-10-25", "52:40", 72),
    ("warehouse-supervisor", "Maya Thompson", "2026-10-27", "48:12", 67),
    ("logistics-manager", "Sam Rivera", "2026-10-15", "41:10", 49),
    ("logistics-manager", "Jordan Lee", "2026-10-20", "36:48", 55),
    ("stock-controller", "Casey Morgan", "2026-10-19", "28:05", 38),
]

# Per-question scores for the run shown in the Figma score report
EXPLICIT_SCORES = {
    ("warehouse-supervisor", "Maya Thompson"): [6, 7, 9, 7, 8, 9, 6, 7, 8],
}

# The candidate notes shown in the Figma graded review
SEED_NOTES = {
    "observations_text": (
        "Reno has only ~2 days of cover at the promo forecast, and Thursday’s inbound arrives too late. "
        "Sacramento has 280 pallets above safety stock, but its own forecast is running above average."
    ),
    "justification_text": (
        "Chose Transfer — it’s the fastest fix using stock we already own. Confidence: 4/5. "
        "Expedite felt too expensive without a quote."
    ),
    "answer_text": (
        "Sent 2 trucks (48 pallets) on the earliest departure. Re-checked Sacramento: tight, "
        "but it should hold until Friday’s inbound."
    ),
}
SEED_DECISIONS = [
    "48 pallets (2 trucks)",
    "Earliest available departure",
    "Justify — “tight, but should hold until Friday”",
]


def split_total(total: int, question_ids: list[int]) -> list[int]:
    """Spread a run total over its questions (max 10 each), same as the old mock."""
    count = len(question_ids)
    base, remainder = divmod(total, count)
    scores = []
    for i, qid in enumerate(question_ids):
        bump = 1 if remainder > 0 and (i + qid) % 2 == 0 else 0
        remainder -= bump
        scores.append(min(10, base + bump))
    leftover = total - sum(scores)
    for i in range(count):
        if leftover <= 0:
            break
        if scores[i] < 10:
            scores[i] += 1
            leftover -= 1
    return scores


def choice_for_score(points: int) -> dict:
    """Build a Choice that the grading rules score to exactly `points` (0..10).

    Strategy A (2 pts) + decisions (1 each, max 3) + notes (1 each, max 3) covers 2..8;
    0..1 need no strategy; 9..10 need the optimal strategy C (4 pts).
    """
    if points >= 9:
        option, rest = "C", points - 4
    elif points >= 2:
        option, rest = "A", points - 2
    else:
        option, rest = None, points

    decisions_count = min(rest, 3)
    notes_count = min(rest - decisions_count, 3)

    decisions = SEED_DECISIONS[:decisions_count] + [""] * (3 - decisions_count)
    notes = {key: "" for key in SEED_NOTES}
    for key in list(SEED_NOTES)[:notes_count]:
        notes[key] = SEED_NOTES[key]

    return {"selected_option": option, "decisions": decisions, **notes}


def duration_seconds(text: str) -> int:
    seconds = 0
    for part in text.split(":"):
        seconds = seconds * 60 + int(part)
    return seconds


def upgrade() -> None:
    """Upgrade schema."""

    question_types = op.create_table(
        "question_types",
        sa.Column("question_type_id", sa.Integer(), nullable=False),
        sa.Column("type_name", sa.String(length=100), nullable=False),
        sa.Column("input_format", sa.JSON(), nullable=False),
        sa.Column("validation_rules", sa.JSON(), nullable=False),
        sa.PrimaryKeyConstraint("question_type_id"),
        sa.UniqueConstraint("type_name", name="uq_question_types_type_name"),
    )
    op.create_index("ix_question_types_question_type_id", "question_types", ["question_type_id"], unique=False)

    questions = op.create_table(
        "questions",
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("prompt", sa.String(length=300), nullable=False),
        sa.Column("context", sa.JSON(), nullable=False),
        sa.Column("question_type_id", sa.Integer(), nullable=False),
        sa.Column("scoring_criteria", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(
            ["question_type_id"], ["question_types.question_type_id"],
            name="fk_questions_question_type_id_question_types",
        ),
        sa.PrimaryKeyConstraint("question_id"),
    )
    op.create_index("ix_questions_question_id", "questions", ["question_id"], unique=False)
    op.create_index("ix_questions_question_type_id", "questions", ["question_type_id"], unique=False)

    strategies = op.create_table(
        "strategies",
        sa.Column("strategy_id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("option_key", sa.String(length=5), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("expected_tradeoffs", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(
            ["question_id"], ["questions.question_id"],
            name="fk_strategies_question_id_questions", ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("strategy_id"),
    )
    op.create_index("ix_strategies_strategy_id", "strategies", ["strategy_id"], unique=False)
    op.create_index("ix_strategies_question_id", "strategies", ["question_id"], unique=False)

    artifacts = op.create_table(
        "artifacts",
        sa.Column("artifact_id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("type", sa.String(length=50), nullable=False),
        sa.Column("file_location", sa.String(length=500), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(
            ["question_id"], ["questions.question_id"],
            name="fk_artifacts_question_id_questions", ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("artifact_id"),
    )
    op.create_index("ix_artifacts_artifact_id", "artifacts", ["artifact_id"], unique=False)
    op.create_index("ix_artifacts_question_id", "artifacts", ["question_id"], unique=False)

    tests = op.create_table(
        "tests",
        sa.Column("test_id", sa.String(length=120), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], name="fk_tests_created_by_users"),
        sa.PrimaryKeyConstraint("test_id"),
    )
    op.create_index("ix_tests_created_by", "tests", ["created_by"], unique=False)

    test_questions = op.create_table(
        "test_questions",
        sa.Column("test_id", sa.String(length=120), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["test_id"], ["tests.test_id"],
            name="fk_test_questions_test_id_tests", ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["question_id"], ["questions.question_id"],
            name="fk_test_questions_question_id_questions",
        ),
        sa.PrimaryKeyConstraint("test_id", "question_id"),
    )

    test_runs = op.create_table(
        "test_runs",
        sa.Column("run_id", sa.Integer(), nullable=False),
        sa.Column("test_id", sa.String(length=120), nullable=False),
        sa.Column("submitted_by", sa.Integer(), nullable=True),
        sa.Column("candidate_name", sa.String(length=150), nullable=True),
        sa.Column("candidate_email", sa.String(length=255), nullable=True),
        sa.Column("candidate_phone", sa.String(length=50), nullable=True),
        sa.Column("start_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("end_time", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.ForeignKeyConstraint(
            ["test_id"], ["tests.test_id"],
            name="fk_test_runs_test_id_tests", ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["submitted_by"], ["users.id"], name="fk_test_runs_submitted_by_users"),
        sa.PrimaryKeyConstraint("run_id"),
    )
    op.create_index("ix_test_runs_run_id", "test_runs", ["run_id"], unique=False)
    op.create_index("ix_test_runs_test_id", "test_runs", ["test_id"], unique=False)
    op.create_index("ix_test_runs_submitted_by", "test_runs", ["submitted_by"], unique=False)

    choices = op.create_table(
        "choices",
        sa.Column("choice_id", sa.Integer(), nullable=False),
        sa.Column("run_id", sa.Integer(), nullable=False),
        sa.Column("question_id", sa.Integer(), nullable=False),
        sa.Column("strategy_id", sa.Integer(), nullable=True),
        sa.Column("selected_option", sa.String(length=5), nullable=True),
        sa.Column("answer_text", sa.Text(), nullable=False),
        sa.Column("justification_text", sa.Text(), nullable=False),
        sa.Column("observations_text", sa.Text(), nullable=False),
        sa.Column("decisions", sa.JSON(), nullable=False),
        sa.ForeignKeyConstraint(
            ["run_id"], ["test_runs.run_id"],
            name="fk_choices_run_id_test_runs", ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(["question_id"], ["questions.question_id"], name="fk_choices_question_id_questions"),
        sa.ForeignKeyConstraint(["strategy_id"], ["strategies.strategy_id"], name="fk_choices_strategy_id_strategies"),
        sa.PrimaryKeyConstraint("choice_id"),
    )
    op.create_index("ix_choices_choice_id", "choices", ["choice_id"], unique=False)
    op.create_index("ix_choices_run_id", "choices", ["run_id"], unique=False)
    op.create_index("ix_choices_question_id", "choices", ["question_id"], unique=False)

    # ---- seed rows ----

    op.bulk_insert(question_types, [CASE_STUDY_TYPE])

    op.bulk_insert(
        questions,
        [
            {
                "question_id": qid,
                "prompt": prompt,
                "context": {"category": category, "topic": topic, "difficulty": difficulty, **CASE_STUDY_CONTEXT},
                "question_type_id": CASE_STUDY_TYPE_ID,
                "scoring_criteria": SCORING_CRITERIA,
            }
            for qid, category, prompt, topic, difficulty in QUESTIONS
        ],
    )

    # Strategy ids are deterministic: question 1 gets 1..5, question 2 gets 6..10, ...
    strategy_rows = []
    strategy_id_for = {}
    for qid, *_ in QUESTIONS:
        for i, (key, name, description, tradeoffs) in enumerate(STRATEGIES):
            strategy_id = (qid - 1) * len(STRATEGIES) + i + 1
            strategy_id_for[(qid, key)] = strategy_id
            strategy_rows.append(
                {
                    "strategy_id": strategy_id,
                    "question_id": qid,
                    "option_key": key,
                    "name": name,
                    "description": description,
                    "expected_tradeoffs": tradeoffs,
                }
            )
    op.bulk_insert(strategies, strategy_rows)

    op.bulk_insert(
        artifacts,
        [
            {
                "artifact_id": (qid - 1) * len(ARTIFACTS) + i + 1,
                "question_id": qid,
                "type": kind,
                "file_location": None,
                "metadata": metadata,
            }
            for qid, *_ in QUESTIONS
            for i, (kind, metadata) in enumerate(ARTIFACTS)
        ],
    )

    op.bulk_insert(
        tests,
        [{"test_id": slug, "title": title, "description": description, "created_by": None}
         for slug, title, description, _ in TESTS],
    )

    op.bulk_insert(
        test_questions,
        [
            {"test_id": slug, "question_id": qid, "position": position}
            for slug, _, _, question_ids in TESTS
            for position, qid in enumerate(question_ids)
        ],
    )

    question_ids_by_test = {slug: ids for slug, _, _, ids in TESTS}
    run_rows = []
    choice_rows = []
    for run_id, (slug, candidate, completed, duration, score) in enumerate(RUNS, start=1):
        question_ids = question_ids_by_test[slug]
        per_question = EXPLICIT_SCORES.get((slug, candidate)) or split_total(score, question_ids)
        seconds = duration_seconds(duration)
        end_time = datetime.fromisoformat(completed).replace(hour=17, tzinfo=timezone.utc)
        start_time = datetime.fromtimestamp(end_time.timestamp() - seconds, tz=timezone.utc)

        run_rows.append(
            {
                "run_id": run_id,
                "test_id": slug,
                "submitted_by": None,
                "candidate_name": candidate,
                "candidate_email": None,
                "candidate_phone": None,
                "start_time": start_time,
                "end_time": end_time,
                "score": sum(per_question),
                "status": "completed",
            }
        )

        for qid, points in zip(question_ids, per_question):
            answer = choice_for_score(points)
            choice_rows.append(
                {
                    "run_id": run_id,
                    "question_id": qid,
                    "strategy_id": strategy_id_for.get((qid, answer["selected_option"])),
                    **answer,
                }
            )

    op.bulk_insert(test_runs, run_rows)
    op.bulk_insert(choices, choice_rows)


def downgrade() -> None:
    """Downgrade schema."""

    for table, indexes in (
        ("choices", ["ix_choices_question_id", "ix_choices_run_id", "ix_choices_choice_id"]),
        ("test_runs", ["ix_test_runs_submitted_by", "ix_test_runs_test_id", "ix_test_runs_run_id"]),
        ("test_questions", []),
        ("tests", ["ix_tests_created_by"]),
        ("artifacts", ["ix_artifacts_question_id", "ix_artifacts_artifact_id"]),
        ("strategies", ["ix_strategies_question_id", "ix_strategies_strategy_id"]),
        ("questions", ["ix_questions_question_type_id", "ix_questions_question_id"]),
        ("question_types", ["ix_question_types_question_type_id"]),
    ):
        for index in indexes:
            op.drop_index(index, table_name=table)
        op.drop_table(table)
