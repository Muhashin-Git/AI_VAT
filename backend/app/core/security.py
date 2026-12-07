import base64
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt

from app.core.config import get_settings


def hash_password(raw_password: str, iterations: int = 870000) -> bytes:
    """Hash password in Django-compatible pbkdf2_sha256 format stored as UTF-8 bytes."""
    salt = secrets.token_hex(12)
    dk = hashlib.pbkdf2_hmac("sha256", raw_password.encode("utf-8"), salt.encode("utf-8"), iterations)
    encoded = base64.b64encode(dk).decode("ascii").strip()
    return f"pbkdf2_sha256${iterations}${salt}${encoded}".encode("utf-8")


def _verify_pbkdf2_sha256(raw_password: str, encoded_hash: str) -> bool:
    try:
        algorithm, iter_str, salt, expected_b64 = encoded_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        dk = hashlib.pbkdf2_hmac("sha256", raw_password.encode("utf-8"), salt.encode("utf-8"), iterations)
        actual_b64 = base64.b64encode(dk).decode("ascii").strip()
        return hmac.compare_digest(actual_b64, expected_b64)
    except (ValueError, TypeError):
        return False


def verify_security_word(raw_password: str, stored_word: bytes | memoryview | None) -> bool:
    """
    Verify raw_password against the BYTEA security_word column in hr_employee.
    Supports:
      1. Django PBKDF2-SHA256 hashes stored as UTF-8 bytes (pbkdf2_sha256$...)
      2. Plain UTF-8 bytes stored directly in PostgreSQL
      3. Raw SHA-256 digest bytes (32 bytes)
    """
    if not stored_word or raw_password is None:
        return False

    stored_bytes = bytes(stored_word)
    try:
        stored_text = stored_bytes.decode("utf-8")
    except UnicodeDecodeError:
        stored_text = None

    if stored_text and stored_text.startswith("pbkdf2_sha256$"):
        return _verify_pbkdf2_sha256(raw_password, stored_text)

    if hmac.compare_digest(stored_bytes, raw_password.encode("utf-8")):
        return True

    sha256_digest = hashlib.sha256(raw_password.encode("utf-8")).digest()
    if len(stored_bytes) == len(sha256_digest) and hmac.compare_digest(stored_bytes, sha256_digest):
        return True

    return False


def create_access_token(payload: dict[str, Any], expires_minutes: int | None = None) -> str:
    settings = get_settings()
    expire_delta = timedelta(minutes=expires_minutes or settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {
        **payload,
        "exp": datetime.now(timezone.utc) + expire_delta,
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any] | None:
    settings = get_settings()
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except jwt.PyJWTError:
        return None
