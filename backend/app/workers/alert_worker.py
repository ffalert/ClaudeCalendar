from __future__ import annotations

import asyncio
from typing import Any

import structlog

from app.services.alert_service import AlertService

logger = structlog.get_logger()


class AlertWorker:
    def __init__(self, interval_seconds: int = 30) -> None:
        self._interval = interval_seconds
        self._service = AlertService()
        self._running = False
        self._task: asyncio.Task | None = None

    async def start(self) -> None:
        if self._running:
            return
        self._running = True
        self._task = asyncio.create_task(self._run_loop())
        logger.info("alert_worker_started", interval=self._interval)

    async def stop(self) -> None:
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
        logger.info("alert_worker_stopped")

    async def _run_loop(self) -> None:
        while self._running:
            try:
                await self._evaluate_all()
            except Exception:
                logger.exception("alert_worker_cycle_error")
            await asyncio.sleep(self._interval)

    async def _evaluate_all(self) -> None:
        rules = await self._service.list_rules(active_only=True)
        if not rules:
            return

        context = await self._build_context(rules)

        for rule in rules:
            triggered = await self._service.evaluate_rule(rule, context)
            if triggered:
                snapshot = self._build_snapshot(rule, context)
                await self._service.trigger_rule(rule, condition_snapshot=snapshot)

    async def _build_context(self, rules: list[dict]) -> dict[str, Any]:
        context: dict[str, Any] = {}

        condition_types = {r.get("condition_type", "") for r in rules}

        # Gather weather data if any rule needs it
        if condition_types & {"weather_temp_above", "weather_temp_below"}:
            try:
                from app.services.weather_service import WeatherService

                weather_svc = WeatherService()
                weather = await weather_svc.get_current_weather()
                if weather:
                    context["temp"] = weather.get("temp")
                    context["humidity"] = weather.get("humidity")
                    context["weather"] = weather
            except Exception:
                logger.warning("alert_worker_weather_failed")

        # Gather HA states if any rule needs them
        if condition_types & {"ha_state_equals", "ha_state_not_equals"}:
            try:
                from app.integrations.homeassistant.client import HomeAssistantClient

                ha = HomeAssistantClient()
                if await ha.check_connection():
                    states = await ha.get_states()
                    context["ha_states"] = {
                        s["entity_id"]: s for s in states
                    }
            except Exception:
                logger.warning("alert_worker_ha_failed")

        # Gather upcoming events if any rule needs them
        if "calendar_event_soon" in condition_types:
            try:
                from datetime import datetime, timedelta, timezone

                from app.db.repositories.event_repo import EventRepository

                event_repo = EventRepository()
                now = datetime.now(timezone.utc)
                end = now + timedelta(hours=1)
                events = await event_repo.list_by_date_range(
                    now.isoformat(), end.isoformat()
                )
                context["upcoming_events"] = events
            except Exception:
                logger.warning("alert_worker_events_failed")

        return context

    def _build_snapshot(self, rule: dict, context: dict[str, Any]) -> dict[str, Any]:
        condition_type = rule.get("condition_type", "")
        config = rule.get("condition_config", {})
        snapshot: dict[str, Any] = {"condition_type": condition_type}

        if condition_type in ("weather_temp_above", "weather_temp_below"):
            snapshot["current_temp"] = context.get("temp")
            snapshot["threshold"] = config.get("threshold")
        elif condition_type in ("ha_state_equals", "ha_state_not_equals"):
            entity_id = config.get("entity_id", "")
            ha_states = context.get("ha_states", {})
            snapshot["entity_id"] = entity_id
            snapshot["current_state"] = ha_states.get(entity_id, {}).get("state")
            snapshot["expected_state"] = config.get("state")
        elif condition_type == "calendar_event_soon":
            snapshot["upcoming_count"] = len(context.get("upcoming_events", []))

        return snapshot
