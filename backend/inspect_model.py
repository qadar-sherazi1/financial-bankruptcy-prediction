
import joblib
from pathlib import Path

model_path = (
    Path(__file__).resolve().parent.parent
    / "models"
    / "best_bankruptcy_model.joblib"
)

print("Loading saved model...")

artifact = joblib.load(model_path)

print("\nModel loaded successfully!")
print("Object type:", type(artifact))

if isinstance(artifact, dict):
    print("\nSaved information:")
    for key, value in artifact.items():
        print(f"\n{key}: {type(value)}")

        if isinstance(value, (str, int, float, list, tuple)):
            print("Value:", value)

        elif isinstance(value, dict):
            print("Keys:", list(value.keys()))

        elif hasattr(value, "feature_names_in_"):
            print("Features:", list(value.feature_names_in_))

        elif hasattr(value, "named_steps"):
            print("Pipeline steps:", list(value.named_steps.keys()))

        elif hasattr(value, "classes_"):
            print("Classes:", value.classes_)

else:
    print("\nModel details:")
    print(artifact)
print("\nTarget mapping:")
print(artifact["target_mapping"])

print("\nModel classes:")
print(artifact["model"].classes_)