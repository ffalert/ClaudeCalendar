from __future__ import annotations

from typing import Any

import httpx
import structlog

from app.config import settings
from app.core.exceptions import ExternalServiceError

logger = structlog.get_logger()

BASE_URL = "https://api.openweathermap.org/data/2.5"
GEO_URL = "https://api.openweathermap.org/geo/1.0"


class WeatherClient:
    def __init__(self, api_key: str | None = None) -> None:
        self._api_key = api_key or settings.openweather_api_key or ""

    def _params(self, **extra: Any) -> dict[str, Any]:
        return {"appid": self._api_key, "units": "imperial", **extra}

    async def current(self, lat: float, lon: float) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{BASE_URL}/weather", params=self._params(lat=lat, lon=lon)
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Weather current failed: {resp.status_code}")
        return resp.json()

    async def forecast(self, lat: float, lon: float, days: int = 5) -> dict[str, Any]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{BASE_URL}/forecast", params=self._params(lat=lat, lon=lon, cnt=days * 8)
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Weather forecast failed: {resp.status_code}")
        return resp.json()

    async def geocode(self, city: str, limit: int = 5) -> list[dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"{GEO_URL}/direct", params=self._params(q=city, limit=limit)
            )
        if resp.status_code != 200:
            raise ExternalServiceError(f"Weather geocode failed: {resp.status_code}")
        return resp.json()

    async def current_by_city(self, city: str) -> dict[str, Any]:
        locations = await self.geocode(city, limit=1)
        if not locations:
            raise ExternalServiceError(f"City not found: {city}")
        loc = locations[0]
        return await self.current(loc["lat"], loc["lon"])
