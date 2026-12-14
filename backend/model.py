import joblib
from pathlib import Path

# Locate the saved model
MODEL_PATH = (
    Path(__file__).resolve().parent.parent
    / "models"
    / "best_bankruptcy_model.joblib"
)

# Load the model once when the backend starts
artifact = joblib.load(MODEL_PATH)

model = artifact["model"]
FEATURES = artifact["features"]

POSITIVE_LABEL = artifact["positive_label"]
NEGATIVE_LABEL = artifact["negative_label"]
TARGET_MAPPING = artifact["target_mapping"]

MODEL_NAME = artifact["model_name"]


def predict_financial_status(data):
    """
    Predict whether a company is alive or failed.
    """

    # Ensure columns are in the exact order
    data = data[FEATURES]

    predictions = model.predict(data)

    probabilities = model.predict_proba(data)

    positive_class = TARGET_MAPPING[POSITIVE_LABEL]
    positive_index = list(model.classes_).index(positive_class)

    results = []

    for prediction, probability in zip(
        predictions, probabilities
    ):
        predicted_label = (
            POSITIVE_LABEL
            if prediction == positive_class
            else NEGATIVE_LABEL
        )

        results.append({
            "predicted_status": predicted_label,
            "bankruptcy_probability": round(
                float(probability[positive_index]) * 100, 2
            )
        })

    return results
