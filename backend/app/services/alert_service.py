from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import structlog

from app.core.exceptions import NotFoundError
from app.db.repositories.alert_repo import AlertRepository
from app.models.alert import AlertRuleCreate, AlertRuleUpdate
from app.services.notification_service import NotificationService

logger = structlog.get_logger()


class AlertService:
    def __init__(self) -> None:
        self._repo = AlertRepository()
        self._notification_service = NotificationService()

    # ── CRUD ──────────────────────────────────────────────────

    async def list_rules(self, active_only: bool = False) -> list[dict]:
        return await self._repo.list_rules(active_only=active_only)

    async def get_rule(self, rule_id: str) -> dict:
        rule = await self._repo.get_rule(rule_id)
        if not rule:
            raise NotFoundError(f"Alert rule {rule_id} not found")
        return rule

    async def create_rule(self, data: AlertRuleCreate) -> dict:
        rule = await self._repo.create_rule(data.model_dump())
        logger.info("alert_rule_created", rule_id=rule["id"], name=data.name)
        return rule

    async def update_rule(self, rule_id: str, data: AlertRuleUpdate) -> dict:
        await self.get_rule(rule_id)
        update_data = data.model_dump(exclude_unset=True)
        if not update_data:
            return await self.get_rule(rule_id)
        rule = await self._repo.update_rule(rule_id, update_data)
        logger.info("alert_rule_updated", rule_id=rule_id)
        return rule

    async def delete_rule(self, rule_id: str) -> None:
        await self.get_rule(rule_id)
        await self._repo.delete_rule(rule_id)
        logger.info("alert_rule_deleted", rule_id=rule_id)

    async def list_history(self, rule_id: str) -> list[dict]:
        await self.get_rule(rule_id)
        return await self._repo.list_history_by_rule(rule_id)

    # ── Evaluation ────────────────────────────────────────────

    async def evaluate_rule(self, rule: dict, context: dict[str, Any]) -> bool:
        condition_type = rule.get("condition_type", "")
        config = rule.get("condition_config", {})

        try:
            if condition_type == "weather_temp_above":
                return self._eval_numeric_above(context, config)
            elif condition_type == "weather_temp_below":
                return self._eval_numeric_below(context, config)
            elif condition_type == "ha_state_equals":
                return self._eval_state_equals(context, config)
            elif condition_type == "ha_state_not_equals":
                return not self._eval_state_equals(context, config)
            elif condition_type == "calendar_event_soon":
                return self._eval_event_soon(context, config)
            elif condition_type == "time_of_day":
                return self._eval_time_of_day(config)
            else:
                logger.warning("alert_unknown_condition", condition_type=condition_type)
                return False
        except Exception:
            logger.exception("alert_eval_error", rule_id=rule.get("id"), condition_type=condition_type)
            return False

    def _eval_numeric_above(self, context: dict, config: dict) -> bool:
        field = config.get("field", "temp")
        threshold = float(config.get("threshold", 0))
        value = context.get(field)
        return value is not None and float(value) > threshold

    def _eval_numeric_below(self, context: dict, config: dict) -> bool:
        field = config.get("field", "temp")
        threshold = float(config.get("threshold", 0))
        value = context.get(field)
        return value is not None and float(value) < threshold

    def _eval_state_equals(self, context: dict, config: dict) -> bool:
        entity_id = config.get("entity_id", "")
        expected = config.get("state", "")
        states = context.get("ha_states", {})
        actual = states.get(entity_id, {}).get("state")
        return actual is not None and str(actual) == str(expected)

    def _eval_event_soon(self, context: dict, config: dict) -> bool:
        minutes = int(config.get("minutes", 15))
        events = context.get("upcoming_events", [])
        now = datetime.now(timezone.utc)
        for event in events:
            start_str = event.get("start_time", "")
            try:
                start = datetime.fromisoformat(start_str)
                diff = (start - now).total_seconds() / 60
                if 0 < diff <= minutes:
                    return True
            except (ValueError, TypeError):
                continue
        return False

    def _eval_time_of_day(self, config: dict) -> bool:
        after = config.get("after", "00:00")
        before = config.get("before", "23:59")
        now_str = datetime.now().strftime("%H:%M")
        return after <= now_str <= before

    # ── Trigger ───────────────────────────────────────────────

    async def trigger_rule(
        self, rule: dict, condition_snapshot: dict[str, Any] | None = None
    ) -> None:
        rule_id = rule["id"]
        channels = rule.get("notification_channels", ["screen"])

        # Check cooldown
        last_triggered = rule.get("last_triggered_at")
        if last_triggered:
            try:
                last_dt = datetime.fromisoformat(last_triggered)
                cooldown = rule.get("cooldown_minutes", 60)
                elapsed = (datetime.now(timezone.utc) - last_dt).total_seconds() / 60
                if elapsed < cooldown:
                    logger.debug("alert_cooldown", rule_id=rule_id, remaining=cooldown - elapsed)
                    return
            except (ValueError, TypeError):
                pass

        # Record history
        await self._repo.create_history({
            "alert_rule_id": rule_id,
            "condition_snapshot": condition_snapshot,
            "notification_sent": True,
            "notification_channels_used": channels,
        })

        # Update last_triggered_at
        await self._repo.update_rule(rule_id, {
            "last_triggered_at": datetime.now(timezone.utc).isoformat(),
        })

        # Send notification
        await self._notification_service.create(
            type="alert",
            title=f"Alert: {rule['name']}",
            message=rule.get("description") or f"Alert condition met for {rule['name']}",
            source="alert_service",
            source_id=rule_id,
            channels=channels,
        )

        # Send Discord alert embed if discord channel is present
        if "discord" in channels:
            from app.integrations.discord.webhook import send_alert

            await send_alert(
                alert_name=rule["name"],
                condition_snapshot=condition_snapshot,
                channels_used=channels,
            )

        logger.info("alert_triggered", rule_id=rule_id, channels=channels)
