"""
Standalone verification script for Phase 3: Condense & Kafka Integration.
Verifies producer-consumer roundtrip, schema validation, and multi-mode support.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from producer.kafka_producer import DrivRakshProducer
from consumer.kafka_consumer import DrivRakshConsumer
from consumer.event_processor import EventProcessor
from producer.vehicle_simulator import VehicleSimulator


def run_phase_3_verification():
    print("==============================================================")
    print("  DrivRaksh AI — Phase 3: Condense & Kafka Integration Test   ")
    print("==============================================================")

    # 1. Initialize Producer and Consumer in mock mode for guaranteed isolated execution
    topic = "vehicle_telemetry"
    producer = DrivRakshProducer(mode="mock")
    consumer = DrivRakshConsumer(topics=[topic], mode="mock")
    processor = EventProcessor()

    print(f"[OK] Producer active in mode: {producer.mode}")
    print(f"[OK] Consumer active on topic '{topic}' in mode: {consumer.mode}")

    # 2. Produce test telemetry events across all scenarios
    sim = VehicleSimulator(driver_id="DRV-KAFKA-TEST", vehicle_id="VEH-KAFKA-TEST", seed=123)
    scenarios = ["normal", "overspeeding", "harsh_braking", "aggressive_acceleration", "sharp_turning"]
    
    print("\n--- Publishing Telemetry Events to Stream ---")
    produced_events = []
    for sc in scenarios:
        event = sim.generate_event(scenario=sc)
        ok = producer.send_event(topic=topic, event=event)
        assert ok, f"Failed to send event for scenario {sc}"
        produced_events.append(event)
        print(f"[PRODUCED] Scenario: {sc:24} | Event ID: {event['event_id']}")

    # 3. Consume events and validate through EventProcessor
    print("\n--- Consuming and Validating Events from Stream ---")
    polled = consumer.poll_messages(max_batch=10)
    assert len(polled) == len(scenarios), f"Expected {len(scenarios)} messages, received {len(polled)}"

    for msg in polled:
        data = msg["data"]
        is_valid, err = processor.validate_telemetry(data)
        assert is_valid, f"Validation failed for event {data.get('event_id')}: {err}"
        print(f"[CONSUMED & VALIDATED] Topic: {msg['topic']} | Event ID: {data['event_id']} | Scenario: {data['scenario_type']} | Speed: {data['speed']} km/h")

    # 4. Verify duplicate message detection
    print("\n--- Testing Duplicate Protection ---")
    first_event = produced_events[0]
    is_dup_valid, dup_err = processor.validate_telemetry(first_event)
    assert not is_dup_valid, "EventProcessor failed to catch duplicate event_id"
    print(f"[OK] Duplicate correctly rejected with message: '{dup_err}'")

    print("\n>>> PHASE 3 VERIFICATION PASSED SUCCESSFULLY! <<<\n")


if __name__ == "__main__":
    run_phase_3_verification()
