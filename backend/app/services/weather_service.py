from __future__ import annotations

from typing import Any

import structlog

from app.db.repositories.settings_repo import SettingsRepository
from app.integrations.weather.client import WeatherClient

logger = structlog.get_logger()


class WeatherService:
    def __init__(self) -> None:
        self._client = WeatherClient()
        self._settings_repo = SettingsRepository()

    async def _get_location(self) -> tuple[float, float] | None:
        setting = await self._settings_repo.get_by_key("weather_location")
        if setting and setting.get("value"):
            loc = setting["value"]
            if isinstance(loc, dict) and "lat" in loc and "lon" in loc:
                return float(loc["lat"]), float(loc["lon"])
        return None

    async def get_current_weather(self) -> dict[str, Any] | None:
        location = await self._get_location()
        if not location:
            logger.debug("weather_no_location_configured")
            return None

        lat, lon = location
        raw = await self._client.current(lat, lon)
        return self._parse_current(raw)

    async def get_forecast(self, days: int = 5) -> list[dict[str, Any]]:
        location = await self._get_location()
        if not location:
            return []

        lat, lon = location
        raw = await self._client.forecast(lat, lon, days=days)
        return self._parse_forecast(raw)

    async def get_weather_by_city(self, city: str) -> dict[str, Any]:
        raw = await self._client.current_by_city(city)
        return self._parse_current(raw)

    def _parse_current(self, raw: dict[str, Any]) -> dict[str, Any]:
        main = raw.get("main", {})
        weather = raw.get("weather", [{}])[0] if raw.get("weather") else {}
        wind = raw.get("wind", {})

        return {
            "temp": main.get("temp"),
            "feels_like": main.get("feels_like"),
            "temp_min": main.get("temp_min"),
            "temp_max": main.get("temp_max"),
            "humidity": main.get("humidity"),
            "description": weather.get("description", ""),
            "icon": weather.get("icon", ""),
            "wind_speed": wind.get("speed"),
            "wind_deg": wind.get("deg"),
            "city": raw.get("name", ""),
        }

    def _parse_forecast(self, raw: dict[str, Any]) -> list[dict[str, Any]]:
        items = raw.get("list", [])
        result = []
        for item in items:
            main = item.get("main", {})
            weather = item.get("weather", [{}])[0] if item.get("weather") else {}
            wind = item.get("wind", {})
            result.append({
                "dt": item.get("dt_txt", ""),
                "temp": main.get("temp"),
                "feels_like": main.get("feels_like"),
                "humidity": main.get("humidity"),
                "description": weather.get("description", ""),
                "icon": weather.get("icon", ""),
                "wind_speed": wind.get("speed"),
            })
        return result
