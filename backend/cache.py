"""Redis caching layer for product searches and calculations."""
import redis
import json
import os
import hashlib
from typing import Any, Optional
from functools import wraps


# Initialize Redis client
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST", "localhost"),
    port=int(os.getenv("REDIS_PORT", 6379)),
    db=0,
    decode_responses=True,
    socket_timeout=5,
    socket_connect_timeout=5,
)


def generate_cache_key(prefix: str, *args, **kwargs) -> str:
    """
    Generate a unique cache key from function arguments.

    Args:
        prefix: Cache key prefix (e.g., "product_search", "acoustic_calc")
        *args: Positional arguments
        **kwargs: Keyword arguments

    Returns:
        Hashed cache key
    """
    # Create a string representation of all arguments
    key_data = {
        "args": args,
        "kwargs": sorted(kwargs.items())
    }
    key_string = json.dumps(key_data, sort_keys=True)
    key_hash = hashlib.md5(key_string.encode()).hexdigest()
    return f"{prefix}:{key_hash}"


def cache_result(prefix: str, ttl: int = 3600):
    """
    Decorator to cache function results in Redis.

    Args:
        prefix: Cache key prefix
        ttl: Time to live in seconds (default: 1 hour)

    Usage:
        @cache_result("product_search", ttl=1800)
        def search_products(query, filters):
            ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Generate cache key
            cache_key = generate_cache_key(prefix, *args, **kwargs)

            # Try to get from cache
            try:
                cached = redis_client.get(cache_key)
                if cached:
                    return json.loads(cached)
            except redis.RedisError as e:
                print(f"Redis get error: {e}")
                # Continue without cache on error

            # Execute function
            result = func(*args, **kwargs)

            # Store in cache
            try:
                redis_client.setex(
                    cache_key,
                    ttl,
                    json.dumps(result, default=str)
                )
            except redis.RedisError as e:
                print(f"Redis set error: {e}")
                # Continue without caching on error

            return result

        return wrapper
    return decorator


def invalidate_cache(prefix: str, *args, **kwargs) -> bool:
    """
    Invalidate a specific cache entry.

    Args:
        prefix: Cache key prefix
        *args: Positional arguments used in original call
        **kwargs: Keyword arguments used in original call

    Returns:
        True if key was deleted, False otherwise
    """
    cache_key = generate_cache_key(prefix, *args, **kwargs)
    try:
        return redis_client.delete(cache_key) > 0
    except redis.RedisError as e:
        print(f"Redis delete error: {e}")
        return False


def invalidate_cache_pattern(pattern: str) -> int:
    """
    Invalidate all cache entries matching a pattern.

    Args:
        pattern: Redis key pattern (e.g., "product_search:*")

    Returns:
        Number of keys deleted
    """
    try:
        keys = redis_client.keys(pattern)
        if keys:
            return redis_client.delete(*keys)
        return 0
    except redis.RedisError as e:
        print(f"Redis pattern delete error: {e}")
        return 0


def get_cache_stats() -> dict:
    """
    Get Redis cache statistics.

    Returns:
        Dictionary with cache statistics
    """
    try:
        info = redis_client.info("stats")
        return {
            "hits": info.get("keyspace_hits", 0),
            "misses": info.get("keyspace_misses", 0),
            "total_keys": redis_client.dbsize(),
            "memory_used": redis_client.info("memory").get("used_memory_human", "N/A"),
        }
    except redis.RedisError as e:
        print(f"Redis stats error: {e}")
        return {"error": str(e)}


def clear_all_cache() -> bool:
    """
    Clear all cache entries (use with caution).

    Returns:
        True if successful, False otherwise
    """
    try:
        redis_client.flushdb()
        return True
    except redis.RedisError as e:
        print(f"Redis flush error: {e}")
        return False


# Health check
def check_redis_health() -> bool:
    """
    Check if Redis connection is healthy.

    Returns:
        True if Redis is reachable, False otherwise
    """
    try:
        return redis_client.ping()
    except redis.RedisError:
        return False
