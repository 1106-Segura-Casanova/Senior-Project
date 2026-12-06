# Purpose: shape a completed TestRun into the score report

from app.models.question import grade_for
from app.models.test_run import TestRun


def level_for(pct: int) -> str:
    if pct >= 85:
        return "Advanced"
    if pct >= 70:
        return "Proficient"
    if pct >= 50:
        return "Developing"
    return "Beginning"


def percent(score: int, maximum: int) -> int:
    if maximum <= 0:
        return 0
    return round(score * 100 / maximum)


def to_summary(run: TestRun) -> dict:
    return {
        "run_id": run.run_id,
        "test_id": run.test_id,
        "candidate_name": run.candidate_name,
        "start_time": run.start_time,
        "end_time": run.end_time,
        "duration_seconds": run.duration_seconds,
        "score": run.score,
        "max_score": run.max_score,
        "status": run.status,
    }


def build_report(run: TestRun) -> dict:
    test = run.test
    questions = test.get_questions()
    scores = run.question_scores()

    question_scores = []
    by_topic: dict[str, dict] = {}

    for question, entry in zip(questions, scores):
        question_scores.append(
            {"question": question, "score": entry["score"], "max": entry["max"], "stages": entry["stages"]}
        )

        topic = by_topic.setdefault(
            question.topic,
            {"name": question.topic, "score": 0, "max": 0, "questions": 0},
        )
        topic["score"] += entry["score"]
        topic["max"] += entry["max"]
        topic["questions"] += 1

    categories = [{**topic, "pct": percent(topic["score"], topic["max"])} for topic in by_topic.values()]

    max_score = run.max_score
    pct = percent(run.score, max_score)

    return {
        "run_id": run.run_id,
        "test_id": test.test_id,
        "test_title": test.title,
        "candidate": {
            "name": run.candidate_name,
            "email": run.candidate_email,
            "phone": run.candidate_phone,
        },
        "start_time": run.start_time,
        "end_time": run.end_time,
        "duration_seconds": run.duration_seconds,
        "status": run.status,
        "score": run.score,
        "max_score": max_score,
        "pct": pct,
        "level": level_for(pct),
        "grade": grade_for(pct / 100)[0],
        "grader": test.author,
        "categories": categories,
        "question_scores": question_scores,
        "choices": run.choices,
    }
