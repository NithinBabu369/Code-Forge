
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase


# Locate the .env file in the project root.
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

# Load environment variables.
load_dotenv(ENV_FILE)


# Read the database URL.
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://codeforge:codeforge_dev_password@localhost:5432/codeforge_db",
)


# Create the PostgreSQL connection.
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)


# Create the database session factory.
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


# Base class for database models.
class Base(DeclarativeBase):
    pass


# Provide database sessions to FastAPI.
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
