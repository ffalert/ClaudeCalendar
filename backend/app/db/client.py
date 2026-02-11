from __future__ import annotations

from supabase import Client, create_client

from app.config import settings

_client: Client | None = None


def get_supabase() -> Client:
    """Return the shared Supabase client, creating it on first use.

    Defers client creation until the first actual call so that module-level
    imports don't crash when credentials are missing (e.g. during testing
    or static analysis).
    """
    global _client
    if _client is None:
        if not settings.supabase_service_key:
            raise RuntimeError(
                "supabase_service_key is not set. "
                "Configure SUPABASE_SERVICE_KEY in your .env file."
            )
        _client = create_client(settings.supabase_url, settings.supabase_service_key)
    return _client
