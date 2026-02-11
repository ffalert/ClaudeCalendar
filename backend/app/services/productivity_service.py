from __future__ import annotations

from datetime import date, datetime
from typing import Any

import structlog

from app.core.exceptions import NotFoundError, ValidationError
from app.db.repositories.productivity_repo import ProductivityRepository
from app.models.productivity import (
    GoalCreate,
    GoalUpdate,
    MealPlanCreate,
    MealPlanUpdate,
    WorkdayPlanCreate,
    WorkdayPlanUpdate,
)

logger = structlog.get_logger()

VALID_GOAL_STATUSES = {"active", "completed", "archived"}
VALID_STATUS_TRANSITIONS = {
    "active": {"completed", "archived"},
    "completed": {"active"},
    "archived": {"active"},
}

DEFAULT_TIME_BLOCKS = [
    {"label": "Morning Focus", "start": "09:00", "end": "12:00", "tasks": []},
    {"label": "Lunch", "start": "12:00", "end": "13:00", "tasks": []},
    {"label": "Afternoon Work", "start": "13:00", "end": "17:00", "tasks": []},
    {"label": "Evening", "start": "17:00", "end": "19:00", "tasks": []},
]


class ProductivityService:
    def __init__(self) -> None:
        self._repo = ProductivityRepository()

    # ── Goals ─────────────────────────────────────────────

    async def list_goals(
        self, status: str | None = None, category: str | None = None
    ) -> list[dict]:
        goals = await self._repo.list_goals(status=status)
        if category:
            goals = [g for g in goals if g.get("category") == category]
        return goals

    async def get_goal(self, goal_id: str) -> dict:
        goal = await self._repo.get_goal(goal_id)
        if not goal:
            raise NotFoundError(f"Goal {goal_id} not found")
        return goal

    async def create_goal(self, data: GoalCreate) -> dict:
        if data.progress < 0 or data.progress > 100:
            raise ValidationError("Progress must be between 0 and 100")
        if data.status not in VALID_GOAL_STATUSES:
            raise ValidationError(f"Invalid status. Must be one of: {', '.join(VALID_GOAL_STATUSES)}")

        goal_data = data.model_dump()
        if data.target_date:
            goal_data["target_date"] = data.target_date.isoformat()

        goal = await self._repo.create_goal(goal_data)
        logger.info("goal_created", goal_id=goal["id"], title=data.title)
        return goal

    async def update_goal(self, goal_id: str, data: GoalUpdate) -> dict:
        existing = await self.get_goal(goal_id)
        update_data = data.model_dump(exclude_unset=True)
        if not update_data:
            return existing

        # Validate progress
        if "progress" in update_data:
            progress = update_data["progress"]
            if progress < 0 or progress > 100:
                raise ValidationError("Progress must be between 0 and 100")

        # Validate status transition
        if "status" in update_data:
            new_status = update_data["status"]
            if new_status not in VALID_GOAL_STATUSES:
                raise ValidationError(f"Invalid status. Must be one of: {', '.join(VALID_GOAL_STATUSES)}")
            current_status = existing.get("status", "active")
            allowed = VALID_STATUS_TRANSITIONS.get(current_status, set())
            if new_status != current_status and new_status not in allowed:
                raise ValidationError(
                    f"Cannot transition from '{current_status}' to '{new_status}'"
                )

        if "target_date" in update_data and update_data["target_date"]:
            update_data["target_date"] = update_data["target_date"].isoformat()

        goal = await self._repo.update_goal(goal_id, update_data)
        logger.info("goal_updated", goal_id=goal_id)
        return goal

    async def delete_goal(self, goal_id: str) -> None:
        await self.get_goal(goal_id)
        await self._repo.delete_goal(goal_id)
        logger.info("goal_deleted", goal_id=goal_id)

    # ── Workday Plans ─────────────────────────────────────

    async def get_workday_plan(self, plan_date: str) -> dict:
        self._validate_date_format(plan_date)
        plan = await self._repo.get_workday_plan_by_date(plan_date)
        if not plan:
            raise NotFoundError(f"No workday plan for {plan_date}")
        return plan

    async def create_workday_plan(self, data: WorkdayPlanCreate) -> dict:
        plan_data = data.model_dump(mode="json")

        # Use default time blocks if none provided
        if not plan_data.get("blocks"):
            plan_data["blocks"] = DEFAULT_TIME_BLOCKS

        plan = await self._repo.create_workday_plan(plan_data)
        logger.info("workday_plan_created", plan_date=str(data.plan_date))
        return plan

    async def update_workday_plan(self, plan_id: str, data: WorkdayPlanUpdate) -> dict:
        update_data = data.model_dump(exclude_unset=True)
        plan = await self._repo.update_workday_plan(plan_id, update_data)
        logger.info("workday_plan_updated", plan_id=plan_id)
        return plan

    # ── Meal Plans ────────────────────────────────────────

    async def get_meal_plan(self, week_start: str) -> dict:
        self._validate_date_format(week_start)
        self._validate_monday(week_start)
        plan = await self._repo.get_meal_plan_by_week(week_start)
        if not plan:
            raise NotFoundError(f"No meal plan for week starting {week_start}")
        return plan

    async def create_meal_plan(self, data: MealPlanCreate) -> dict:
        self._validate_monday(data.week_start.isoformat())

        plan_data = data.model_dump(mode="json")

        # Auto-extract grocery list from meals if not provided
        if not plan_data.get("grocery_list") and plan_data.get("meals"):
            plan_data["grocery_list"] = self._extract_grocery_list(plan_data["meals"])

        plan = await self._repo.create_meal_plan(plan_data)
        logger.info("meal_plan_created", week_start=str(data.week_start))
        return plan

    async def update_meal_plan(self, plan_id: str, data: MealPlanUpdate) -> dict:
        update_data = data.model_dump(exclude_unset=True)

        # Re-extract grocery list if meals changed and grocery_list not explicitly set
        if "meals" in update_data and "grocery_list" not in update_data:
            update_data["grocery_list"] = self._extract_grocery_list(update_data["meals"])

        plan = await self._repo.update_meal_plan(plan_id, update_data)
        logger.info("meal_plan_updated", plan_id=plan_id)
        return plan

    # ── Helpers ───────────────────────────────────────────

    def _validate_date_format(self, date_str: str) -> None:
        try:
            datetime.strptime(date_str, "%Y-%m-%d")
        except ValueError:
            raise ValidationError(f"Invalid date format: '{date_str}'. Expected YYYY-MM-DD")

    def _validate_monday(self, date_str: str) -> None:
        try:
            d = date.fromisoformat(date_str)
            if d.weekday() != 0:
                raise ValidationError(
                    f"week_start must be a Monday, got {d.strftime('%A')} ({date_str})"
                )
        except ValueError:
            raise ValidationError(f"Invalid date: {date_str}")

    def _extract_grocery_list(self, meals: dict[str, Any]) -> list[str]:
        """Extract unique ingredients from meal plan structure.

        Expects meals in the form:
        {
            "monday": {"breakfast": {..., "ingredients": [...]}, "lunch": {...}},
            "tuesday": {...},
            ...
        }
        """
        ingredients: set[str] = set()
        for day_meals in meals.values():
            if not isinstance(day_meals, dict):
                continue
            for meal in day_meals.values():
                if isinstance(meal, dict) and "ingredients" in meal:
                    for item in meal["ingredients"]:
                        if isinstance(item, str):
                            ingredients.add(item.strip().lower())
                        elif isinstance(item, dict) and "name" in item:
                            ingredients.add(item["name"].strip().lower())
        return sorted(ingredients)
