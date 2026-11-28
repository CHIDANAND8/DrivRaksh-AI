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
    """Initializes SQLAlchemy engine with automatic SQLite fallback if PostgreSQL driver is absent."""
    db_url = settings.DATABASE_URL

    # If explicitly in mock mode or sqlite configured, use sqlite
    if "sqlite" in db_url.lower() or settings.CONDENSE_MODE == "mock":
        db_url = settings.DATABASE_URL_MOCK
        app_logger.info(f"Database Manager using local development database: {db_url}")
        return create_engine(db_url, connect_args={"check_same_thread": False})

    # Try connecting to Postgres; if driver (psycopg/psycopg2) is missing or server is down, fallback to SQLite
    try:
        app_logger.info(f"Database Manager attempting PostgreSQL connection: {settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}")
        eng = create_engine(
            db_url,
            pool_size=10,
            max_overflow=20,
            pool_pre_ping=True
        )
        # Test connection
        with eng.connect():
            pass
        return eng
    except Exception as e:
        app_logger.warning(f"PostgreSQL driver/server unavailable ({e}). Automatically falling back to local SQLite database: {settings.DATABASE_URL_MOCK}")
        return create_engine(settings.DATABASE_URL_MOCK, connect_args={"check_same_thread": False})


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
