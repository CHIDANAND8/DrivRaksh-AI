"""
End-to-End Pipeline Integration Test for DrivRaksh AI.
Verifies Simulator -> Producer -> Kafka/Condense -> Consumer -> AI Engine -> DB -> API.
"""

import pytest
from fastapi.testclient import TestClient
from backend.main import app
from consumer.pipeline_worker import StreamPipelineWorker
from producer.vehicle_simulator import VehicleSimulator

client = TestClient(app)


def test_full_pipeline_overspeeding_flow():
    # 1. Setup Worker and Simulator
    worker = StreamPipelineWorker(mode="mock")
    sim = VehicleSimulator(driver_id="DRV-E2E-1", vehicle_id="VEH-E2E-1", seed=700)

    # 2. Simulate dangerous overspeeding
    event = sim.generate_event(scenario="overspeeding")
    assert event["scenario_type"] == "overspeeding"

    # 3. Process event through worker pipeline
    result = worker.process_telemetry_event(event)
    assert result["status"] == "processed"
    assert result["detected_events_count"] >= 1
    assert result["current_score"] < 100.0

    # 4. Verify data via FastAPI Backend Endpoints
    # Check driver score updated
    drv_resp = client.get(f"/api/drivers/DRV-E2E-1/risk")
    assert drv_resp.status_code == 200
    drv_data = drv_resp.json()
    assert drv_data["driver_id"] == "DRV-E2E-1"
    assert drv_data["safety_score"] < 100.0

    # Check alert was created
    alerts_resp = client.get("/api/alerts?limit=10")
    assert alerts_resp.status_code == 200
    alerts = alerts_resp.json()
    assert any(a["driver_id"] == "DRV-E2E-1" for a in alerts)


def test_full_pipeline_normal_driving_flow():
    worker = StreamPipelineWorker(mode="mock")
    sim = VehicleSimulator(driver_id="DRV-E2E-SAFE", vehicle_id="VEH-E2E-SAFE", seed=701)

    # Simulate normal driving
    event = sim.generate_event(scenario="normal")
    result = worker.process_telemetry_event(event)

    assert result["status"] == "processed"
    assert result["detected_events_count"] == 0
    assert result["current_score"] == 100.0
