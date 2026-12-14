
import re
import pandas as pd

REQUIRED_FEATURES = [
    f"X{i}" for i in range(1, 19)
]

# Company financial labels mapped to X1-X18
FEATURE_LABELS = {
    "X1": "Current Assets",
    "X2": "Cost of Goods Sold",
    "X3": "Depreciation and Amortization",
    "X4": "EBITDA",
    "X5": "Inventory",
    "X6": "Net Income",
    "X7": "Total Receivables",
    "X8": "Market Value",
    "X9": "Net Sales",
    "X10": "Total Assets",
    "X11": "Total Long-Term Debt",
    "X12": "EBIT",
    "X13": "Gross Profit",
    "X14": "Total Current Liabilities",
    "X15": "Retained Earnings",
    "X16": "Total Revenue",
    "X17": "Total Liabilities",
    "X18": "Total Operating Expenses",
}


def _normalize_label(name):
    cleaned = re.sub(r"[_\-/().]+", " ", str(name).strip().lower())
    return " ".join(cleaned.split())


# Lookup from normalized company label or X1-X18 code -> X1..X18
_KEY_TO_FEATURE = {}
for code, label in FEATURE_LABELS.items():
    _KEY_TO_FEATURE[_normalize_label(code)] = code
    _KEY_TO_FEATURE[_normalize_label(label)] = code


def map_to_x_features(data):
    """
    Maps user/training company labels or X1-X18 headers to X1-X18.
    """
    rename_map = {}
    seen_targets = {}

    for col in data.columns:
        normalized = _normalize_label(col)
        target_code = _KEY_TO_FEATURE.get(normalized)

        if target_code:
            if target_code in seen_targets:
                raise ValueError(
                    f"Duplicate columns map to {target_code} ({FEATURE_LABELS[target_code]}): "
                    f"'{seen_targets[target_code]}' and '{col}'."
                )
            seen_targets[target_code] = col
            rename_map[col] = target_code

    return data.rename(columns=rename_map)


def validate_input(data):

    if data.empty:
        raise ValueError("The uploaded CSV is empty.")

    # Map company labels / X1-X18 headers to X1-X18
    data = map_to_x_features(data)

    # Identify missing columns
    missing_columns = [
        col for col in REQUIRED_FEATURES
        if col not in data.columns
    ]

    if missing_columns:
        missing_with_labels = [
            f"{col} ({FEATURE_LABELS[col]})" for col in missing_columns
        ]
        raise ValueError(
            "Your CSV is missing required financial features: "
            + ", ".join(missing_with_labels)
            + ". Please include all 18 features."
        )

    # Select the required columns in X1-X18 order
    data = data[REQUIRED_FEATURES].copy()

    # Convert values to numeric
    for col in REQUIRED_FEATURES:
        data[col] = pd.to_numeric(
            data[col], errors="coerce"
        )

    # Find invalid or missing values
    invalid_columns = data.columns[data.isnull().any()].tolist()

    if invalid_columns:
        invalid_with_labels = [
            f"{col} ({FEATURE_LABELS[col]})" for col in invalid_columns
        ]
        raise ValueError(
            "Missing or invalid values found in: "
            + ", ".join(invalid_with_labels)
            + ". Please correct these values and upload again."
        )

    return data


def prepare_manual_input(values):
    """
    Converts a single manual form dictionary (keyed by company label or X1-X18)
    into a validated DataFrame ready for prediction.
    """
    if not values:
        raise ValueError("No financial values were provided.")

    single_row = pd.DataFrame([values])
    return validate_input(single_row)