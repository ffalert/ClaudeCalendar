from __future__ import annotations

import abc
import time
from enum import StrEnum
from typing import Any

import structlog

logger = structlog.get_logger()


class AgentStatus(StrEnum):
    IDLE = "idle"
    INITIALIZING = "initializing"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class BaseAgent(abc.ABC):
    """Base class for all SmartCal agents.

    Provides lifecycle hooks, structured logging, and context management.
    Subclasses must implement ``execute`` with their core logic.
    """

    def __init__(
        self,
        agent_id: str,
        slug: str,
        name: str,
        *,
        system_prompt: str = "",
        config: dict[str, Any] | None = None,
    ) -> None:
        self.agent_id = agent_id
        self.slug = slug
        self.name = name
        self.system_prompt = system_prompt
        self.config = config or {}
        self._status = AgentStatus.IDLE
        self._start_time: float | None = None
        self._tokens_used = 0
        self._log = logger.bind(agent_id=agent_id, agent_slug=slug)

    # ------------------------------------------------------------------
    # Lifecycle hooks – override in subclasses as needed
    # ------------------------------------------------------------------

    async def on_start(self, input_data: dict[str, Any]) -> None:
        """Called before execute(). Use for setup, context loading, etc."""

    async def on_complete(self, output_data: dict[str, Any]) -> None:
        """Called after successful execute()."""

    async def on_error(self, error: Exception) -> None:
        """Called when execute() raises an exception."""

    async def on_cancel(self) -> None:
        """Called when the run is cancelled externally."""

    # ------------------------------------------------------------------
    # Core execution
    # ------------------------------------------------------------------

    @abc.abstractmethod
    async def execute(self, input_data: dict[str, Any]) -> dict[str, Any]:
        """Run the agent's main logic.

        Args:
            input_data: trigger-specific input payload.

        Returns:
            Output data dict to be stored on the agent run.
        """

    async def run(self, input_data: dict[str, Any] | None = None) -> dict[str, Any]:
        """Full lifecycle wrapper around execute().

        Returns the output dict on success; raises on failure.
        """
        input_data = input_data or {}
        self._status = AgentStatus.INITIALIZING
        self._start_time = time.perf_counter()
        self._log.info("agent_starting", input_keys=list(input_data.keys()))

        try:
            await self.on_start(input_data)
            self._status = AgentStatus.RUNNING

            output_data = await self.execute(input_data)

            self._status = AgentStatus.COMPLETED
            elapsed_ms = (time.perf_counter() - self._start_time) * 1000
            self._log.info(
                "agent_completed",
                duration_ms=round(elapsed_ms),
                tokens_used=self._tokens_used,
            )

            await self.on_complete(output_data)
            return output_data

        except Exception as exc:
            self._status = AgentStatus.FAILED
            self._log.exception("agent_failed")
            await self.on_error(exc)
            raise

    async def cancel(self) -> None:
        """Request cancellation of a running agent."""
        self._status = AgentStatus.CANCELLED
        self._log.info("agent_cancelled")
        await self.on_cancel()

    # ------------------------------------------------------------------
    # Properties
    # ------------------------------------------------------------------

    @property
    def status(self) -> AgentStatus:
        return self._status

    @property
    def tokens_used(self) -> int:
        return self._tokens_used

    def add_tokens(self, count: int) -> None:
        self._tokens_used += count
