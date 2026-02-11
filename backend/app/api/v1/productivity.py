from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Query

from app.models.common import MessageResponse
from app.models.productivity import (
    GoalCreate,
    GoalResponse,
    GoalUpdate,
    MealPlanCreate,
    MealPlanResponse,
    MealPlanUpdate,
    WorkdayPlanCreate,
    WorkdayPlanResponse,
    WorkdayPlanUpdate,
)
from app.services.productivity_service import ProductivityService

router = APIRouter(prefix="/productivity", tags=["productivity"])

_service = ProductivityService()


# --- Goals ---


@router.get("/goals", response_model=list[GoalResponse])
async def list_goals(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
) -> list[dict]:
    return await _service.list_goals(status=status, category=category)


@router.get("/goals/{goal_id}", response_model=GoalResponse)
async def get_goal(goal_id: str) -> dict:
    return await _service.get_goal(goal_id)


@router.post("/goals", response_model=GoalResponse, status_code=201)
async def create_goal(body: GoalCreate) -> dict:
    return await _service.create_goal(body)


@router.put("/goals/{goal_id}", response_model=GoalResponse)
async def update_goal(goal_id: str, body: GoalUpdate) -> dict:
    return await _service.update_goal(goal_id, body)


@router.delete("/goals/{goal_id}", response_model=MessageResponse)
async def delete_goal(goal_id: str) -> dict:
    await _service.delete_goal(goal_id)
    return {"message": f"Goal {goal_id} deleted"}


# --- Workday Plans ---


@router.get("/workday/{plan_date}", response_model=WorkdayPlanResponse)
async def get_workday_plan(plan_date: str) -> dict:
    return await _service.get_workday_plan(plan_date)


@router.post("/workday", response_model=WorkdayPlanResponse, status_code=201)
async def create_workday_plan(body: WorkdayPlanCreate) -> dict:
    return await _service.create_workday_plan(body)


@router.put("/workday/{plan_id}", response_model=WorkdayPlanResponse)
async def update_workday_plan(plan_id: str, body: WorkdayPlanUpdate) -> dict:
    return await _service.update_workday_plan(plan_id, body)


# --- Meal Plans ---


@router.get("/meals/{week_start}", response_model=MealPlanResponse)
async def get_meal_plan(week_start: str) -> dict:
    return await _service.get_meal_plan(week_start)


@router.post("/meals", response_model=MealPlanResponse, status_code=201)
async def create_meal_plan(body: MealPlanCreate) -> dict:
    return await _service.create_meal_plan(body)


@router.put("/meals/{plan_id}", response_model=MealPlanResponse)
async def update_meal_plan(plan_id: str, body: MealPlanUpdate) -> dict:
    return await _service.update_meal_plan(plan_id, body)
