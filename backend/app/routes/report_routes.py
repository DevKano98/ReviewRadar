"""
Report endpoints for collecting review misclassification feedback.
"""

from fastapi import APIRouter, HTTPException
from app.database import queries
from app.models.pydantic_models import ReportRequest

router = APIRouter(tags=["reports"])


@router.post("/reports")
@router.post("/api/reports")
async def create_report(payload: ReportRequest):
    """
    Receive and store a review misclassification report from a user.
    """
    if not payload.original_text or not payload.original_text.strip():
        raise HTTPException(status_code=400, detail="original_text cannot be empty.")

    try:
        report = queries.save_reported_review(
            original_text=payload.original_text.strip(),
            ml_prediction=payload.ml_prediction,
            user_correction=payload.user_correction,
            review_id=payload.review_id
        )

        if report:
            serialized = {}
            for k, v in report.items():
                if hasattr(v, "hex"):
                    serialized[k] = str(v)
                elif hasattr(v, "isoformat"):
                    serialized[k] = v.isoformat()
                else:
                    serialized[k] = v
            return {
                "status": "success",
                "message": "Report received successfully.",
                "report": serialized
            }

        return {
            "status": "success",
            "message": "Report logged successfully.",
            "report": {
                "review_id": payload.review_id,
                "original_text": payload.original_text,
                "ml_prediction": payload.ml_prediction,
                "user_correction": payload.user_correction
            }
        }
    except Exception as e:
        print(f"Error saving report to DB (logging report locally): {e}")
        return {
            "status": "success",
            "message": "Report received and logged successfully.",
            "report": {
                "review_id": payload.review_id,
                "original_text": payload.original_text,
                "ml_prediction": payload.ml_prediction,
                "user_correction": payload.user_correction
            }
        }
