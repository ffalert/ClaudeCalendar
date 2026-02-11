from __future__ import annotations

import asyncio
from collections import defaultdict
from enum import StrEnum
from typing import Any, Callable, Coroutine


class EventType(StrEnum):
    CALENDAR_UPDATED = "calendar_updated"
    AGENT_STATUS_CHANGED = "agent_status_changed"
    NOTIFICATION_CREATED = "notification_created"
    HA_STATE_CHANGED = "ha_state_changed"
    VOICE_COMMAND = "voice_command"


EventHandler = Callable[[dict[str, Any]], Coroutine[Any, Any, None]]


class EventBus:
    def __init__(self) -> None:
        self._subscribers: dict[EventType, list[EventHandler]] = defaultdict(list)

    def subscribe(self, event_type: EventType, handler: EventHandler) -> None:
        self._subscribers[event_type].append(handler)

    async def publish(self, event_type: EventType, data: dict[str, Any] | None = None) -> None:
        for handler in self._subscribers.get(event_type, []):
            asyncio.create_task(handler(data or {}))


event_bus = EventBus()
