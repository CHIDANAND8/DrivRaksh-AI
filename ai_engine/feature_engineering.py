"""
Feature Engineering and Synthetic Dataset Generation for DrivRaksh AI ML Models.
Extracts tabular kinematic features suitable for training tree-based and linear classifiers.
"""

import os
import random
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Tuple


FEATURE_COLUMNS = [
    "speed",
    "speed_limit",
    "speed_ratio",
    "speed_diff",
    "acceleration",
    "braking_force",
    "steering_angle",
    "abs_steering_angle",
    "is_accelerating",
    "is_braking"
]


def extract_features_from_telemetry(telemetry: Dict[str, Any]) -> pd.DataFrame:
    """
    Transforms a single raw telemetry event dictionary into a model-ready 1-row DataFrame.
    """
    speed = float(telemetry.get("speed", 0.0))
    limit = max(10.0, float(telemetry.get("speed_limit", 60.0)))
    accel = float(telemetry.get("acceleration", 0.0))
    brake = float(telemetry.get("braking_force", 0.0))
    steer = float(telemetry.get("steering_angle", 0.0))

    data = {
        "speed": [speed],
        "speed_limit": [limit],
        "speed_ratio": [round(speed / limit, 4)],
        "speed_diff": [round(speed - limit, 2)],
        "acceleration": [accel],
        "braking_force": [brake],
        "steering_angle": [steer],
        "abs_steering_angle": [abs(steer)],
        "is_accelerating": [1 if accel > 0.5 else 0],
        "is_braking": [1 if (brake > 10.0 or accel < -0.5) else 0]
    }
    return pd.DataFrame(data)[FEATURE_COLUMNS]


def generate_synthetic_driving_dataset(num_samples: int = 3000, seed: int = 42) -> pd.DataFrame:
    """
    Synthesizes realistic labelled telemetry data with corresponding ground truth risk levels:
    - 0: LOW RISK
    - 1: MEDIUM RISK
    - 2: HIGH RISK
    - 3: CRITICAL RISK
    """
    np.random.seed(seed)
    random.seed(seed)

    records = []

    for _ in range(num_samples):
        # Sample realistic scenario distributions: 60% normal, 40% risky infractions
        scenario = random.choices(
            ["normal", "overspeeding", "harsh_braking", "aggressive_accel", "sharp_turn"],
            weights=[0.60, 0.15, 0.10, 0.10, 0.05]
        )[0]

        limit = float(random.choice([40, 50, 60, 80, 100]))

        if scenario == "normal":
            speed = float(np.random.uniform(limit * 0.6, limit * 0.95))
            accel = float(np.random.normal(0.0, 0.8))
            brake = float(np.random.uniform(0.0, 15.0) if accel < 0 else 0.0)
            steer = float(np.random.normal(0.0, 4.0))
            label = 0  # LOW RISK

        elif scenario == "overspeeding":
            overshoot = np.random.uniform(1.15, 1.6)
            speed = float(limit * overshoot)
            accel = float(np.random.uniform(0.5, 2.5))
            brake = 0.0
            steer = float(np.random.normal(0.0, 5.0))
            label = 3 if overshoot > 1.35 else 2  # CRITICAL or HIGH

        elif scenario == "harsh_braking":
            speed = float(np.random.uniform(30, 90))
            accel = float(np.random.uniform(-8.5, -4.5))
            brake = float(np.random.uniform(70.0, 100.0))
            steer = float(np.random.normal(0.0, 8.0))
            label = 3 if accel < -6.5 else 2  # CRITICAL or HIGH

        elif scenario == "aggressive_accel":
            speed = float(np.random.uniform(20, 80))
            accel = float(np.random.uniform(3.8, 6.5))
            brake = 0.0
            steer = float(np.random.normal(0.0, 6.0))
            label = 1 if accel < 4.8 else 2  # MEDIUM or HIGH

        elif scenario == "sharp_turn":
            speed = float(np.random.uniform(35, 75))
            accel = float(np.random.normal(0.0, 1.0))
            brake = float(np.random.uniform(0.0, 20.0))
            steer = float(random.choice([-1, 1]) * np.random.uniform(40.0, 85.0))
            label = 2  # HIGH RISK

        records.append({
            "speed": round(speed, 2),
            "speed_limit": round(limit, 1),
            "speed_ratio": round(speed / limit, 4),
            "speed_diff": round(speed - limit, 2),
            "acceleration": round(accel, 2),
            "braking_force": round(brake, 1),
            "steering_angle": round(steer, 2),
            "abs_steering_angle": round(abs(steer), 2),
            "is_accelerating": 1 if accel > 0.5 else 0,
            "is_braking": 1 if (brake > 10.0 or accel < -0.5) else 0,
            "risk_label": label
        })

    return pd.DataFrame(records)
