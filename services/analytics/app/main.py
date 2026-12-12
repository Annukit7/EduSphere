from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import List

app = FastAPI(title="EduSphere Analytics & Grading Service", version="1.0.0")

class LearnerRecord(BaseModel):
    learner_id: int
    lessons_total: int = Field(ge=0)
    lessons_completed: int = Field(ge=0)
    assessment_average: float = Field(ge=0, le=100)
    days_since_active: int = Field(ge=0)

class CohortRequest(BaseModel):
    learners: List[LearnerRecord]

@app.get("/health")
def health():
    return {"status": "ok", "service": "edusphere-analytics"}

@app.post("/analytics/cohort")
def cohort(payload: CohortRequest):
    rows = payload.learners
    if any(r.lessons_completed > r.lessons_total for r in rows):
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Completed lessons cannot exceed total lessons")
    completion = [r.lessons_completed / r.lessons_total * 100 if r.lessons_total else 0 for r in rows]
    at_risk = [r.learner_id for r in rows if r.days_since_active >= 7 or r.assessment_average < 50]
    return {
        "learners": len(rows),
        "average_completion": round(sum(completion) / len(completion), 2) if rows else 0,
        "average_assessment": round(sum(r.assessment_average for r in rows) / len(rows), 2) if rows else 0,
        "at_risk_learner_ids": at_risk,
        "rule": "At risk if inactive for 7+ days or assessment average below 50. Synthetic/demo indicator only."
    }

class GradeRequest(BaseModel):
    answers: dict[str, int]
    answer_key: dict[str, int]

@app.post("/grading/mcq")
def grade(payload: GradeRequest):
    total = len(payload.answer_key)
    correct = sum(1 for key, value in payload.answer_key.items() if payload.answers.get(key) == value)
    return {"correct": correct, "total": total, "percentage": round(correct / total * 100, 2) if total else 0}
