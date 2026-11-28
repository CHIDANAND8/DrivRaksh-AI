"""
Standalone verification script for Phase 5 & 6: FastAPI Backend and Database.
Tests endpoint contracts, ORM persistence, health, and fleet overview.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from backend.main import app
from database.connection import init_db

client = TestClient(app)


def run_phase_5_and_6_verification():
    print("===================================================================")
    print("  DrivRaksh AI — Phase 5 & 6: FastAPI Backend & Database Test     ")
    print("===================================================================")

    init_db()

    # 1. Health & Status
    print("\n--- 1. Testing Health and System Endpoints ---")
    health = client.get("/health").json()
    print(f"[OK] /health => status: {health['status']} | service: {health['service']} | mode: {health['streaming_mode']}")
    assert health["status"] == "healthy"

    status = client.get("/api/system/status").json()
    print(f"[OK] /api/system/status => topics configured: {list(status['topics'].keys())}")

    # 2. Ingest and query telemetry
    print("\n--- 2. Testing Telemetry Ingestion (POST /api/telemetry) ---")
    telemetry_data = {
        "event_id": "verify-uuid-101",
        "driver_id": "DRV-1001",
        "vehicle_id": "VEH-501",
        "timestamp": "2026-11-28T13:40:00Z",
        "speed": 75.0,
        "speed_limit": 60.0,
        "acceleration": 1.2,
        "braking_force": 0.0,
        "steering_angle": 2.0,
        "latitude": 12.9716,
        "longitude": 77.5946,
        "scenario_type": "overspeeding"
    }
    resp = client.post("/api/telemetry", json=telemetry_data)
    assert resp.status_code == 201, f"Failed POST /api/telemetry: {resp.text}"
    print(f"[OK] Ingested telemetry ID: {resp.json()['event_id']} (speed: {resp.json()['speed']} km/h)")

    # 3. Query vehicles and drivers
    print("\n--- 3. Testing Vehicles & Drivers Endpoints ---")
    vehs = client.get("/api/vehicles").json()
    print(f"[OK] /api/vehicles returned {len(vehs)} vehicle(s)")
    assert len(vehs) >= 1

    drvs = client.get("/api/drivers").json()
    print(f"[OK] /api/drivers returned {len(drvs)} driver(s)")
    assert len(drvs) >= 1

    # 4. Analytics Overview
    print("\n--- 4. Testing Fleet Analytics Overview ---")
    overview = client.get("/api/analytics/overview").json()
    print(f"[OK] /api/analytics/overview => Total Vehicles: {overview['total_vehicles']} | Avg Score: {overview['average_safety_score']} | Mode: {overview['streaming_mode']}")
    assert overview["total_vehicles"] >= 1

    print("\n>>> PHASES 5 & 6 VERIFICATION PASSED SUCCESSFULLY! <<<\n")


if __name__ == "__main__":
    run_phase_5_and_6_verification()
