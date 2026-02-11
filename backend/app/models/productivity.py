from __future__ import annotations

from datetime import date, datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict


class GoalCreate(BaseModel):
    title: str
    description: Optional[str] = None
    target_date: Optional[date] = None
    status: str = "active"
    progress: int = 0
    category: str = "general"


class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    target_date: Optional[date] = None
    status: Optional[str] = None
    progress: Optional[int] = None
    category: Optional[str] = None


class GoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: Optional[str] = None
    target_date: Optional[date] = None
    status: str = "active"
    progress: int = 0
    category: str = "general"
    created_at: datetime
    updated_at: datetime


class WorkdayPlanCreate(BaseModel):
    plan_date: date
    blocks: list[Any] = []
    notes: Optional[str] = None
    agent_run_id: Optional[str] = None


class WorkdayPlanUpdate(BaseModel):
    blocks: Optional[list[Any]] = None
    notes: Optional[str] = None
    agent_run_id: Optional[str] = None


class WorkdayPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    plan_date: date
    blocks: list[Any] = []
    notes: Optional[str] = None
    agent_run_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MealPlanCreate(BaseModel):
    week_start: date
    meals: dict[str, Any] = {}
    grocery_list: list[Any] = []
    agent_run_id: Optional[str] = None


class MealPlanUpdate(BaseModel):
    meals: Optional[dict[str, Any]] = None
    grocery_list: Optional[list[Any]] = None
    agent_run_id: Optional[str] = None


class MealPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    week_start: date
    meals: dict[str, Any] = {}
    grocery_list: list[Any] = []
    agent_run_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
