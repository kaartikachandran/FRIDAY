"""Application configuration settings."""

import os
from pathlib import Path
from typing import List
from dotenv import load_dotenv

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

# Automatically load .env file from either backend/.env or project root .env
load_dotenv(dotenv_path=BASE_DIR / ".env")
load_dotenv(dotenv_path=PROJECT_ROOT / ".env")

# Application metadata
APP_NAME = "FRIDAY API"
APP_VERSION = "1.0.0"
APP_DESCRIPTION = "Backend API foundation for FRIDAY — Your Personal AI Technology Companion"

# Server configuration
HOST = os.getenv("FRIDAY_HOST", "127.0.0.1")
PORT = int(os.getenv("FRIDAY_PORT", "8000"))
DEBUG = os.getenv("FRIDAY_DEBUG", "True").lower() in ("true", "1", "yes")

# Database configuration (SQLite local default, Managed PostgreSQL in production)
DEFAULT_DB_PATH = BASE_DIR / "friday.db"
_env_db_url = os.getenv("FRIDAY_DATABASE_URL") or os.getenv("DATABASE_URL")
if _env_db_url:
    # Render provides postgres:// which SQLAlchemy 2.0 requires as postgresql://
    if _env_db_url.startswith("postgres://"):
        _env_db_url = _env_db_url.replace("postgres://", "postgresql://", 1)
    if _env_db_url.startswith("sqlite:///./"):
        _rel_path = _env_db_url.replace("sqlite:///./", "")
        DATABASE_URL = f"sqlite:///{BASE_DIR / _rel_path}"
    else:
        DATABASE_URL = _env_db_url
else:
    DATABASE_URL = f"sqlite:///{DEFAULT_DB_PATH}"

# JWT Authentication Security Settings
JWT_SECRET_KEY = os.getenv(
    "FRIDAY_JWT_SECRET",
    "friday_aurora_blue_stage9_jwt_secret_dev_key_nov2026",
)
JWT_ALGORITHM = os.getenv("FRIDAY_JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("FRIDAY_ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))  # 24 hours

# News Collection Configuration (Stage 10)
# Default interval: 15 minutes (in seconds)
ENABLE_NEWS_SCHEDULER = os.getenv("FRIDAY_ENABLE_SCHEDULER", "True").lower() in ("true", "1", "yes")
NEWS_COLLECTION_INTERVAL_SECONDS = int(os.getenv("FRIDAY_NEWS_COLLECTION_INTERVAL", "900"))
NEWS_MAX_ARTICLES_PER_SOURCE = int(os.getenv("FRIDAY_NEWS_MAX_PER_SOURCE", "25"))
NEWS_HTTP_TIMEOUT_SECONDS = float(os.getenv("FRIDAY_NEWS_TIMEOUT", "10.0"))
NEWS_API_KEY = os.getenv("FRIDAY_NEWS_API_KEY", "")  # Optional API key for external providers

# Stage 11 AI Provider Configuration (Google Gemini default)
AI_PROVIDER = os.getenv("FRIDAY_AI_PROVIDER", "gemini")
AI_GEMINI_API_KEY = os.getenv("FRIDAY_GEMINI_API_KEY", "")
AI_GEMINI_MODEL = os.getenv("FRIDAY_GEMINI_MODEL", "gemini-2.5-flash")
AI_HTTP_TIMEOUT_SECONDS = float(os.getenv("FRIDAY_AI_TIMEOUT", "20.0"))
AI_TEMPERATURE = float(os.getenv("FRIDAY_AI_TEMPERATURE", "0.4"))
AI_MAX_OUTPUT_TOKENS = int(os.getenv("FRIDAY_AI_MAX_TOKENS", "1024"))

# Stage 11 Voice & TTS Configuration (Default: Original Male AI Voice)
TTS_PROVIDER = os.getenv("FRIDAY_TTS_PROVIDER", "browser")  # "browser" or "elevenlabs"
TTS_DEFAULT_GENDER = os.getenv("FRIDAY_TTS_GENDER", "male")
TTS_DEFAULT_VOICE_NAME = os.getenv("FRIDAY_TTS_VOICE_NAME", "FRIDAY Natural Male (Guy / David / George)")
TTS_DEFAULT_VOICE_ID = os.getenv("FRIDAY_TTS_VOICE_ID", "male-neural-en")
TTS_SPEAKING_RATE = float(os.getenv("FRIDAY_TTS_SPEAKING_RATE", "1.0"))
TTS_ELEVENLABS_API_KEY = os.getenv("FRIDAY_ELEVENLABS_API_KEY", "")

# CORS allowed origins (supports local web servers and direct file/null origin)
CORS_ORIGINS: List[str] = [
    "http://127.0.0.1:8000",
    "http://localhost:8000",
    "http://127.0.0.1:5500",  # VS Code Live Server default
    "http://localhost:5500",
    "http://127.0.0.1:3000",  # Node serve / local dev server
    "http://localhost:3000",
    "http://127.0.0.1:8080",
    "http://localhost:8080",
    "null",                   # Direct browser local file:// origin
]

# Allow additional origins from environment variable if provided (comma-separated)
EXTRA_ORIGINS = os.getenv("FRIDAY_CORS_ORIGINS")
if EXTRA_ORIGINS:
    CORS_ORIGINS.extend([origin.strip() for origin in EXTRA_ORIGINS.split(",") if origin.strip()])
