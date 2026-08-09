"""Application configuration via environment variables."""
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "SwasthyaSetu AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./swasthyasetu.db"

    # JWT
    JWT_SECRET_KEY: str = "swasthyasetu-dev-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 480  # 8 hours for field workers

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # Rate limiting
    RATE_LIMIT: str = "60/minute"

    # Gemini AI API
    GEMINI_API_KEY: str = ""  # Set via GEMINI_API_KEY env var or .env file
    VITE_GEMINI_API_KEY: Optional[str] = None

    def get_gemini_api_key(self) -> str:
        """Returns the active Gemini API key from environment."""
        import os
        key = os.getenv("GEMINI_API_KEY") or os.getenv("VITE_GEMINI_API_KEY") or self.GEMINI_API_KEY
        return key.strip() if key else ""

    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"

settings = Settings()

