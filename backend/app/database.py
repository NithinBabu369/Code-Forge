
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

# Read the database URL from an environment variable.
# If it is not provided, use our local development database.
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://codeforge:codeforge_dev_password@localhost:5432/codeforge_db",
)

# Create the connection between Python and PostgreSQL.
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
)

# Create a factory that will provide database sessions.
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Every database model will inherit from this class.
class Base(DeclarativeBase):
    pass


# FastAPI will use this function to obtain a database session.
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
