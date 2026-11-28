"""
Unit and integration tests for FastAPI backend and PostgreSQL/SQLite database models.
"""

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from database.connection import init_db

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_database():
    init_db()


def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "DrivRaksh" in data["service"]


def test_system_status():
    response = client.get("/api/system/status")
    assert response.status_code == 200
    data = response.json()
    assert "condense_mode" in data
    assert "topics" in data


def test_telemetry_post_and_get():
    telemetry_payload = {
        "event_id": "test-uuid-999",
        "driver_id": "DRV-API-TEST",
        "vehicle_id": "VEH-API-TEST",
        "timestamp": "2026-11-28T13:40:00Z",
        "speed": 62.5,
        "speed_limit": 60.0,
        "acceleration": 0.2,
        "braking_force": 0.0,
        "steering_angle": -1.5,
        "latitude": 12.9716,
        "longitude": 77.5946,
        "scenario_type": "normal"
    }

    # Post Telemetry
    post_resp = client.post("/api/telemetry", json=telemetry_payload)
    assert post_resp.status_code == 201
    created = post_resp.json()
    assert created["event_id"] == "test-uuid-999"

    # Query Telemetry list
    get_resp = client.get("/api/telemetry?limit=10")
    assert get_resp.status_code == 200
    records = get_resp.json()
    assert len(records) >= 1
    assert any(r["event_id"] == "test-uuid-999" for r in records)


def test_vehicles_and_drivers_list():
    veh_resp = client.get("/api/vehicles")
    assert veh_resp.status_code == 200
    assert isinstance(veh_resp.json(), list)

    drv_resp = client.get("/api/drivers")
    assert drv_resp.status_code == 200
    assert isinstance(drv_resp.json(), list)


def test_analytics_overview():
    resp = client.get("/api/analytics/overview")
    assert resp.status_code == 200
    overview = resp.json()
    assert "total_vehicles" in overview
    assert "average_safety_score" in overview
    assert "streaming_mode" in overview
