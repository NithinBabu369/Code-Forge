import time

from fastapi import HTTPException, Request
from redis.exceptions import RedisError

from app.redis_client import redis_client


MAX_REQUESTS = 10
WINDOW_SECONDS = 60


RATE_LIMIT_SCRIPT = """
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local max_requests = tonumber(ARGV[3])
local request_id = ARGV[4]

redis.call("ZREMRANGEBYSCORE", key, "-inf", now - window)

local current_count = redis.call("ZCARD", key)

if current_count >= max_requests then
    return 0
end

redis.call("ZADD", key, now, request_id)
redis.call("EXPIRE", key, window)

return 1
"""


async def check_rate_limit(request: Request):
    """
    Allow a maximum number of requests per client
    within the configured sliding time window.
    """

    client_ip = (
        request.client.host
        if request.client
        else "unknown"
    )

    now = time.time()

    # Unique identifier for this request.
    request_id = f"{now}:{time.time_ns()}"

    redis_key = f"rate_limit:execute:{client_ip}"

    try:
        allowed = redis_client.eval(
            RATE_LIMIT_SCRIPT,
            1,
            redis_key,
            now,
            WINDOW_SECONDS,
            MAX_REQUESTS,
            request_id,
        )

    except RedisError as error:
        # Fail closed: don't execute code if rate
        # limiting cannot be enforced.
        raise HTTPException(
            status_code=503,
            detail="Rate limiting service is unavailable."
        ) from error

    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many execution requests. Please try again later."
        )