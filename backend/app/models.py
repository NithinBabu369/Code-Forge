
import uuid
from datetime import datetime

from sqlalchemy import String, Text, DateTime, func
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Snippet(Base):
    __tablename__ = "snippets"

    # Unique internal identifier.
    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # Short ID that can later be used in shareable URLs.
    slug: Mapped[str] = mapped_column(
        String(12),
        unique=True,
        index=True,
        nullable=False,
    )

    # Programming language: python, cpp, java, or html.
    language: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
    )

    # Name of the saved code project.
    title: Mapped[str] = mapped_column(
        String(120),
        default="Untitled",
        nullable=False,
    )

    # Stores all project files as JSONB.
    files: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
    )

    # Input provided to the program.
    stdin: Mapped[str] = mapped_column(
        Text,
        default="",
        nullable=False,
    )

    # Automatically records when the snippet is created.
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Automatically updates when the snippet is modified.
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    def __repr__(self):
        return (
            f"<Snippet slug={self.slug!r} "
            f"language={self.language!r} "
            f"title={self.title!r}>"
        )
