from __future__ import annotations

from fastapi import APIRouter

from app.db.repositories.scheduler_repo import SchedulerRepository
from app.core.exceptions import NotFoundError
from app.models.common import MessageResponse
from app.models.scheduler import (
    ScheduledJobCreate,
    ScheduledJobResponse,
    ScheduledJobUpdate,
)

router = APIRouter(prefix="/scheduler", tags=["scheduler"])

_repo = SchedulerRepository()


@router.get("/jobs", response_model=list[ScheduledJobResponse])
async def list_jobs() -> list[dict]:
    return await _repo.list_all()


@router.get("/jobs/active", response_model=list[ScheduledJobResponse])
async def list_active_jobs() -> list[dict]:
    return await _repo.get_active_jobs()


@router.get("/jobs/{job_id}", response_model=ScheduledJobResponse)
async def get_job(job_id: str) -> dict:
    job = await _repo.get_by_id(job_id)
    if not job:
        raise NotFoundError(f"Scheduled job {job_id} not found")
    return job


@router.post("/jobs", response_model=ScheduledJobResponse, status_code=201)
async def create_job(body: ScheduledJobCreate) -> dict:
    return await _repo.create(body.model_dump())


@router.put("/jobs/{job_id}", response_model=ScheduledJobResponse)
async def update_job(job_id: str, body: ScheduledJobUpdate) -> dict:
    existing = await _repo.get_by_id(job_id)
    if not existing:
        raise NotFoundError(f"Scheduled job {job_id} not found")
    update_data = body.model_dump(exclude_unset=True)
    if not update_data:
        return existing
    return await _repo.update(job_id, update_data)


@router.delete("/jobs/{job_id}", response_model=MessageResponse)
async def delete_job(job_id: str) -> dict:
    existing = await _repo.get_by_id(job_id)
    if not existing:
        raise NotFoundError(f"Scheduled job {job_id} not found")
    await _repo.delete(job_id)
    return {"message": f"Job {job_id} deleted"}
