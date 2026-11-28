"""
Standalone verification script for Phase 4: AI Driver Behaviour & Risk Engine.
Validates rule-based detection, rolling risk scoring, recommendations, and ML prediction.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from ai_engine.behaviour_detector import BehaviourDetector
from ai_engine.risk_scoring import DriverRiskScorer
from ai_engine.recommendations import generate_recommendations
from ai_engine.prediction import RiskPredictor
from producer.vehicle_simulator import VehicleSimulator


def run_phase_4_verification():
    print("================================================================")
    print("   DrivRaksh AI — Phase 4: AI Engine & Risk Scoring Test       ")
    print("================================================================")

    detector = BehaviourDetector()
    scorer = DriverRiskScorer()
    predictor = RiskPredictor()

    sim = VehicleSimulator(driver_id="DRV-AI-VERIFY", vehicle_id="VEH-AI-VERIFY", seed=456)

    # 1. Test Rule-based Detection
    print("\n--- 1. Testing Rule-based Behaviour Detection ---")
    scenarios = ["normal", "overspeeding", "harsh_braking", "aggressive_acceleration", "sharp_turning"]
    all_detected_events = []

    for sc in scenarios:
        telemetry = sim.generate_event(scenario=sc)
        events = detector.analyze_event(telemetry)
        all_detected_events.extend(events)
        print(f"Scenario: {sc:24} => Detected: {len(events)} event(s)")
        for ev in events:
            print(f"   - Type: {ev['event_type']} | Severity: {ev['severity']} | Penalty: {ev['score_penalty']} pts | Details: {ev['details']}")

    assert len(all_detected_events) >= 4, "Expected detections for at least all unsafe scenarios"

    # 2. Test Driver Safety Scoring & Dynamic Degradation
    print("\n--- 2. Testing Dynamic Driver Safety Scoring ---")
    driver_id = "DRV-AI-VERIFY"
    score_result = scorer.update_score_with_events(driver_id, all_detected_events)
    print(f"Initial Score: 100.0 => Current Score: {score_result['score']} | Risk Level: {score_result['risk_level']}")
    assert score_result["score"] < 100.0, "Score should have degraded after unsafe events"

    # Safe cruising recovery
    recovered = scorer.record_clean_driving(driver_id, recovery_points=1.5)
    print(f"Score after clean driving recovery: {recovered}")
    assert recovered > score_result["score"], "Clean driving did not recover points"

    # 3. Test Safety Recommendations
    print("\n--- 3. Testing Contextual Safety Recommendations ---")
    recommendations = generate_recommendations(all_detected_events, score_result["risk_level"])
    assert len(recommendations) > 0, "No recommendations generated"
    for idx, rec in enumerate(recommendations, 1):
        print(f"   [{idx}] {rec}")

    # 4. Test ML Risk Predictor
    print("\n--- 4. Testing ML Risk Prediction & Fallback Pipeline ---")
    dangerous_telemetry = {
        "speed": 105.0,
        "speed_limit": 60.0,
        "acceleration": 2.5,
        "braking_force": 0.0,
        "steering_angle": -5.0
    }
    pred = predictor.predict_risk(dangerous_telemetry)
    print(f"Prediction: {pred['risk_level']} | Confidence: {pred['confidence']} | ML Mode: {pred.get('is_ml_prediction')}")
    assert pred["risk_level"] in ("HIGH RISK", "CRITICAL RISK"), "ML predictor misclassified high overspeeding"

    print("\n>>> PHASE 4 VERIFICATION PASSED SUCCESSFULLY! <<<\n")


if __name__ == "__main__":
    run_phase_4_verification()
