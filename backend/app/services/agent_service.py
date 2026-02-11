from __future__ import annotations

import asyncio
from datetime import datetime, timezone

import structlog

from app.agents.registry import registry
from app.agents.runners.session_manager import session_manager
from app.core.events import EventType, event_bus
from app.core.exceptions import NotFoundError, ValidationError
from app.db.repositories.agent_repo import AgentRepository
from app.models.agent import AgentRunCreate

logger = structlog.get_logger()


class AgentService:
    def __init__(self) -> None:
        self._repo = AgentRepository()

    # --- Definitions ---

    async def list_definitions(self, active_only: bool = False) -> list[dict]:
        return await self._repo.list_definitions(active_only=active_only)

    async def get_definition(self, definition_id: str) -> dict:
        defn = await self._repo.get_definition(definition_id)
        if not defn:
            raise NotFoundError(f"Agent definition {definition_id} not found")
        return defn

    async def get_definition_by_slug(self, slug: str) -> dict | None:
        return await self._repo.get_definition_by_slug(slug)

    # --- Runs ---

    async def list_runs(
        self, definition_id: str | None = None, status: str | None = None
    ) -> list[dict]:
        return await self._repo.list_runs(definition_id=definition_id, status=status)

    async def get_run(self, run_id: str) -> dict:
        run = await self._repo.get_run(run_id)
        if not run:
            raise NotFoundError(f"Agent run {run_id} not found")
        return run

    async def spawn_agent(self, data: AgentRunCreate) -> dict:
        definition = await self.get_definition(data.agent_definition_id)
        slug = definition["slug"]

        # Create DB run record
        run = await self._repo.create_run({
            "agent_definition_id": data.agent_definition_id,
            "trigger_type": data.trigger_type,
            "input_data": data.input_data or {},
            "status": "pending",
        })
        run_id = run["id"]

        # Create agent instance via registry
        agent = registry.create(slug, agent_id=run_id, config=definition.get("config"))

        # Mark as running
        await self._repo.update_run(run_id, {
            "status": "running",
            "started_at": datetime.now(timezone.utc).isoformat(),
            "session_id": run_id,
        })

        await event_bus.publish(
            EventType.AGENT_STATUS_CHANGED,
            {"run_id": run_id, "status": "running", "slug": slug},
        )

        # Start session (runs in background)
        session = await session_manager.start_session(
            session_id=run_id,
            agent=agent,
            input_data=data.input_data or {},
        )

        # Schedule completion callback
        async def _on_done() -> None:
            while session.state in ("pending", "running"):
                await asyncio.sleep(0.5)

            if session.state == "completed":
                await self._repo.update_run(run_id, {
                    "status": "completed",
                    "completed_at": datetime.now(timezone.utc).isoformat(),
                    "output_data": session.result or {},
                    "tokens_used": agent.tokens_used,
                })
            elif session.state == "failed":
                await self._repo.update_run(run_id, {
                    "status": "failed",
                    "completed_at": datetime.now(timezone.utc).isoformat(),
                    "error_message": session.error or "Unknown error",
                })
            elif session.state == "cancelled":
                await self._repo.update_run(run_id, {
                    "status": "cancelled",
                    "completed_at": datetime.now(timezone.utc).isoformat(),
                })

            await event_bus.publish(
                EventType.AGENT_STATUS_CHANGED,
                {"run_id": run_id, "status": session.state, "slug": slug},
            )

        asyncio.create_task(_on_done())

        return await self._repo.get_run(run_id)

    async def cancel_run(self, run_id: str) -> dict:
        run = await self.get_run(run_id)
        if run["status"] not in ("pending", "running"):
            raise ValidationError(f"Cannot cancel run in state: {run['status']}")

        cancelled = await session_manager.cancel_session(run_id)
        if not cancelled:
            await self._repo.update_run(run_id, {
                "status": "cancelled",
                "completed_at": datetime.now(timezone.utc).isoformat(),
            })

        return await self._repo.get_run(run_id)

    # --- Logs ---

    async def get_run_logs(self, run_id: str) -> list[dict]:
        await self.get_run(run_id)
        return await self._repo.list_logs_by_run(run_id)

    async def create_log(self, data: dict) -> dict:
        return await self._repo.create_log(data)

    # --- Sessions ---

    def list_sessions(self) -> list[dict]:
        return session_manager.list_sessions()
