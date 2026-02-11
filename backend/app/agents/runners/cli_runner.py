from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from typing import Any

import structlog

from app.agents.base import BaseAgent
from app.config import settings

logger = structlog.get_logger()

# Default model mapping: short names → full model IDs
MODEL_MAP: dict[str, str] = {
    "haiku": "claude-haiku-4-5-20251001",
    "sonnet": "claude-sonnet-4-5-20250929",
    "opus": "claude-opus-4-6",
}


def _resolve_model(name: str) -> str:
    """Resolve a short model name to a full model ID."""
    return MODEL_MAP.get(name, name)


class ClaudeAgent(BaseAgent):
    """Agent that uses the Anthropic Python SDK to call Claude.

    Creates an ``anthropic.AsyncAnthropic`` client and sends messages
    via the Messages API with optional streaming.
    """

    def __init__(self, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._session_id = str(uuid.uuid4())
        self._client: Any = None  # anthropic.AsyncAnthropic, lazily created

    def _get_client(self) -> Any:
        """Lazily create the Anthropic async client."""
        if self._client is None:
            import anthropic

            self._client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        return self._client

    async def execute(self, input_data: dict[str, Any]) -> dict[str, Any]:
        """Send a message to Claude via the Anthropic SDK and return the response."""
        prompt = input_data.get("prompt", "")
        if not prompt:
            return {"response": "", "error": "No prompt provided"}

        messages = input_data.get("messages") or [{"role": "user", "content": prompt}]
        model = _resolve_model(self.config.get("model", "sonnet"))
        max_tokens = self.config.get("max_tokens", 4096)

        self._log.info(
            "claude_agent_starting",
            session_id=self._session_id,
            model=model,
        )

        client = self._get_client()

        kwargs: dict[str, Any] = {
            "model": model,
            "max_tokens": max_tokens,
            "messages": messages,
        }
        if self.system_prompt:
            kwargs["system"] = self.system_prompt

        response = await client.messages.create(**kwargs)

        # Extract text from response
        response_text = self._extract_text(response.content)

        # Track token usage
        input_tokens = response.usage.input_tokens
        output_tokens = response.usage.output_tokens
        self.add_tokens(input_tokens + output_tokens)

        self._log.info(
            "claude_agent_complete",
            session_id=self._session_id,
            model=response.model,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            response_len=len(response_text),
            stop_reason=response.stop_reason,
        )

        return {
            "response": response_text,
            "session_id": self._session_id,
            "model": response.model,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "stop_reason": response.stop_reason,
        }

    async def run_streaming(
        self, input_data: dict[str, Any] | None = None
    ) -> AsyncIterator[str]:
        """Stream a response from Claude, yielding text chunks as they arrive.

        Token usage is tracked and available via ``self.tokens_used`` after
        the stream completes.
        """
        input_data = input_data or {}
        prompt = input_data.get("prompt", "")
        messages = input_data.get("messages") or [{"role": "user", "content": prompt}]
        model = _resolve_model(self.config.get("model", "sonnet"))
        max_tokens = self.config.get("max_tokens", 4096)

        client = self._get_client()

        kwargs: dict[str, Any] = {
            "model": model,
            "max_tokens": max_tokens,
            "messages": messages,
        }
        if self.system_prompt:
            kwargs["system"] = self.system_prompt

        self._log.info(
            "claude_agent_streaming_start",
            session_id=self._session_id,
            model=model,
        )

        async with client.messages.stream(**kwargs) as stream:
            async for text in stream.text_stream:
                yield text

            # After stream completes, collect usage from the final message
            final_message = await stream.get_final_message()
            input_tokens = final_message.usage.input_tokens
            output_tokens = final_message.usage.output_tokens
            self.add_tokens(input_tokens + output_tokens)

            self._log.info(
                "claude_agent_streaming_complete",
                session_id=self._session_id,
                input_tokens=input_tokens,
                output_tokens=output_tokens,
                stop_reason=final_message.stop_reason,
            )

    @staticmethod
    def _extract_text(content: Any) -> str:
        """Extract text from Claude's content blocks."""
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            parts = []
            for block in content:
                if hasattr(block, "text"):
                    parts.append(block.text)
                elif isinstance(block, dict) and block.get("type") == "text":
                    parts.append(block.get("text", ""))
                elif isinstance(block, str):
                    parts.append(block)
            return "\n".join(parts)
        return str(content)


# Keep backward-compatible alias
ClaudeCliAgent = ClaudeAgent
