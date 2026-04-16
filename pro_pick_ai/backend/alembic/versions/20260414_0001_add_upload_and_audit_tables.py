"""add upload and audit tables

Revision ID: 20260414_0001
Revises: 
Create Date: 2026-04-14
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = "20260414_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "dataset_uploads",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("file_path", sa.String(length=500), nullable=False),
        sa.Column("rows_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("columns_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("ingest_to_stats", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("rows_imported", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("analysis_json", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
    )

    op.create_table(
        "prediction_audit",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("match_id", sa.Integer(), sa.ForeignKey("matches.id"), nullable=False),
        sa.Column("model_name", sa.String(length=128), nullable=False, server_default="RandomForestRegressor"),
        sa.Column("model_trained_at", sa.String(length=64), nullable=True),
        sa.Column("request_meta_json", sa.Text(), nullable=True),
        sa.Column("response_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
    )


def downgrade() -> None:
    op.drop_table("prediction_audit")
    op.drop_table("dataset_uploads")
