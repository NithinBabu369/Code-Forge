
from app.database import engine, Base

# Import models so SQLAlchemy knows which tables to create.
from app.models import Snippet


def initialize_database():
    print("Connecting to PostgreSQL...")

    # Create tables that do not already exist.
    Base.metadata.create_all(bind=engine)

    print("Database tables created successfully!")


if __name__ == "__main__":
    initialize_database()
