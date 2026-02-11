from __future__ import annotations

import asyncio
import socket
from typing import Any

import structlog

logger = structlog.get_logger()

MDNS_HA_SERVICE = "_home-assistant._tcp.local."


async def discover_home_assistant(timeout: float = 5.0) -> list[dict[str, Any]]:
    """Discover Home Assistant instances on the local network via mDNS.

    Uses a simple UDP multicast probe. For production, consider the
    zeroconf package for full mDNS/DNS-SD support.
    """
    instances: list[dict[str, Any]] = []

    try:
        result = await asyncio.wait_for(
            _mdns_probe(),
            timeout=timeout,
        )
        instances.extend(result)
    except asyncio.TimeoutError:
        logger.debug("ha_mdns_timeout", timeout=timeout)
    except Exception as exc:
        logger.warning("ha_mdns_error", error=str(exc))

    return instances


async def _mdns_probe() -> list[dict[str, Any]]:
    """Attempt mDNS discovery using zeroconf if available, else fall back to
    a simple HTTP probe on common HA ports."""
    instances: list[dict[str, Any]] = []

    try:
        from zeroconf import ServiceBrowser, Zeroconf
        from zeroconf import ServiceStateChange

        found: list[dict[str, Any]] = []
        zc = Zeroconf()

        def on_service_state_change(
            zeroconf: Zeroconf,
            service_type: str,
            name: str,
            state_change: ServiceStateChange,
        ) -> None:
            if state_change is ServiceStateChange.Added:
                info = zeroconf.get_service_info(service_type, name)
                if info:
                    addresses = [socket.inet_ntoa(addr) for addr in info.addresses]
                    for addr in addresses:
                        found.append({
                            "name": name,
                            "host": addr,
                            "port": info.port,
                            "url": f"http://{addr}:{info.port}",
                        })

        ServiceBrowser(zc, MDNS_HA_SERVICE, handlers=[on_service_state_change])
        await asyncio.sleep(3)
        zc.close()
        instances.extend(found)

    except ImportError:
        # Fallback: probe common HA ports on localhost
        for port in (8123, 443):
            url = f"http://localhost:{port}"
            try:
                import httpx

                async with httpx.AsyncClient() as client:
                    resp = await client.get(f"{url}/api/", timeout=2)
                if resp.status_code in (200, 401):
                    instances.append({"name": "local", "host": "localhost", "port": port, "url": url})
            except Exception:
                continue

    return instances
