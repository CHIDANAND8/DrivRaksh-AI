"""
Unit and integration tests for Kafka and Condense multi-mode streaming integration.
Tests producer emissions, consumer polling, schema validation, and duplicate rejection.
"""

import pytest
from producer.kafka_producer import DrivRakshProducer
from consumer.kafka_consumer import DrivRakshConsumer
from consumer.event_processor import EventProcessor
from producer.vehicle_simulator import VehicleSimulator


@pytest.fixture
def mock_producer():
    return DrivRakshProducer(mode="mock")


@pytest.fixture
def mock_consumer():
    return DrivRakshConsumer(topics=["test_telemetry"], mode="mock")


@pytest.fixture
def processor():
    return EventProcessor()


def test_producer_send_and_consumer_poll(mock_producer, mock_consumer):
    sim = VehicleSimulator(driver_id="DRV-TEST-STREAM", vehicle_id="VEH-TEST-STREAM", seed=77)
    event = sim.generate_event(scenario="normal")

    # Send message to mock stream
    success = mock_producer.send_event(topic="test_telemetry", event=event)
    assert success is True

    # Poll from mock consumer
    messages = mock_consumer.poll_messages(max_batch=5)
    assert len(messages) == 1
    received = messages[0]

    assert received["topic"] == "test_telemetry"
    assert received["data"]["event_id"] == event["event_id"]
    assert received["data"]["driver_id"] == "DRV-TEST-STREAM"
    assert received["data"]["speed"] == event["speed"]


def test_event_processor_validation(processor):
    sim = VehicleSimulator(driver_id="DRV-VAL", vehicle_id="VEH-VAL", seed=88)
    valid_event = sim.generate_event(scenario="normal")

    # Validate correct event
    is_valid, err = processor.validate_telemetry(valid_event)
    assert is_valid is True
    assert err is None

    # Duplicate rejection test
    is_dup, dup_err = processor.validate_telemetry(valid_event)
    assert is_dup is False
    assert "Duplicate" in dup_err

    # Missing field test
    invalid_event = {"driver_id": "DRV-BAD", "speed": 50.0}
    is_bad, bad_err = processor.validate_telemetry(invalid_event)
    assert is_bad is False
    assert "Missing" in bad_err
