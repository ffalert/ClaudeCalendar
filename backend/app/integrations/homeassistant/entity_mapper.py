from __future__ import annotations

from typing import Any

# Maps HA entity domain to a simplified SmartCal device type
DOMAIN_TYPE_MAP: dict[str, str] = {
    "light": "light",
    "switch": "switch",
    "fan": "fan",
    "climate": "thermostat",
    "lock": "lock",
    "cover": "cover",
    "media_player": "media",
    "sensor": "sensor",
    "binary_sensor": "sensor",
    "camera": "camera",
    "vacuum": "vacuum",
    "scene": "scene",
    "automation": "automation",
}

# Domains whose entities we expose by default
DEFAULT_DOMAINS = {"light", "switch", "fan", "climate", "lock", "cover", "media_player", "scene"}


def entity_domain(entity_id: str) -> str:
    return entity_id.split(".")[0]


def entity_name(state: dict[str, Any]) -> str:
    return (
        state.get("attributes", {}).get("friendly_name")
        or state.get("entity_id", "unknown")
    )


def map_entity(state: dict[str, Any]) -> dict[str, Any]:
    eid = state.get("entity_id", "")
    domain = entity_domain(eid)
    attrs = state.get("attributes", {})

    return {
        "entity_id": eid,
        "domain": domain,
        "device_type": DOMAIN_TYPE_MAP.get(domain, "other"),
        "name": entity_name(state),
        "state": state.get("state"),
        "icon": attrs.get("icon"),
        "supported_features": attrs.get("supported_features", 0),
        "attributes": attrs,
    }


def filter_and_map_entities(
    states: list[dict[str, Any]],
    domains: set[str] | None = None,
) -> list[dict[str, Any]]:
    allowed = domains or DEFAULT_DOMAINS
    return [
        map_entity(s)
        for s in states
        if entity_domain(s.get("entity_id", "")) in allowed
    ]


def group_by_area(
    entities: list[dict[str, Any]],
) -> dict[str, list[dict[str, Any]]]:
    groups: dict[str, list[dict[str, Any]]] = {}
    for entity in entities:
        area = entity.get("attributes", {}).get("area_id", "unassigned")
        groups.setdefault(area, []).append(entity)
    return groups
