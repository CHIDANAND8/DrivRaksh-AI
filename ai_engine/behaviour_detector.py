"""
Rule-Based Driver Behaviour Detection Engine for DrivRaksh AI.

Analyzes real-time telemetry events and identifies unsafe driving patterns:
1. Overspeeding
2. Harsh Braking
3. Aggressive Acceleration
4. Sharp Turning

Features:
- Configurable threshold parameters via settings.py
- Event classification with severity (LOW, MEDIUM, HIGH, CRITICAL)
- Score penalty calculations
- Detailed diagnostic metadata for auditability
"""

import uuid
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from config.settings import settings
from config.logging_config import app_logger


class BehaviourDetector:
    """
    Evaluates individual telemetry packets against configured driving rules.
    """

    def __init__(
        self,
        overspeed_ratio: Optional[float] = None,
        harsh_brake_ms2: Optional[float] = None,
        harsh_accel_ms2: Optional[float] = None,
        sharp_turn_deg: Optional[float] = None
    ):
        self.overspeed_ratio = overspeed_ratio or settings.OVERSPEED_THRESHOLD_PERCENT
        self.harsh_brake_ms2 = harsh_brake_ms2 or settings.HARSH_BRAKE_THRESHOLD_MS2
        self.harsh_accel_ms2 = harsh_accel_ms2 or settings.HARSH_ACCEL_THRESHOLD_MS2
        self.sharp_turn_deg = sharp_turn_deg or settings.SHARP_TURN_THRESHOLD_DEG

    def analyze_event(self, telemetry: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Scans a telemetry event and returns a list of detected unsafe driving event records.
        """
        detected_events = []
        speed = float(telemetry.get("speed", 0.0))
        speed_limit = float(telemetry.get("speed_limit", 60.0))
        accel = float(telemetry.get("acceleration", 0.0))
        brake_force = float(telemetry.get("braking_force", 0.0))
        steering = float(telemetry.get("steering_angle", 0.0))
        event_id = telemetry.get("event_id")
        driver_id = telemetry.get("driver_id")
        vehicle_id = telemetry.get("vehicle_id")
        timestamp = telemetry.get("timestamp") or datetime.now(timezone.utc).isoformat()
        lat = telemetry.get("latitude", 0.0)
        lon = telemetry.get("longitude", 0.0)

        # 1. Overspeeding Rule
        effective_limit = speed_limit * self.overspeed_ratio
        if speed > effective_limit:
            overshoot = speed - speed_limit
            if overshoot > 30.0:
                severity = "CRITICAL"
                penalty = 15.0
            elif overshoot > 15.0:
                severity = "HIGH"
                penalty = 10.0
            else:
                severity = "MEDIUM"
                penalty = 5.0

            detected_events.append({
                "event_id": str(uuid.uuid4()),
                "telemetry_event_id": event_id,
                "driver_id": driver_id,
                "vehicle_id": vehicle_id,
                "timestamp": timestamp,
                "event_type": "overspeeding",
                "severity": severity,
                "metric_value": round(speed, 2),
                "threshold_value": round(effective_limit, 2),
                "score_penalty": penalty,
                "latitude": lat,
                "longitude": lon,
                "details": f"Speed {speed} km/h exceeded limit {speed_limit} km/h by {round(overshoot, 1)} km/h"
            })

        # 2. Harsh Braking Rule
        if accel <= self.harsh_brake_ms2 or (brake_force >= 75.0 and accel < -3.0):
            if accel <= -7.0 or brake_force >= 90.0:
                severity = "CRITICAL"
                penalty = 18.0
            elif accel <= -5.5:
                severity = "HIGH"
                penalty = 12.0
            else:
                severity = "MEDIUM"
                penalty = 7.0

            detected_events.append({
                "event_id": str(uuid.uuid4()),
                "telemetry_event_id": event_id,
                "driver_id": driver_id,
                "vehicle_id": vehicle_id,
                "timestamp": timestamp,
                "event_type": "harsh_braking",
                "severity": severity,
                "metric_value": round(accel, 2),
                "threshold_value": self.harsh_brake_ms2,
                "score_penalty": penalty,
                "latitude": lat,
                "longitude": lon,
                "details": f"Deceleration of {accel} m/s^2 with {brake_force}% brake application"
            })

        # 3. Aggressive Acceleration Rule
        if accel >= self.harsh_accel_ms2:
            if accel >= 5.5:
                severity = "HIGH"
                penalty = 10.0
            else:
                severity = "MEDIUM"
                penalty = 6.0

            detected_events.append({
                "event_id": str(uuid.uuid4()),
                "telemetry_event_id": event_id,
                "driver_id": driver_id,
                "vehicle_id": vehicle_id,
                "timestamp": timestamp,
                "event_type": "aggressive_acceleration",
                "severity": severity,
                "metric_value": round(accel, 2),
                "threshold_value": self.harsh_accel_ms2,
                "score_penalty": penalty,
                "latitude": lat,
                "longitude": lon,
                "details": f"Rapid acceleration spike of {accel} m/s^2"
            })

        # 4. Sharp Turning Rule
        abs_steering = abs(steering)
        if abs_steering >= self.sharp_turn_deg and speed > 20.0:
            if abs_steering >= 65.0:
                severity = "HIGH"
                penalty = 10.0
            else:
                severity = "MEDIUM"
                penalty = 5.0

            detected_events.append({
                "event_id": str(uuid.uuid4()),
                "telemetry_event_id": event_id,
                "driver_id": driver_id,
                "vehicle_id": vehicle_id,
                "timestamp": timestamp,
                "event_type": "sharp_turning",
                "severity": severity,
                "metric_value": round(steering, 2),
                "threshold_value": self.sharp_turn_deg,
                "score_penalty": penalty,
                "latitude": lat,
                "longitude": lon,
                "details": f"Sharp steering angle of {steering} deg at {speed} km/h"
            })

        return detected_events
