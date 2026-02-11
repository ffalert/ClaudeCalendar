from __future__ import annotations

from typing import Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Supabase
    supabase_url: str = "http://localhost:54321"
    supabase_anon_key: str = ""
    supabase_service_key: str = ""

    # Google OAuth
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:3000/auth/callback"

    # Anthropic
    anthropic_api_key: str = ""

    # Home Assistant
    ha_url: Optional[str] = None
    ha_token: Optional[str] = None

    # Discord
    discord_webhook_url: Optional[str] = None

    # Weather
    openweather_api_key: Optional[str] = None

    # Voice models
    whisper_model_path: str = "../voice_models/whisper"
    piper_model_path: str = "../voice_models/piper"
    wake_word_model_path: str = "../voice_models/wake_word"

    # Server
    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: str = "http://localhost:3000"
    log_level: str = "INFO"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
