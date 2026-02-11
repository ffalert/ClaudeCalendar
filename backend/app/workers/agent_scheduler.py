from __future__ import annotations

import asyncio
from datetime import datetime, timezone

import structlog

from app.db.repositories.scheduler_repo import SchedulerRepository
from app.models.agent import AgentRunCreate
from app.services.agent_service import AgentService

logger = structlog.get_logger()


class AgentSchedulerWorker:
    """Polls scheduled_jobs table and spawns agents when their cron time arrives.

    Every check_interval seconds, looks for active jobs whose next_run_at
    has passed and triggers them.
    """

    def __init__(self, check_interval: int = 30) -> None:
        self._scheduler_repo = SchedulerRepository()
        self._agent_service = AgentService()
        self._check_interval = check_interval
        self._running = False

    async def start(self) -> None:
        self._running = True
        logger.info("agent_scheduler_started", interval=self._check_interval)

        while self._running:
            try:
                await self._check_and_run()
            except Exception:
                logger.exception("agent_scheduler_check_failed")

            await asyncio.sleep(self._check_interval)

    async def stop(self) -> None:
        self._running = False
        logger.info("agent_scheduler_stopped")

    async def _check_and_run(self) -> None:
        jobs = await self._scheduler_repo.get_active_jobs()
        now = datetime.now(timezone.utc)

        for job in jobs:
            next_run = job.get("next_run_at")
            if not next_run:
                continue

            if isinstance(next_run, str):
                try:
                    next_run_dt = datetime.fromisoformat(
                        next_run.replace("Z", "+00:00")
                    )
                except ValueError:
                    continue
            else:
                next_run_dt = next_run

            if next_run_dt > now:
                continue

            agent_def_id = job.get("agent_definition_id")
            if not agent_def_id:
                continue

            logger.info(
                "scheduled_job_triggering",
                job_id=job["id"],
                job_name=job["name"],
            )

            try:
                run_data = AgentRunCreate(
                    agent_definition_id=agent_def_id,
                    trigger_type="scheduled",
                    input_data=job.get("config", {}),
                )
                await self._agent_service.spawn_agent(run_data)

                next_run_str = self._compute_next_run(job["cron_expression"])
                await self._scheduler_repo.update_last_run(
                    job["id"], next_run_at=next_run_str
                )

                logger.info(
                    "scheduled_job_triggered",
                    job_id=job["id"],
                    next_run=next_run_str,
                )
            except Exception:
                logger.exception(
                    "scheduled_job_trigger_failed", job_id=job["id"]
                )

    def _compute_next_run(self, cron_expression: str) -> str:
        """Compute next run time from a cron expression.

        Uses croniter if available, otherwise falls back to +24h.
        """
        try:
            from croniter import croniter

            base = datetime.now(timezone.utc)
            cron = croniter(cron_expression, base)
            next_dt = cron.get_next(datetime)
            return next_dt.isoformat()
        except ImportError:
            from datetime import timedelta

            return (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
