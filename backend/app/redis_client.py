import os

import redis
from redis.exceptions import RedisError


# Redis connection URL
REDIS_URL = os.getenv(
    "REDIS_URL",
    "redis://localhost:6379/0"
)


# Create Redis connection
redis_client = redis.Redis.from_url(
    REDIS_URL,
    decode_responses=True,
    socket_connect_timeout=5,
    socket_timeout=5,
)


def check_redis_connection():
    """
    Check whether Redis is reachable.
    """

    try:
        return redis_client.ping()

    except RedisError:
        return False