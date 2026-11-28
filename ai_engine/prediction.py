"""
Prediction Pipeline for DrivRaksh AI Machine Learning Models.

Loads serialized model artifact from models/driver_risk_model.joblib.
Provides single-event and batch inference with automatic fallback to rule-based classification
when the model artifact is missing or during cold starts.
"""

import os
import joblib
import pandas as pd
from typing import Dict, Any, Optional

from ai_engine.feature_engineering import extract_features_from_telemetry, FEATURE_COLUMNS
from config.logging_config import app_logger

MODEL_PATH = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    "models",
    "driver_risk_model.joblib"
)

LABEL_MAPPING = {
    0: "LOW RISK",
    1: "MEDIUM RISK",
    2: "HIGH RISK",
    3: "CRITICAL RISK"
}


class RiskPredictor:
    """
    Inference orchestrator for ML-based driver risk classification.
    """

    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path or MODEL_PATH
        self.model = None
        self._load_model()

    def _load_model(self):
        if os.path.exists(self.model_path):
            try:
                self.model = joblib.load(self.model_path)
                app_logger.info(f"Loaded ML model successfully from {self.model_path}")
            except Exception as e:
                app_logger.warning(f"Failed to load ML model ({e}). Fallback to rule engine enabled.")
        else:
            app_logger.info(f"Model file not found at {self.model_path}. Will use heuristic fallback.")

    def predict_risk(self, telemetry: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs ML prediction over input telemetry event.
        Returns predicted label, probability distribution, and confidence.
        """
        if self.model is None:
            # Heuristic fallback if model not trained yet
            return self._heuristic_prediction(telemetry)

        try:
            X = extract_features_from_telemetry(telemetry)
            pred_idx = int(self.model.predict(X)[0])
            probs = self.model.predict_proba(X)[0].tolist()

            risk_level = LABEL_MAPPING.get(pred_idx, "UNKNOWN")
            confidence = round(max(probs), 4)

            return {
                "risk_level": risk_level,
                "confidence": confidence,
                "probabilities": {
                    LABEL_MAPPING[i]: round(probs[i], 4) for i in range(len(probs))
                },
                "is_ml_prediction": True
            }
        except Exception as e:
            app_logger.warning(f"Inference error ({e}). Returning heuristic fallback.")
            return self._heuristic_prediction(telemetry)

    @staticmethod
    def _heuristic_prediction(telemetry: Dict[str, Any]) -> Dict[str, Any]:
        speed = float(telemetry.get("speed", 0.0))
        limit = float(telemetry.get("speed_limit", 60.0))
        accel = float(telemetry.get("acceleration", 0.0))

        if speed > limit * 1.3 or accel < -6.0:
            level = "CRITICAL RISK"
        elif speed > limit * 1.1 or accel < -4.5 or accel > 4.0:
            level = "HIGH RISK"
        elif speed > limit or abs(accel) > 3.0:
            level = "MEDIUM RISK"
        else:
            level = "LOW RISK"

        return {
            "risk_level": level,
            "confidence": 0.85,
            "probabilities": {level: 0.85},
            "is_ml_prediction": False
        }
