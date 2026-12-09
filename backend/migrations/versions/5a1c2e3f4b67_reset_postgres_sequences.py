# Derived from Alembic's script template. The seed migration (4f3b9c2d7e81) inserts rows
# with explicit primary keys. SQLite picks the next id from the highest existing row, but
# PostgreSQL keeps a separate sequence that those inserts never advanced, so the first row
# a user creates (e.g. submitting a run) collides with seed id 1. This moves every affected
# sequence past the seeded rows. It does nothing on other databases.
# github repo https://github.com/sqlalchemy/alembic/blob/1bcba93ea0473c69b48e704f842ca96e9e5348f5/alembic/templates/generic/script.py.mako#L8-L28
"""reset postgres sequences after seeding

Revision ID: 5a1c2e3f4b67
Revises: 4f3b9c2d7e81
Create Date: 2026-11-20 15:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "5a1c2e3f4b67"
down_revision: Union[str, Sequence[str], None] = "4f3b9c2d7e81"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# (table, integer primary key) pairs whose seed rows were inserted with explicit ids
SEEDED_TABLES = [
    ("question_types", "question_type_id"),
    ("questions", "question_id"),
    ("strategies", "strategy_id"),
    ("artifacts", "artifact_id"),
    ("test_runs", "run_id"),
    ("choices", "choice_id"),
]


def upgrade() -> None:
    """Advance each PostgreSQL sequence to MAX(id) + 1."""
    if op.get_bind().dialect.name != "postgresql":
        return

    for table, column in SEEDED_TABLES:
        # pg_get_serial_sequence returns NULL when the column has no sequence; setval(NULL, ...) is a no-op.
        op.execute(
            sa.text(
                f"SELECT setval(pg_get_serial_sequence('{table}', '{column}'), "
                f"COALESCE((SELECT MAX({column}) FROM {table}), 0) + 1, false)"
            )
        )


def downgrade() -> None:
    """Nothing to undo: sequence positions are not schema."""
    pass
