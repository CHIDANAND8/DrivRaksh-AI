"""
Database Connection Manager and Session Factory for DrivRaksh AI.
Supports PostgreSQL production mode with automated SQLite local development fallback.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from config.settings import settings
from config.logging_config import app_logger

Base = declarative_base()


def get_engine():
    """Initializes SQLAlchemy engine based on configuration."""
    db_url = settings.DATABASE_URL
    # If in mock mode or if Postgres is not reachable locally, support local SQLite fallback
    if settings.CONDENSE_MODE == "mock" and not os.getenv("FORCE_POSTGRES"):
        db_url = settings.DATABASE_URL_MOCK
        app_logger.info(f"Database Manager using local development database: {db_url}")
        return create_engine(db_url, connect_args={"check_same_thread": False})

    app_logger.info(f"Database Manager connecting to PostgreSQL at: {settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}")
    return create_engine(
        db_url,
        pool_size=10,
        max_overflow=20,
        pool_pre_ping=True
    )


engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def init_db():
    """Creates database tables if they do not already exist and seeds initial fleet."""
    import database.models  # Ensure models are imported
    Base.metadata.create_all(bind=engine)
    app_logger.info("Database tables initialized successfully.")
    
    # Auto-seed default fleet assets so dashboard immediately has active drivers
    try:
        from database.seed import seed_fleet_if_empty
        seed_fleet_if_empty()
    except Exception as e:
        app_logger.warning(f"Could not auto-seed database: {e}")


def get_db():
    """Dependency generator for FastAPI database sessions."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
