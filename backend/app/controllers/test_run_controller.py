# Purpose: get one run for a test only

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.dependencies.auth import get_current_user
from app.models.test import Test
from app.models.test_run import TestRun
from app.models.user import User
from app.schemas.test_run_schema import TestRunReport
from app.services.test_service import visible_to
from app.services.report_service import build_report

router = APIRouter(
    prefix="/api/runs",
    tags=["Test runs"],
)

# get one run
@router.get("/{run_id}", response_model=TestRunReport)
def get_test_run(
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    run = (
        db.query(TestRun)
        .join(Test, Test.test_id == TestRun.test_id)
        .filter(TestRun.run_id == run_id, visible_to(current_user))
        .first()
    )

    if run is None:
        raise HTTPException(status_code=404, detail="Run not found")

    return build_report(run)
