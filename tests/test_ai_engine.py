"""
Unit tests for Driver Behaviour AI Engine and Risk Scoring.
"""

import pytest
from ai_engine.behaviour_detector import BehaviourDetector
from ai_engine.risk_scoring import DriverRiskScorer
from ai_engine.recommendations import generate_recommendations
from ai_engine.feature_engineering import extract_features_from_telemetry, FEATURE_COLUMNS
from ai_engine.prediction import RiskPredictor


@pytest.fixture
def detector():
    return BehaviourDetector()


@pytest.fixture
def scorer():
    return DriverRiskScorer()


@pytest.fixture
def predictor():
    return RiskPredictor()


def test_overspeeding_detection(detector):
    telemetry = {
        "event_id": "test-1",
        "driver_id": "DRV-1",
        "vehicle_id": "VEH-1",
        "speed": 85.0,
        "speed_limit": 60.0,
        "acceleration": 0.5,
        "braking_force": 0.0,
        "steering_angle": 1.0
    }
    events = detector.analyze_event(telemetry)
    assert len(events) >= 1
    assert events[0]["event_type"] == "overspeeding"
    assert events[0]["severity"] in ("HIGH", "CRITICAL")


def test_harsh_braking_detection(detector):
    telemetry = {
        "event_id": "test-2",
        "driver_id": "DRV-2",
        "vehicle_id": "VEH-2",
        "speed": 35.0,
        "speed_limit": 50.0,
        "acceleration": -6.5,
        "braking_force": 90.0,
        "steering_angle": 0.0
    }
    events = detector.analyze_event(telemetry)
    assert len(events) >= 1
    assert events[0]["event_type"] == "harsh_braking"


def test_risk_scoring_penalties_and_recovery(scorer):
    driver_id = "DRV-SCORE-TEST"
    assert scorer.get_driver_profile(driver_id)["score"] == 100.0

    # Apply 2 harsh events
    mock_events = [
        {"event_type": "overspeeding", "severity": "HIGH", "score_penalty": 10.0},
        {"event_type": "harsh_braking", "severity": "HIGH", "score_penalty": 12.0}
    ]
    result = scorer.update_score_with_events(driver_id, mock_events)
    assert result["score"] < 100.0
    assert result["total_events"] == 2
    assert result["risk_level"] in ("HIGH RISK", "MEDIUM RISK", "CRITICAL RISK")

    # Safe driving recovery
    prev_score = result["score"]
    recovered = scorer.record_clean_driving(driver_id, recovery_points=2.0)
    assert recovered > prev_score


def test_recommendation_generation():
    events = [{"event_type": "harsh_braking"}, {"event_type": "overspeeding"}]
    recs = generate_recommendations(events, risk_level="HIGH RISK")
    assert len(recs) >= 2
    assert any("following distance" in r.lower() or "speed" in r.lower() for r in recs)


def test_feature_extraction():
    telemetry = {
        "speed": 75.0,
        "speed_limit": 60.0,
        "acceleration": -2.0,
        "braking_force": 40.0,
        "steering_angle": 12.0
    }
    df = extract_features_from_telemetry(telemetry)
    assert list(df.columns) == FEATURE_COLUMNS
    assert df["speed_ratio"].iloc[0] == 1.25


def test_risk_predictor_fallback(predictor):
    telemetry = {
        "speed": 95.0,
        "speed_limit": 50.0,
        "acceleration": 1.0,
        "braking_force": 0.0,
        "steering_angle": 0.0
    }
    result = predictor.predict_risk(telemetry)
    assert "risk_level" in result
    assert "confidence" in result
    assert result["risk_level"] in ("HIGH RISK", "CRITICAL RISK")
