
import os
from pathlib import Path

import redis
from dotenv import load_dotenv
from redis.exceptions import RedisError


# Locate and load the root .env file.
ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

load_dotenv(ENV_FILE)


# Read the Redis connection URL.
REDIS_URL = os.getenv(
    "REDIS_URL",
    "redis://localhost:6379/0",
)


# Create the Redis connection.
redis_client = redis.Redis.from_url(
    REDIS_URL,
    decode_responses=True,
    socket_connect_timeout=5,
    socket_timeout=5,
)


def check_redis_connection():
    try:
        return redis_client.ping()

    except RedisError:
        return False
