from __future__ import annotations

import asyncio
import time
from collections.abc import AsyncIterator
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any

import structlog

from app.agents.base import BaseAgent

logger = structlog.get_logger()


class SessionState(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


@dataclass
class AgentSession:
    """Tracks a single agent run with streaming output."""

    session_id: str
    agent: BaseAgent
    state: SessionState = SessionState.PENDING
    started_at: float | None = None
    completed_at: float | None = None
    output_lines: list[str] = field(default_factory=list)
    result: dict[str, Any] | None = None
    error: str | None = None
    _subscribers: list[asyncio.Queue[str | None]] = field(default_factory=list)

    def add_output(self, line: str) -> None:
        """Append a line and notify all subscribers."""
        self.output_lines.append(line)
        for queue in self._subscribers:
            queue.put_nowait(line)

    def subscribe(self) -> asyncio.Queue[str | None]:
        """Create a new subscriber queue for streaming output."""
        queue: asyncio.Queue[str | None] = asyncio.Queue()
        # Replay existing output
        for line in self.output_lines:
            queue.put_nowait(line)
        self._subscribers.append(queue)
        return queue

    def unsubscribe(self, queue: asyncio.Queue[str | None]) -> None:
        """Remove a subscriber queue."""
        try:
            self._subscribers.remove(queue)
        except ValueError:
            pass

    def close(self) -> None:
        """Signal all subscribers that the stream is done."""
        for queue in self._subscribers:
            queue.put_nowait(None)


class SessionManager:
    """Manages concurrent agent sessions with output multiplexing."""

    def __init__(self, max_concurrent: int = 5) -> None:
        self._sessions: dict[str, AgentSession] = {}
        self._semaphore = asyncio.Semaphore(max_concurrent)
        self._tasks: dict[str, asyncio.Task] = {}

    async def start_session(
        self,
        session_id: str,
        agent: BaseAgent,
        input_data: dict[str, Any] | None = None,
    ) -> AgentSession:
        """Launch an agent in a tracked session.

        Returns the session immediately; the agent runs in the background.
        """
        session = AgentSession(session_id=session_id, agent=agent)
        self._sessions[session_id] = session

        task = asyncio.create_task(
            self._run_session(session, input_data or {})
        )
        self._tasks[session_id] = task

        logger.info("session_started", session_id=session_id, agent=agent.slug)
        return session

    async def _run_session(
        self, session: AgentSession, input_data: dict[str, Any]
    ) -> None:
        """Execute the agent within the concurrency semaphore."""
        async with self._semaphore:
            session.state = SessionState.RUNNING
            session.started_at = time.perf_counter()

            try:
                result = await session.agent.run(input_data)
                session.state = SessionState.COMPLETED
                session.result = result

                # Push final response into stream
                response = result.get("response", "")
                if response:
                    session.add_output(response)

            except asyncio.CancelledError:
                session.state = SessionState.CANCELLED
                session.error = "Cancelled"
            except Exception as exc:
                session.state = SessionState.FAILED
                session.error = str(exc)
                logger.exception(
                    "session_failed", session_id=session.session_id
                )
            finally:
                session.completed_at = time.perf_counter()
                session.close()

    async def cancel_session(self, session_id: str) -> bool:
        """Cancel a running session."""
        task = self._tasks.get(session_id)
        session = self._sessions.get(session_id)
        if not task or not session:
            return False

        if not task.done():
            await session.agent.cancel()
            task.cancel()
            logger.info("session_cancelled", session_id=session_id)
            return True
        return False

    def get_session(self, session_id: str) -> AgentSession | None:
        return self._sessions.get(session_id)

    def list_sessions(self) -> list[dict[str, Any]]:
        """Return summary info for all tracked sessions."""
        summaries = []
        for sid, session in self._sessions.items():
            elapsed = None
            if session.started_at:
                end = session.completed_at or time.perf_counter()
                elapsed = round((end - session.started_at) * 1000)
            summaries.append({
                "session_id": sid,
                "agent_slug": session.agent.slug,
                "state": session.state,
                "elapsed_ms": elapsed,
                "output_lines": len(session.output_lines),
            })
        return summaries

    async def stream_output(self, session_id: str) -> AsyncIterator[str]:
        """Async generator that yields output lines as they arrive."""
        session = self._sessions.get(session_id)
        if session is None:
            return

        queue = session.subscribe()
        try:
            while True:
                line = await queue.get()
                if line is None:
                    break
                yield line
        finally:
            session.unsubscribe(queue)

    async def shutdown(self) -> None:
        """Cancel all active sessions."""
        for session_id in list(self._tasks.keys()):
            await self.cancel_session(session_id)
        self._sessions.clear()
        self._tasks.clear()


# Module-level singleton
session_manager = SessionManager()
