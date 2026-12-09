# Purpose: define the API routers/links

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.dependencies.auth import get_current_user
from app.models.choice import Choice
from app.models.test import Test
from app.models.test_run import TestRun
from app.models.user import User
from app.schemas.test_schema import TestCreate, TestResponse
from app.schemas.test_run_schema import TestRunCreate, TestRunSummary, TestRunReport
from app.services.test_service import visible_to, get_visible_test, create_test, to_test_response
from app.services.report_service import build_report, to_summary


router = APIRouter(
    prefix="/api/assessments",
    tags=["Tests"],
)

# get all the visible tests
@router.get("/", response_model=list[TestResponse])
def get_tests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tests = db.query(Test).filter(visible_to(current_user)).all()
    return [to_test_response(test) for test in tests]


# create a test
@router.post("/", response_model=TestResponse, status_code=201)
def post_test(
    body: TestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    test = create_test(db, body.title, body.description, body.question_ids, current_user)
    return to_test_response(test)


# get one test
@router.get("/{test_id}", response_model=TestResponse)
def get_test(
    test_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return to_test_response(get_visible_test(db, test_id, current_user))


# get all runs for a test
@router.get("/{test_id}/runs", response_model=list[TestRunSummary])
def get_test_runs(
    test_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    test = get_visible_test(db, test_id, current_user)
    runs = (
        db.query(TestRun)
        .filter(TestRun.test_id == test.test_id)
        .order_by(TestRun.run_id.desc())
        .all()
    )
    return [to_summary(run) for run in runs]

# submit a test
@router.post("/{test_id}/runs", response_model=TestRunReport, status_code=201)
def post_test_run(
    test_id: str,
    body: TestRunCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    test = get_visible_test(db, test_id, current_user)
    questions = {q.question_id: q for q in test.get_questions()}
    run = TestRun.start_run(
        test,
        candidate_name=body.candidate_name,
        candidate_email=body.candidate_email,
        candidate_phone=body.candidate_phone,
        start_time=body.start_time,
        submitted_by=current_user.id,
    )
    for submitted in body.choices:
        question = questions.get(submitted.question_id)
        if question is None:
            continue
        choice = Choice(question_id=question.question_id, question=question)
        choice.select_option(submitted.selected_option, question.find_strategy(submitted.selected_option))
        choice.set_path(submitted.path)
        choice.set_observations(submitted.observations_text)
        choice.set_justification(submitted.justification_text)
        choice.set_implementation(submitted.implementation_text)
        choice.set_answer_text(submitted.answer_text)
        _, errors = question.resolve_path(submitted.selected_option, choice.path)
        options, decision_errors = question.resolve_decisions(
            submitted.selected_option,
            [(pick.step_id, pick.option_id) for pick in submitted.decisions],
            choice.path,
        )
        errors += decision_errors if not errors else []
        if errors:
            raise HTTPException(status_code=422, detail={"questionId": question.question_id, "errors": errors})
        choice.set_decisions(options)
        run.submit_answer(choice)
    run.complete_run()
    db.add(run)
    db.commit()
    db.refresh(run)
    return build_report(run)