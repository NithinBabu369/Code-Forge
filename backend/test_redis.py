from app.redis_client import redis_client, check_redis_connection

if check_redis_connection():
    print("Redis connection successful!")

    redis_client.set("codeforge:test", "Hello Redis!")

    value = redis_client.get("codeforge:test")

    print("Redis stored value:", value)

    redis_client.delete("codeforge:test")

else:
    print("Redis connection failed!")