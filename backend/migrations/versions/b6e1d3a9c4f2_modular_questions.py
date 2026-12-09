# Derived from Alembic's script template. Makes a question modular, following the
# "Planned Modifications to the question class/table" PDF:
#   - questions: the `context` JSON is split into real columns, plus the new `instructions`
#   - strategies: `parent_id` (sub-strategies of any depth for Stage 3) and `points` (rank)
#   - choices: `path` (the Stage 3 sub-strategy keys picked) and `implementation_text` (Stage 3 notes)
# It also replaces the Reno–Sacramento content every question shared with placeholder text:
# four strategies per question, each with sub-strategies that branch to different depths,
# and leaves with 3 decision steps x 3 options. Developers replace the placeholders later.
# github repo https://github.com/sqlalchemy/alembic/blob/1bcba93ea0473c69b48e704f842ca96e9e5348f5/alembic/templates/generic/script.py.mako#L8-L28
"""modular questions: question columns, sub-strategy tree, placeholder content

Revision ID: b6e1d3a9c4f2
Revises: 7c2d4e6f8a91
Create Date: 2026-12-03 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b6e1d3a9c4f2"
down_revision: Union[str, Sequence[str], None] = "7c2d4e6f8a91"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# context key -> new column (artifacts_note was the old key name)
CONTEXT_COLUMNS = {
    "category": "category",
    "topic": "topic",
    "difficulty": "difficulty",
    "title": "title",
    "kind": "kind",
    "brief": "brief",
    "artifacts_note": "artifact_notes",
}

PLACEHOLDER_BRIEF = "Placeholder brief. The situation for this question will be written here."
PLACEHOLDER_INSTRUCTIONS = "Placeholder instructions. What the candidate is asked to decide and how to approach it."
PLACEHOLDER_ARTIFACTS = ["Artifact 1", "Artifact 2", "Artifact 3", "Artifact 4", "Artifact 5"]
PLACEHOLDER_EXPLANATION = "Placeholder explanation of why the top-ranked strategy is the best choice."


# (option_key, points, children). Points rank a node among its siblings (highest = best).
# Branches end at different depths on purpose: B after 1 choice, D after 2, A after 1–3, C after 2–4.
def node(key, points, *children):
    return (key, points, list(children))


PLACEHOLDER_TREE = [
    node("A", 3,
         node("A1", 3, node("A1.1", 1), node("A1.2", 2, node("A1.2.1", 3), node("A1.2.2", 1), node("A1.2.3", 2))),
         node("A2", 1, node("A2.1", 2), node("A2.2", 1)),
         node("A3", 2)),
    node("B", 2, node("B1", 2), node("B2", 3), node("B3", 1)),
    node("C", 4,
         node("C1", 1, node("C1.1", 2), node("C1.2", 1)),
         node("C2", 2, node("C2.1", 1, node("C2.1.1", 1, node("C2.1.1.1", 1), node("C2.1.1.2", 2))))),
    node("D", 1, node("D1", 1, node("D1.1", 1), node("D1.2", 2))),
]

# Each leaf: 3 decision steps x 3 options; the best option moves around so it isn't always first
LEAF_OPTION_POINTS = [(3, 1, 2), (1, 3, 2), (2, 3, 1)]

questions_t = sa.table(
    "questions",
    sa.column("question_id", sa.Integer),
    sa.column("context", sa.JSON),
    sa.column("scoring_criteria", sa.JSON),
    *(sa.column(col, sa.Text) for col in list(CONTEXT_COLUMNS.values()) + ["instructions", "prompt"]),
)
strategies_t = sa.table(
    "strategies",
    sa.column("strategy_id", sa.Integer),
    sa.column("question_id", sa.Integer),
    sa.column("parent_id", sa.Integer),
    sa.column("option_key", sa.String),
    sa.column("name", sa.String),
    sa.column("description", sa.Text),
    sa.column("expected_tradeoffs", sa.Text),
    sa.column("points", sa.Integer),
)
steps_t = sa.table(
    "decision_steps",
    sa.column("step_id", sa.Integer),
    sa.column("strategy_id", sa.Integer),
    sa.column("step_number", sa.Integer),
    sa.column("code", sa.String),
    sa.column("question", sa.Text),
)
options_t = sa.table(
    "decision_options",
    sa.column("option_id", sa.Integer),
    sa.column("step_id", sa.Integer),
    sa.column("label", sa.String),
    sa.column("points", sa.Integer),
)
artifacts_t = sa.table(
    "artifacts",
    sa.column("artifact_id", sa.Integer),
    sa.column("question_id", sa.Integer),
    sa.column("type", sa.String),
    sa.column("file_location", sa.String),
    sa.column("metadata", sa.JSON),
)
choices_t = sa.table("choices", sa.column("choice_id", sa.Integer), sa.column("strategy_id", sa.Integer))
choice_decisions_t = sa.table("choice_decisions", sa.column("choice_id", sa.Integer))
question_types_t = sa.table(
    "question_types",
    sa.column("question_type_id", sa.Integer),
    sa.column("input_format", sa.JSON),
    sa.column("validation_rules", sa.JSON),
)

INPUT_FORMAT = {
    "stages": [
        {"number": 1, "title": "The Situation and the Data", "notes": "observations_text"},
        {"number": 2, "title": "Choose a Strategy", "input": "selected_option", "notes": "justification_text"},
        {"number": 3, "title": "Strategy Implementations", "input": "path", "notes": "implementation_text"},
        {"number": 4, "title": "Execute the Strategy", "input": "decisions", "notes": "answer_text"},
    ]
}
VALIDATION_RULES = {"strategy_required": False, "max_notes_length": 5000}


def upgrade() -> None:
    """Upgrade schema."""
    # ---- questions: context JSON -> columns ----
    with op.batch_alter_table("questions") as batch:
        batch.add_column(sa.Column("category", sa.String(length=100), nullable=False, server_default=""))
        batch.add_column(sa.Column("topic", sa.String(length=100), nullable=False, server_default=""))
        batch.add_column(sa.Column("difficulty", sa.String(length=50), nullable=False, server_default=""))
        batch.add_column(sa.Column("title", sa.String(length=300), nullable=False, server_default=""))
        batch.add_column(sa.Column("kind", sa.String(length=100), nullable=False, server_default=""))
        batch.add_column(sa.Column("brief", sa.Text(), nullable=False, server_default=""))
        batch.add_column(sa.Column("instructions", sa.Text(), nullable=False, server_default=""))
        batch.add_column(sa.Column("artifact_notes", sa.Text(), nullable=False, server_default=""))

    bind = op.get_bind()
    for question_id, context in bind.execute(sa.select(questions_t.c.question_id, questions_t.c.context)).all():
        context = context or {}
        bind.execute(
            questions_t.update()
            .where(questions_t.c.question_id == question_id)
            .values({col: str(context.get(key) or "") for key, col in CONTEXT_COLUMNS.items()})
        )

    with op.batch_alter_table("questions") as batch:
        batch.drop_column("context")

    # ---- strategies: sub-strategy tree + rank points ----
    with op.batch_alter_table("strategies") as batch:
        batch.alter_column("option_key", existing_type=sa.String(length=5), type_=sa.String(length=20))
        batch.add_column(sa.Column("parent_id", sa.Integer(), nullable=True))
        batch.add_column(sa.Column("points", sa.Integer(), nullable=False, server_default="0"))
        batch.create_foreign_key(
            "fk_strategies_parent_id_strategies", "strategies", ["parent_id"], ["strategy_id"], ondelete="CASCADE"
        )
        batch.create_index("ix_strategies_parent_id", ["parent_id"], unique=False)

    # ---- choices: Stage 3 path + notes ----
    with op.batch_alter_table("choices") as batch:
        batch.add_column(sa.Column("path", sa.JSON(), nullable=False, server_default="[]"))
        batch.add_column(sa.Column("implementation_text", sa.Text(), nullable=False, server_default=""))

    bind.execute(
        question_types_t.update().values(input_format=INPUT_FORMAT, validation_rules=VALIDATION_RULES)
    )

    replace_with_placeholders()


def replace_with_placeholders() -> None:
    """Swap the shared Reno–Sacramento content for placeholders the developers will fill in.
    Question titles (prompt, category, topic, difficulty) are kept."""
    bind = op.get_bind()

    # Old answers point at strategies and steps that are about to go: keep the runs and their
    # notes, but drop the links. Children are removed explicitly (SQLite doesn't enforce CASCADE).
    bind.execute(choice_decisions_t.delete())
    bind.execute(choices_t.update().values(strategy_id=None))
    bind.execute(options_t.delete())
    bind.execute(steps_t.delete())
    bind.execute(strategies_t.update().values(parent_id=None))
    bind.execute(strategies_t.delete())
    bind.execute(artifacts_t.delete())

    question_rows = bind.execute(sa.select(questions_t.c.question_id, questions_t.c.prompt)).all()
    for question_id, prompt in question_rows:
        bind.execute(
            questions_t.update()
            .where(questions_t.c.question_id == question_id)
            .values(
                title=prompt,
                kind="Case study",
                brief=PLACEHOLDER_BRIEF,
                instructions=PLACEHOLDER_INSTRUCTIONS,
                artifact_notes=", ".join(PLACEHOLDER_ARTIFACTS),
                scoring_criteria={"explanation": PLACEHOLDER_EXPLANATION},
            )
        )
        for name in PLACEHOLDER_ARTIFACTS:
            bind.execute(
                artifacts_t.insert().values(
                    question_id=question_id,
                    type="image",
                    file_location=None,
                    metadata={"name": name, "placeholder": True},
                )
            )
        for tree_node in PLACEHOLDER_TREE:
            insert_node(bind, question_id, None, tree_node)


def insert_node(bind, question_id: int, parent_id: int | None, tree_node) -> None:
    key, points, children = tree_node
    result = bind.execute(
        strategies_t.insert().values(
            question_id=question_id,
            parent_id=parent_id,
            option_key=key,
            name="Strategy name" if parent_id is None else "Sub-strategy name",
            description="Placeholder description",
            expected_tradeoffs="",
            points=points,
        ).returning(strategies_t.c.strategy_id)
    )
    strategy_id = result.scalar_one()

    for child in children:
        insert_node(bind, question_id, strategy_id, child)

    if not children:
        for number, option_points in enumerate(LEAF_OPTION_POINTS, start=1):
            step = bind.execute(
                steps_t.insert().values(
                    strategy_id=strategy_id,
                    step_number=number,
                    code=f"D{number}",
                    question="Decision step placeholder text",
                ).returning(steps_t.c.step_id)
            )
            step_id = step.scalar_one()
            for i, p in enumerate(option_points, start=1):
                bind.execute(options_t.insert().values(step_id=step_id, label=f"Option {i} placeholder", points=p))


def downgrade() -> None:
    # The placeholder content is not swapped back for the Reno–Sacramento case study;
    # the columns are folded back into `context` so the old code can read them.
    """Downgrade schema."""
    bind = op.get_bind()

    with op.batch_alter_table("choices") as batch:
        batch.drop_column("implementation_text")
        batch.drop_column("path")

    # Sub-strategies can't exist in the old schema (keys longer than 5 characters, no parent)
    bind.execute(choice_decisions_t.delete())
    bind.execute(choices_t.update().values(strategy_id=None))
    bind.execute(options_t.delete())
    bind.execute(steps_t.delete())
    bind.execute(strategies_t.delete().where(strategies_t.c.parent_id.is_not(None)))

    with op.batch_alter_table("strategies") as batch:
        batch.drop_index("ix_strategies_parent_id")
        batch.drop_constraint("fk_strategies_parent_id_strategies", type_="foreignkey")
        batch.drop_column("points")
        batch.drop_column("parent_id")
        batch.alter_column("option_key", existing_type=sa.String(length=20), type_=sa.String(length=5))

    with op.batch_alter_table("questions") as batch:
        batch.add_column(sa.Column("context", sa.JSON(), nullable=False, server_default="{}"))

    columns = [questions_t.c[col] for col in CONTEXT_COLUMNS.values()]
    for row in bind.execute(sa.select(questions_t.c.question_id, *columns)).all():
        question_id, values = row[0], row[1:]
        context = {key: value for key, value in zip(CONTEXT_COLUMNS, values) if value}
        bind.execute(questions_t.update().where(questions_t.c.question_id == question_id).values(context=context))

    with op.batch_alter_table("questions") as batch:
        for col in list(CONTEXT_COLUMNS.values()) + ["instructions"]:
            batch.drop_column(col)
