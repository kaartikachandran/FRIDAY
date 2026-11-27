"""Database migration and schema upgrade helpers for Stage 12.

Safely adds missing columns and tables to existing SQLite and PostgreSQL databases
without destroying or altering existing user accounts, news records, or preferences.
"""

import logging
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

from app.database.base import Base

logger = logging.getLogger("friday.database.migrations")


def run_schema_upgrades(engine: Engine) -> None:
    """Inspects existing tables and applies backward-compatible column and table additions."""
    with engine.connect() as conn:
        inspector = inspect(engine)
        existing_tables = set(inspector.get_table_names())

        # 1. Create any missing tables (including article_chunks)
        Base.metadata.create_all(bind=engine)

        # 2. Check and upgrade news_articles columns if needed
        if "news_articles" in existing_tables:
            columns = {col["name"] for col in inspector.get_columns("news_articles")}
            
            if "detailed_overview" not in columns:
                logger.info("Adding detailed_overview column to news_articles")
                conn.execute(text("ALTER TABLE news_articles ADD COLUMN detailed_overview TEXT"))
                conn.commit()

            if "full_report" not in columns:
                logger.info("Adding full_report column to news_articles")
                conn.execute(text("ALTER TABLE news_articles ADD COLUMN full_report TEXT"))
                conn.commit()

            if "overview_generated_at" not in columns:
                logger.info("Adding overview_generated_at column to news_articles")
                conn.execute(text("ALTER TABLE news_articles ADD COLUMN overview_generated_at DATETIME"))
                conn.commit()

            if "overview_status" not in columns:
                logger.info("Adding overview_status column to news_articles")
                conn.execute(text("ALTER TABLE news_articles ADD COLUMN overview_status VARCHAR(50) DEFAULT 'pending'"))
                conn.commit()

        logger.info("Database schema upgrade completed successfully.")
