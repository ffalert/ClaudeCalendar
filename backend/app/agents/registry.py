from __future__ import annotations

from pathlib import Path
from typing import Any

import structlog

from app.agents.base import BaseAgent
from app.agents.runners.cli_runner import ClaudeAgent

logger = structlog.get_logger()

DEFINITIONS_DIR = Path(__file__).parent / "definitions"


class AgentRegistry:
    """Factory / registry for instantiating agents from slug identifiers.

    Agents can be registered programmatically or discovered from
    definition markdown files in ``agents/definitions/``.
    """

    def __init__(self) -> None:
        self._factories: dict[str, type[BaseAgent]] = {}
        self._definitions: dict[str, dict[str, Any]] = {}

    # ------------------------------------------------------------------
    # Registration
    # ------------------------------------------------------------------

    def register(self, slug: str, agent_class: type[BaseAgent]) -> None:
        """Register a concrete agent class under a slug."""
        self._factories[slug] = agent_class
        logger.info("agent_registered", slug=slug, cls=agent_class.__name__)

    # ------------------------------------------------------------------
    # Definition discovery
    # ------------------------------------------------------------------

    def load_definitions(self, directory: Path | None = None) -> None:
        """Scan a directory for ``.md`` definition files and index them."""
        directory = directory or DEFINITIONS_DIR
        if not directory.is_dir():
            logger.warning("definitions_dir_missing", path=str(directory))
            return

        for md_file in sorted(directory.glob("*.md")):
            slug = md_file.stem
            meta = self._parse_definition_file(md_file)
            meta["system_prompt_path"] = str(md_file)
            self._definitions[slug] = meta
            logger.info("agent_definition_loaded", slug=slug)

    @staticmethod
    def _parse_definition_file(path: Path) -> dict[str, Any]:
        """Extract front-matter-style metadata from a definition file.

        Supports lines like ``Name: My Agent`` before the first ``---``
        or ``#`` heading.  Falls back to slug-derived name.
        """
        meta: dict[str, Any] = {"name": path.stem.replace("_", " ").title()}
        try:
            text = path.read_text()
        except OSError:
            return meta

        for line in text.splitlines():
            stripped = line.strip()
            if stripped.startswith("#"):
                # Use first heading as name
                meta["name"] = stripped.lstrip("#").strip()
                break
            if ":" in stripped and not stripped.startswith("-"):
                key, _, value = stripped.partition(":")
                key = key.strip().lower().replace(" ", "_")
                value = value.strip()
                if key in ("name", "description", "default_schedule", "model"):
                    meta[key] = value

        meta.setdefault("description", "")
        return meta

    # ------------------------------------------------------------------
    # Creation
    # ------------------------------------------------------------------

    def create(
        self,
        slug: str,
        agent_id: str,
        *,
        config: dict[str, Any] | None = None,
    ) -> BaseAgent:
        """Create an agent instance by slug.

        If a concrete class is registered for the slug, use it.
        Otherwise fall back to a ``ClaudeCliAgent`` using the definition
        markdown as the system prompt.
        """
        definition = self._definitions.get(slug, {})
        merged_config = {**definition.get("config", {}), **(config or {})}

        # Load system prompt from file
        system_prompt = ""
        prompt_path = definition.get("system_prompt_path")
        if prompt_path:
            try:
                system_prompt = Path(prompt_path).read_text()
            except OSError:
                logger.warning("system_prompt_read_error", path=prompt_path)

        agent_name = definition.get("name", slug.replace("_", " ").title())

        # Prefer registered concrete class
        if slug in self._factories:
            return self._factories[slug](
                agent_id=agent_id,
                slug=slug,
                name=agent_name,
                system_prompt=system_prompt,
                config=merged_config,
            )

        # Default: ClaudeAgent with the definition as the system prompt
        return ClaudeAgent(
            agent_id=agent_id,
            slug=slug,
            name=agent_name,
            system_prompt=system_prompt,
            config=merged_config,
        )

    # ------------------------------------------------------------------
    # Queries
    # ------------------------------------------------------------------

    def list_slugs(self) -> list[str]:
        """Return all known agent slugs (registered + discovered)."""
        return sorted(set(self._factories.keys()) | set(self._definitions.keys()))

    def get_definition(self, slug: str) -> dict[str, Any] | None:
        return self._definitions.get(slug)


# Module-level singleton
registry = AgentRegistry()
