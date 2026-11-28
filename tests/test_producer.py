"""
Unit test for Vehicle Telemetry Simulator.
"""

import os
import json
import pytest
from producer.vehicle_simulator import VehicleSimulator, FleetSimulator, SCENARIOS


@pytest.fixture
def telemetry_schema():
    schema_path = os.path.join(os.path.dirname(__file__), "..", "schemas", "telemetry_schema.json")
    with open(schema_path, "r", encoding="utf-8") as f:
        return json.load(f)


def test_vehicle_simulator_single_event(telemetry_schema):
    sim = VehicleSimulator(driver_id="DRV-001", vehicle_id="VEH-001", seed=42)
    event = sim.generate_event(scenario="normal")
    
    for req in telemetry_schema["required"]:
        assert req in event
        assert event[req] is not None
        
    assert event["driver_id"] == "DRV-001"
    assert event["vehicle_id"] == "VEH-001"
    assert isinstance(event["speed"], float)
    assert isinstance(event["latitude"], float)
    assert isinstance(event["longitude"], float)


@pytest.mark.parametrize("scenario", SCENARIOS)
def test_all_scenarios(scenario, telemetry_schema):
    sim = VehicleSimulator(driver_id="DRV-002", vehicle_id="VEH-002", seed=99)
    event = sim.generate_event(scenario=scenario)
    
    for req in telemetry_schema["required"]:
        assert req in event

    if scenario == "overspeeding":
        assert event["speed"] > 0
    elif scenario == "harsh_braking":
        assert event["braking_force"] > 0
    elif scenario == "aggressive_acceleration":
        assert event["acceleration"] > 0
    elif scenario == "sharp_turning":
        assert abs(event["steering_angle"]) >= 35.0


def test_fleet_simulator(telemetry_schema):
    fleet = FleetSimulator(fleet_size=3, base_seed=10)
    snapshot = fleet.generate_fleet_snapshot()
    
    assert len(snapshot) == 3
    for ev in snapshot:
        for req in telemetry_schema["required"]:
            assert req in ev
