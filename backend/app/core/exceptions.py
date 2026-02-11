from __future__ import annotations

from fastapi import Request
from fastapi.responses import JSONResponse


class SmartCalError(Exception):
    def __init__(self, message: str = "An error occurred", status_code: int = 500) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class NotFoundError(SmartCalError):
    def __init__(self, message: str = "Resource not found") -> None:
        super().__init__(message=message, status_code=404)


class ValidationError(SmartCalError):
    def __init__(self, message: str = "Validation error") -> None:
        super().__init__(message=message, status_code=422)


class ExternalServiceError(SmartCalError):
    def __init__(self, message: str = "External service error") -> None:
        super().__init__(message=message, status_code=502)


class AuthenticationError(SmartCalError):
    def __init__(self, message: str = "Authentication required") -> None:
        super().__init__(message=message, status_code=401)


async def smartcal_exception_handler(request: Request, exc: SmartCalError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.message, "status_code": exc.status_code},
    )
