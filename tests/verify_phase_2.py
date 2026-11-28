"""
Standalone verification script for Phase 2: Vehicle Telemetry Simulator.
Validates telemetry events against schemas/telemetry_schema.json across all scenarios.
"""

import json
import os
import sys

# Ensure root directory is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from producer.vehicle_simulator import VehicleSimulator, FleetSimulator, SCENARIOS


def validate_event_structure(event: dict, required_fields: list) -> bool:
    """Validates that all expected fields are present with correct non-null types."""
    for field in required_fields:
        if field not in event:
            print(f"FAILED: Missing field '{field}' in event: {event}")
            return False
        if event[field] is None:
            print(f"FAILED: Field '{field}' is None in event: {event}")
            return False
    return True


def run_phase_2_verification():
    print("==========================================================")
    print("  DrivRaksh AI — Phase 2: Vehicle Simulator Verification  ")
    print("==========================================================")

    # 1. Load telemetry schema
    schema_path = os.path.join(os.path.dirname(__file__), "..", "schemas", "telemetry_schema.json")
    with open(schema_path, "r", encoding="utf-8") as f:
        schema = json.load(f)
    required_fields = schema.get("required", [])
    print(f"Loaded schema: {schema.get('title')} with {len(required_fields)} required fields.")

    # 2. Test individual scenarios on a single vehicle
    sim = VehicleSimulator(driver_id="DRV-TEST", vehicle_id="VEH-TEST", seed=100)
    
    print("\n--- Testing Individual Scenarios ---")
    for scenario in SCENARIOS:
        event = sim.generate_event(scenario=scenario, dt_seconds=1.0)
        assert validate_event_structure(event, required_fields), f"Event structure invalid for scenario '{scenario}'"

        # Verify scenario-specific characteristics
        if scenario == "overspeeding":
            assert event["speed"] > event["speed_limit"] * 1.05 or event["acceleration"] > 0, "Overspeeding physics did not accelerate/exceed limit"
        elif scenario == "harsh_braking":
            assert event["acceleration"] < -3.0 or event["braking_force"] > 60.0, "Harsh braking values not within aggressive threshold"
        elif scenario == "aggressive_acceleration":
            assert event["acceleration"] > 3.0, "Aggressive acceleration did not reach threshold"
        elif scenario == "sharp_turning":
            assert abs(event["steering_angle"]) >= 35.0, "Sharp turn angle was below 35 degrees"

        print(f"[OK] Scenario '{scenario:24}' => Speed: {event['speed']:5.1f} km/h (Limit {event['speed_limit']}), Accel: {event['acceleration']:5.2f} m/s^2, Brake: {event['braking_force']:4.1f}%, Steer: {event['steering_angle']:5.1f} deg")

    # 3. Test fleet snapshot generation
    print("\n--- Testing Fleet Simulator Snapshot ---")
    fleet = FleetSimulator(fleet_size=5, base_seed=42)
    snapshot = fleet.generate_fleet_snapshot()
    assert len(snapshot) == 5, f"Expected 5 fleet events, got {len(snapshot)}"
    for ev in snapshot:
        assert validate_event_structure(ev, required_fields)
        print(f"[OK] Vehicle: {ev['vehicle_id']} | Driver: {ev['driver_id']} | Lat/Lon: ({ev['latitude']}, {ev['longitude']}) | Speed: {ev['speed']} km/h")

    # 4. Save sample telemetry to data/sample/telemetry_sample.json
    sample_file = os.path.join(os.path.dirname(__file__), "..", "data", "sample", "telemetry_sample.json")
    with open(sample_file, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, indent=2)
    print(f"\n[OK] Sample batch written to: {sample_file}")
    print("\n>>> PHASE 2 VERIFICATION PASSED SUCCESSFULLY! <<<\n")


if __name__ == "__main__":
    run_phase_2_verification()
