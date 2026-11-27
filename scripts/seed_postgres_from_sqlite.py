"""Database Seeding Utility: Copies Local SQLite Articles to Remote PostgreSQL (Stage 12).

Usage:
  python scripts/seed_postgres_from_sqlite.py "postgresql://user:password@host:5432/dbname"
"""

import os
import sys
from datetime import datetime, timezone
from pathlib import Path

# Setup paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "backend"))

import sqlite3
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import Session, sessionmaker

from app.database.base import Base
from app.database.migrations import run_schema_upgrades
from app.models.article_chunk import ArticleChunk
from app.models.news_article import NewsArticle


def seed_database(target_postgres_url: str):
    print(f"Connecting to target PostgreSQL database...")
    if target_postgres_url.startswith("postgres://"):
        target_postgres_url = target_postgres_url.replace("postgres://", "postgresql://", 1)

    pg_engine = create_engine(target_postgres_url, echo=False)
    
    # 1. Ensure target schema and tables exist
    print("Running schema upgrades on target database...")
    run_schema_upgrades(pg_engine)

    # 2. Connect to local SQLite
    sqlite_path = PROJECT_ROOT / "backend" / "friday.db"
    if not sqlite_path.exists():
        sqlite_path = PROJECT_ROOT / "friday.db"

    print(f"Reading from local SQLite database ({sqlite_path})...")
    sqlite_conn = sqlite3.connect(sqlite_path)
    sqlite_conn.row_factory = sqlite3.Row
    c = sqlite_conn.cursor()

    c.execute("SELECT * FROM news_articles")
    articles_rows = c.fetchall()
    print(f"Found {len(articles_rows)} news articles to migrate.")

    c.execute("SELECT * FROM article_chunks")
    chunks_rows = c.fetchall()
    print(f"Found {len(chunks_rows)} article chunks to migrate.")

    # 3. Insert into target PostgreSQL
    PgSession = sessionmaker(bind=pg_engine)
    with PgSession() as session:
        # Check existing articles in target
        existing_urls = set(
            session.scalars(select(NewsArticle.article_url)).all()
        )

        migrated_articles = 0
        article_id_map = {}  # local_id -> new_pg_id

        for row in articles_rows:
            url = row["article_url"]
            if url in existing_urls:
                continue

            # Parse dates
            pub_at = datetime.fromisoformat(row["published_at"]) if row["published_at"] else datetime.now(timezone.utc)
            col_at = datetime.fromisoformat(row["collected_at"]) if row["collected_at"] else datetime.now(timezone.utc)
            ov_at = datetime.fromisoformat(row["overview_generated_at"]) if row["overview_generated_at"] else None

            article = NewsArticle(
                headline=row["headline"],
                description=row["description"],
                article_url=row["article_url"],
                normalized_url=row["normalized_url"],
                image_url=row["image_url"],
                source_name=row["source_name"],
                category=row["category"],
                published_at=pub_at,
                collected_at=col_at,
                author=row["author"],
                source_identifier=row["source_identifier"],
                tags=row["tags"],
                detailed_overview=row["detailed_overview"],
                full_report=row["full_report"],
                overview_generated_at=ov_at,
                overview_status=row["overview_status"],
            )
            session.add(article)
            session.flush()
            article_id_map[row["id"]] = article.id
            migrated_articles += 1

        session.commit()
        print(f"Successfully migrated {migrated_articles} articles to PostgreSQL.")

        # Migrate chunks
        migrated_chunks = 0
        for row in chunks_rows:
            local_art_id = row["article_id"]
            new_art_id = article_id_map.get(local_art_id)
            if not new_art_id:
                continue

            chunk = ArticleChunk(
                article_id=new_art_id,
                chunk_index=row["chunk_index"],
                chunk_text=row["chunk_text"],
                embedding=row["embedding"],
                token_count=row["token_count"],
            )
            session.add(chunk)
            migrated_chunks += 1

        session.commit()
        print(f"Successfully migrated {migrated_chunks} article chunks & embeddings to PostgreSQL.")

    print("\nDatabase migration completed successfully!")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python scripts/seed_postgres_from_sqlite.py <POSTGRES_DATABASE_URL>")
        sys.exit(1)

    seed_database(sys.argv[1])
