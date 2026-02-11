from __future__ import annotations

import asyncio

from app.db.client import get_supabase


class ProductivityRepository:
    @property
    def _client(self):
        return get_supabase()

    # --- Goals ---

    async def get_goal(self, goal_id: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("goals").select("*").eq("id", goal_id).execute
        )
        return result.data[0] if result.data else None

    async def list_goals(self, status: str | None = None) -> list[dict]:
        query = self._client.table("goals").select("*").order("created_at", desc=True)
        if status:
            query = query.eq("status", status)
        result = await asyncio.to_thread(query.execute)
        return result.data

    async def create_goal(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("goals").insert(data).execute
        )
        return result.data[0]

    async def update_goal(self, goal_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("goals").update(data).eq("id", goal_id).execute
        )
        return result.data[0]

    async def delete_goal(self, goal_id: str) -> None:
        await asyncio.to_thread(
            self._client.table("goals").delete().eq("id", goal_id).execute
        )

    # --- Workday Plans ---

    async def get_workday_plan_by_date(self, plan_date: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("workday_plans")
            .select("*")
            .eq("plan_date", plan_date)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None

    async def create_workday_plan(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("workday_plans").insert(data).execute
        )
        return result.data[0]

    async def update_workday_plan(self, plan_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("workday_plans")
            .update(data)
            .eq("id", plan_id)
            .execute
        )
        return result.data[0]

    # --- Meal Plans ---

    async def get_meal_plan_by_week(self, week_start: str) -> dict | None:
        result = await asyncio.to_thread(
            self._client.table("meal_plans")
            .select("*")
            .eq("week_start", week_start)
            .limit(1)
            .execute
        )
        return result.data[0] if result.data else None

    async def create_meal_plan(self, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("meal_plans").insert(data).execute
        )
        return result.data[0]

    async def update_meal_plan(self, plan_id: str, data: dict) -> dict:
        result = await asyncio.to_thread(
            self._client.table("meal_plans")
            .update(data)
            .eq("id", plan_id)
            .execute
        )
        return result.data[0]
