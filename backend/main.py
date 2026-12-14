from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any
import pandas as pd
import io

from .model import predict_financial_status, MODEL_NAME
from .preprocessing import (
    FEATURE_LABELS,
    REQUIRED_FEATURES,
    validate_input,
    prepare_manual_input,
)


app = FastAPI(
    title="Financial Bankruptcy Prediction API",
    description="Predict company bankruptcy using a trained Random Forest model.",
    version="1.0.0"
)

# Allow the frontend to communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ManualPredictionRequest(BaseModel):
    features: Dict[str, Any]


@app.get("/")
def home():
    return {
        "message": "Financial Bankruptcy Prediction API is running!",
        "model": MODEL_NAME
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/features")
def get_features():
    return {
        "features": [
            {
                "code": code,
                "label": FEATURE_LABELS[code],
            }
            for code in REQUIRED_FEATURES
        ]
    }


@app.post("/predict-manual")
def predict_manual(payload: ManualPredictionRequest):
    try:
        validated_data = prepare_manual_input(payload.features)
        predictions = predict_financial_status(validated_data)

        return {
            "model": MODEL_NAME,
            "prediction": {
                "row": 1,
                **predictions[0]
            }
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )


@app.post("/predict-csv")
async def predict_csv(file: UploadFile = File(...)):

    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a CSV file."
        )

    try:
        contents = await file.read()
        data = pd.read_csv(io.BytesIO(contents))

        if data.empty:
            raise ValueError("The uploaded CSV is empty.")

        validated_data = validate_input(data)

        predictions = predict_financial_status(validated_data)

        results = []

        for index, prediction in enumerate(predictions):
            results.append({
                "row": index + 1,
                **prediction
            })

        return {
            "model": MODEL_NAME,
            "total_records": len(results),
            "predictions": results
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )


