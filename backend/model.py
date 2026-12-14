import os
import urllib.request
from pathlib import Path
import joblib

# Locate the saved model
MODEL_PATH = (
    Path(__file__).resolve().parent.parent
    / "models"
    / "best_bankruptcy_model.joblib"
)

# Replace this URL with your actual published GitHub Release asset URL
DEFAULT_MODEL_URL = (
    "https://github.com/qadar-sherazi1/financial-bankruptcy-prediction/"
    "releases/download/v1.0.0/best_bankruptcy_model.joblib"
)


def _ensure_model_file(model_path: Path) -> Path:
    if model_path.exists() and model_path.stat().st_size > 0:
        return model_path

    model_url = os.getenv("MODEL_DOWNLOAD_URL", DEFAULT_MODEL_URL).strip()
    if not model_url:
        raise FileNotFoundError(
            f"Model file not found at {model_path} and no MODEL_DOWNLOAD_URL is configured."
        )

    model_path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = model_path.with_suffix(".joblib.part")

    try:
        req = urllib.request.Request(
            model_url,
            headers={"User-Agent": "financial-bankruptcy-prediction-backend"},
        )
        with urllib.request.urlopen(req, timeout=300) as response, open(temp_path, "wb") as out_file:
            while True:
                chunk = response.read(1024 * 1024)  # 1 MB chunks
                if not chunk:
                    break
                out_file.write(chunk)

        temp_path.replace(model_path)
    except Exception as exc:
        if temp_path.exists():
            temp_path.unlink(missing_ok=True)
        raise RuntimeError(
            f"Failed to download model from GitHub Release ({model_url}): {exc}"
        ) from exc

    return model_path


# Ensure the model file is present, then load it once when the backend starts
_ensure_model_file(MODEL_PATH)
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
