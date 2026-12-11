
import secrets

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

from app.redis_client import check_redis_connection

from fastapi import Depends
from app.rate_limiter import check_rate_limit

from sqlalchemy.orm import Session
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError

from app.schemas import (
    ExecuteRequest,
    ExecuteResponse,
    SnippetCreateRequest,
    SnippetResponse,
)

from app.runner import code_runner
from app.database import get_db, engine
from app.models import Snippet


app = FastAPI(
    title="CodeForge IDE",
    description="A Multi-Language Online Compiler",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to CodeForge IDE!",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "CodeForge IDE"
    }

@app.get("/health/services")
def services_health_check():

    # Check PostgreSQL.
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        postgres_status = "healthy"

    except Exception:
        postgres_status = "unavailable"

    # Check Redis.
    redis_status = (
        "healthy"
        if check_redis_connection()
        else "unavailable"
    )

    # Determine overall service status.
    overall_status = (
        "healthy"
        if postgres_status == "healthy" and redis_status == "healthy"
        else "degraded"
    )

    return {
        "application": "CodeForge IDE",
        "status": overall_status,
        "services": {
            "postgresql": postgres_status,
            "redis": redis_status,
        }
    }

# ------------------------------------------
# CODE EXECUTION API
# ------------------------------------------

@app.post(
    "/api/v1/execute",
    response_model=ExecuteResponse,
    dependencies=[Depends(check_rate_limit)]
)
def execute_code(request: ExecuteRequest):

    try:
        result = code_runner.execute(
            language=request.language,
            files=request.files,
            stdin=request.stdin,
        )

        return ExecuteResponse(**result)

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="An internal execution error occurred."
        ) from error


# ------------------------------------------
# SAVE SNIPPET API
# ------------------------------------------

@app.post(
    "/api/v1/snippets",
    response_model=SnippetResponse,
    status_code=201
)
def create_snippet(
    request: SnippetCreateRequest,
    db: Session = Depends(get_db)
):

    snippet = Snippet(
        slug=secrets.token_urlsafe(9),
        language=request.language,
        title=request.title,
        files=request.files,
        stdin=request.stdin,
    )

    try:
        db.add(snippet)
        db.commit()
        db.refresh(snippet)

        return snippet

    except IntegrityError as error:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Could not create a unique snippet URL. Please try again."
        ) from error

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="An error occurred while saving the snippet."
        ) from error


# ------------------------------------------
# LOAD SNIPPET API
# ------------------------------------------

@app.get(
    "/api/v1/snippets/{slug}",
    response_model=SnippetResponse
)
def get_snippet(
    slug: str,
    db: Session = Depends(get_db)
):

    statement = select(Snippet).where(Snippet.slug == slug)

    snippet = db.execute(statement).scalar_one_or_none()

    if snippet is None:
        raise HTTPException(
            status_code=404,
            detail="Snippet not found."
        )

    return snippet
