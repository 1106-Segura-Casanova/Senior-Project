# Derived from Alembic's script template. Gives every strategy its own Stage 3:
# decision_steps (belong to a strategy), decision_options (belong to a step, carry points)
# and choice_decisions (the option a candidate picked at each step). Replaces the old
# choices.decisions JSON list, which stored the same three labels for every strategy.
# Also removes the old Stage 3 keys from questions and deletes the 12 fake seeded runs.
# github repo https://github.com/sqlalchemy/alembic/blob/1bcba93ea0473c69b48e704f842ca96e9e5348f5/alembic/templates/generic/script.py.mako#L8-L28
"""add decision steps and options per strategy

Revision ID: 7c2d4e6f8a91
Revises: 5a1c2e3f4b67
Create Date: 2026-11-29 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "7c2d4e6f8a91"
down_revision: Union[str, Sequence[str], None] = "5a1c2e3f4b67"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "decision_steps",
        sa.Column("step_id", sa.Integer(), nullable=False),
        sa.Column("strategy_id", sa.Integer(), nullable=False),
        sa.Column("step_number", sa.Integer(), nullable=False),
        sa.Column("code", sa.String(length=10), nullable=False, server_default=""),
        sa.Column("question", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(
            ["strategy_id"], ["strategies.strategy_id"],
            name="fk_decision_steps_strategy_id_strategies", ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("step_id"),
    )
    op.create_index("ix_decision_steps_step_id", "decision_steps", ["step_id"], unique=False)
    op.create_index("ix_decision_steps_strategy_id", "decision_steps", ["strategy_id"], unique=False)

    op.create_table(
        "decision_options",
        sa.Column("option_id", sa.Integer(), nullable=False),
        sa.Column("step_id", sa.Integer(), nullable=False),
        sa.Column("label", sa.String(length=300), nullable=False),
        sa.Column("points", sa.Integer(), nullable=False, server_default="0"),
        sa.ForeignKeyConstraint(
            ["step_id"], ["decision_steps.step_id"],
            name="fk_decision_options_step_id_decision_steps", ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("option_id"),
    )
    op.create_index("ix_decision_options_option_id", "decision_options", ["option_id"], unique=False)
    op.create_index("ix_decision_options_step_id", "decision_options", ["step_id"], unique=False)

    op.create_table(
        "choice_decisions",
        sa.Column("choice_id", sa.Integer(), nullable=False),
        sa.Column("step_id", sa.Integer(), nullable=False),
        sa.Column("option_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["choice_id"], ["choices.choice_id"],
            name="fk_choice_decisions_choice_id_choices", ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["step_id"], ["decision_steps.step_id"],
            name="fk_choice_decisions_step_id_decision_steps",
        ),
        sa.ForeignKeyConstraint(
            ["option_id"], ["decision_options.option_id"],
            name="fk_choice_decisions_option_id_decision_options",
        ),
        sa.PrimaryKeyConstraint("choice_id", "step_id"),
    )

    # The old per-question labels can't be mapped onto per-strategy steps, so they are dropped.
    # batch mode lets SQLite (which can't DROP COLUMN in older versions) rebuild the table.
    with op.batch_alter_table("choices") as batch:
        batch.drop_column("decisions")

    remove_unused_question_keys()
    remove_seeded_runs()


# The 12 placeholder runs (and their choices) inserted by the seed migration 4f3b9c2d7e81.
# They have ids 1..12 and no submitter; runs made through the API always record submitted_by,
# and 5a1c2e3f4b67 moved the id sequence past 12, so real runs never match.
SEEDED_RUN_IDS = list(range(1, 13))


def remove_seeded_runs() -> None:
    """Delete the fake seeded runs. Children are deleted explicitly because SQLite doesn't enforce ON DELETE CASCADE."""
    bind = op.get_bind()
    runs = sa.table("test_runs", sa.column("run_id", sa.Integer), sa.column("submitted_by", sa.Integer))
    choices = sa.table("choices", sa.column("choice_id", sa.Integer), sa.column("run_id", sa.Integer))
    choice_decisions = sa.table("choice_decisions", sa.column("choice_id", sa.Integer))

    fake_runs = sa.select(runs.c.run_id).where(runs.c.run_id.in_(SEEDED_RUN_IDS), runs.c.submitted_by.is_(None))
    fake_choices = sa.select(choices.c.choice_id).where(choices.c.run_id.in_(fake_runs))

    bind.execute(choice_decisions.delete().where(choice_decisions.c.choice_id.in_(fake_choices)))
    bind.execute(choices.delete().where(choices.c.run_id.in_(fake_runs)))
    bind.execute(runs.delete().where(runs.c.run_id.in_(SEEDED_RUN_IDS), runs.c.submitted_by.is_(None)))


# Keys nothing reads any more: Stage 3 now lives in decision_steps, and its points in decision_options
UNUSED_CONTEXT_KEYS = ("decisions", "stage3_title")
UNUSED_SCORING_KEYS = ("decision_points", "max_decisions")


def remove_unused_question_keys() -> None:
    """Drop the old per-question Stage 3 keys from questions.context and questions.scoring_criteria."""
    questions = sa.table(
        "questions",
        sa.column("question_id", sa.Integer),
        sa.column("context", sa.JSON),
        sa.column("scoring_criteria", sa.JSON),
    )
    bind = op.get_bind()
    rows = bind.execute(
        sa.select(questions.c.question_id, questions.c.context, questions.c.scoring_criteria)
    ).all()
    for question_id, context, criteria in rows:
        context = context or {}
        criteria = criteria or {}
        if not any(k in context for k in UNUSED_CONTEXT_KEYS) and not any(k in criteria for k in UNUSED_SCORING_KEYS):
            continue
        bind.execute(
            questions.update()
            .where(questions.c.question_id == question_id)
            .values(
                context={k: v for k, v in context.items() if k not in UNUSED_CONTEXT_KEYS},
                scoring_criteria={k: v for k, v in criteria.items() if k not in UNUSED_SCORING_KEYS},
            )
        )


def downgrade() -> None:
    # The removed context/scoring keys and the deleted seeded runs are not restored;
    # the old code treats the keys as optional and works without any runs.
    """Downgrade schema."""
    with op.batch_alter_table("choices") as batch:
        batch.add_column(sa.Column("decisions", sa.JSON(), nullable=False, server_default="[]"))

    op.drop_table("choice_decisions")
    op.drop_index("ix_decision_options_step_id", table_name="decision_options")
    op.drop_index("ix_decision_options_option_id", table_name="decision_options")
    op.drop_table("decision_options")
    op.drop_index("ix_decision_steps_strategy_id", table_name="decision_steps")
    op.drop_index("ix_decision_steps_step_id", table_name="decision_steps")
    op.drop_table("decision_steps")
