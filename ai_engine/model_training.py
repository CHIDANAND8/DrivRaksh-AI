"""
Machine Learning Model Training Pipeline for DrivRaksh AI.

Trains a Random Forest / Gradient Boosting classifier on synthetic telemetry features.
Evaluates accuracy, precision, recall, F1-score, and confusion matrix.
Serializes trained models using Joblib into models/driver_risk_model.joblib.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score

from ai_engine.feature_engineering import generate_synthetic_driving_dataset, FEATURE_COLUMNS
from config.logging_config import app_logger


MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")
MODEL_PATH = os.path.join(MODEL_DIR, "driver_risk_model.joblib")
METRICS_PATH = os.path.join(MODEL_DIR, "model_metrics.json")

LABEL_MAPPING = {
    0: "LOW RISK",
    1: "MEDIUM RISK",
    2: "HIGH RISK",
    3: "CRITICAL RISK"
}


def train_driver_risk_model(num_samples: int = 3000) -> Dict[str, Any]:
    """
    Executes end-to-end training, evaluation, and serialization.
    """
    app_logger.info("Generating synthetic driving dataset for model training...")
    df = generate_synthetic_driving_dataset(num_samples=num_samples, seed=42)

    X = df[FEATURE_COLUMNS]
    y = df["risk_label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    app_logger.info(f"Training RandomForestClassifier on {len(X_train)} samples...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        random_state=42,
        class_weight="balanced"
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    accuracy = float(accuracy_score(y_test, y_pred))
    report = classification_report(y_test, y_pred, output_dict=True)
    conf_mat = confusion_matrix(y_test, y_pred).tolist()

    app_logger.info(f"Model Training Completed. Test Accuracy: {accuracy * 100:.2f}%")

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    app_logger.info(f"Serialized model artifact to: {MODEL_PATH}")

    metrics = {
        "accuracy": accuracy,
        "classification_report": report,
        "confusion_matrix": conf_mat,
        "feature_importances": dict(zip(FEATURE_COLUMNS, model.feature_importances_.tolist())),
        "classes": LABEL_MAPPING
    }

    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    return metrics


if __name__ == "__main__":
    train_driver_risk_model()
