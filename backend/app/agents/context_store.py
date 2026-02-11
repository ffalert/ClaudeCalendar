from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import structlog

logger = structlog.get_logger()

_CONTEXT_DIR = Path(__file__).parent.parent.parent / "data" / "agent_context"


class ContextStore:
    """Persistent key-value context store for agents.

    Uses file-based JSON storage as a fallback when the database is
    unavailable. Each agent gets a subdirectory; each context key is a
    JSON file.

    When a DB repository is available (injected via ``set_repository``),
    reads/writes go to Supabase instead, with the file store acting as
    a write-through cache.
    """

    def __init__(self, base_dir: Path | None = None) -> None:
        self._base_dir = base_dir or _CONTEXT_DIR
        self._repo: Any | None = None  # Optional AgentRepository

    def set_repository(self, repo: Any) -> None:
        """Inject an AgentRepository for DB-backed storage."""
        self._repo = repo
        logger.info("context_store_using_db")

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def get(
        self, agent_id: str, key: str, *, default: Any = None
    ) -> Any:
        """Retrieve a context value."""
        # Try DB first
        if self._repo:
            try:
                row = await self._repo.get_context(agent_id, key)
                if row:
                    expires = row.get("expires_at")
                    if expires and _is_expired(expires):
                        await self._repo.delete_context(agent_id, key)
                        return default
                    return row.get("context_value", default)
            except Exception:
                logger.warning("context_db_read_error", agent_id=agent_id, key=key)

        # File fallback
        return self._file_get(agent_id, key, default)

    async def set(
        self,
        agent_id: str,
        key: str,
        value: Any,
        *,
        expires_at: datetime | None = None,
    ) -> None:
        """Store a context value."""
        # Write to DB
        if self._repo:
            try:
                data = {
                    "agent_definition_id": agent_id,
                    "context_key": key,
                    "context_value": value,
                }
                if expires_at:
                    data["expires_at"] = expires_at.isoformat()
                await self._repo.upsert_context(data)
            except Exception:
                logger.warning("context_db_write_error", agent_id=agent_id, key=key)

        # Always write through to file cache
        self._file_set(agent_id, key, value, expires_at)

    async def delete(self, agent_id: str, key: str) -> None:
        """Remove a context key."""
        if self._repo:
            try:
                await self._repo.delete_context(agent_id, key)
            except Exception:
                logger.warning("context_db_delete_error", agent_id=agent_id, key=key)

        self._file_delete(agent_id, key)

    async def list_keys(self, agent_id: str) -> list[str]:
        """List all context keys for an agent."""
        if self._repo:
            try:
                rows = await self._repo.list_context_by_agent(agent_id)
                return [r["context_key"] for r in rows]
            except Exception:
                logger.warning("context_db_list_error", agent_id=agent_id)

        return self._file_list_keys(agent_id)

    # ------------------------------------------------------------------
    # File-based storage
    # ------------------------------------------------------------------

    def _agent_dir(self, agent_id: str) -> Path:
        safe_id = agent_id.replace("/", "_").replace("..", "_")
        return self._base_dir / safe_id

    def _key_path(self, agent_id: str, key: str) -> Path:
        safe_key = key.replace("/", "_").replace("..", "_")
        return self._agent_dir(agent_id) / f"{safe_key}.json"

    def _file_get(self, agent_id: str, key: str, default: Any) -> Any:
        path = self._key_path(agent_id, key)
        if not path.exists():
            return default
        try:
            data = json.loads(path.read_text())
            expires = data.get("expires_at")
            if expires and _is_expired(expires):
                path.unlink(missing_ok=True)
                return default
            return data.get("value", default)
        except (json.JSONDecodeError, OSError):
            return default

    def _file_set(
        self,
        agent_id: str,
        key: str,
        value: Any,
        expires_at: datetime | None,
    ) -> None:
        path = self._key_path(agent_id, key)
        path.parent.mkdir(parents=True, exist_ok=True)
        data: dict[str, Any] = {"value": value, "updated_at": time.time()}
        if expires_at:
            data["expires_at"] = expires_at.isoformat()
        try:
            path.write_text(json.dumps(data, default=str))
        except OSError:
            logger.warning("context_file_write_error", path=str(path))

    def _file_delete(self, agent_id: str, key: str) -> None:
        path = self._key_path(agent_id, key)
        path.unlink(missing_ok=True)

    def _file_list_keys(self, agent_id: str) -> list[str]:
        agent_dir = self._agent_dir(agent_id)
        if not agent_dir.is_dir():
            return []
        return sorted(p.stem for p in agent_dir.glob("*.json"))


def _is_expired(expires_at: str) -> bool:
    """Check if an ISO timestamp is in the past."""
    try:
        dt = datetime.fromisoformat(expires_at)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt < datetime.now(timezone.utc)
    except (ValueError, TypeError):
        return False


# Module-level singleton
context_store = ContextStore()
