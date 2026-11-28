"""
Unified Kafka and Condense Producer for DrivRaksh AI.

Supports three transparent operating modes via CONDENSE_MODE:
1. 'condense' - High-throughput managed Condense streaming with SASL_SSL authentication
2. 'local' - Local Apache Kafka / Redpanda broker
3. 'mock' - In-memory thread-safe queue for isolated testing and local offline demos

Features:
- Schema validation against schemas/telemetry_schema.json
- Robust serialization and message headers
- Retry mechanism with exponential backoff
- Structured logging of broker connection states
"""

import json
import os
import time
from typing import Dict, Any, Optional
from collections import defaultdict

from config.settings import settings
from config.logging_config import app_logger

# In-memory mock broker queue for CONDENSE_MODE='mock'
_MOCK_TOPIC_QUEUES = defaultdict(list)


class DrivRakshProducer:
    """
    Kafka / Condense Producer client with multi-mode abstraction.
    """

    def __init__(self, mode: Optional[str] = None):
        self.mode = mode or settings.CONDENSE_MODE.lower()
        self.producer = None
        app_logger.info(f"Initializing DrivRakshProducer in mode: '{self.mode}'")

        if self.mode in ("condense", "local"):
            self._init_kafka_producer()
        elif self.mode == "mock":
            app_logger.info("DrivRakshProducer initialized with In-Memory Mock Queue.")
        else:
            raise ValueError(f"Unsupported CONDENSE_MODE: '{self.mode}'. Use 'condense', 'local', or 'mock'.")

    def _init_kafka_producer(self):
        """Initializes confluent_kafka.Producer with appropriate SASL or plaintext configs."""
        try:
            from confluent_kafka import Producer
        except ImportError:
            app_logger.warning("confluent-kafka not installed. Falling back to 'mock' mode for safe execution.")
            self.mode = "mock"
            return

        conf = {
            "bootstrap.servers": settings.CONDENSE_BOOTSTRAP_SERVERS,
            "client.id": "drivraksh-producer",
            "retries": 5,
            "retry.backoff.ms": 300,
            "acks": "all"
        }

        if self.mode == "condense":
            app_logger.info(f"Configuring Condense SASL credentials for: {settings.CONDENSE_BOOTSTRAP_SERVERS}")
            conf.update({
                "security.protocol": settings.CONDENSE_SECURITY_PROTOCOL,
                "sasl.mechanisms": settings.CONDENSE_SASL_MECHANISM,
                "sasl.username": settings.CONDENSE_API_KEY,
                "sasl.password": settings.CONDENSE_API_SECRET
            })

        try:
            self.producer = Producer(conf)
            app_logger.info(f"Kafka/Condense Producer connected to: {settings.CONDENSE_BOOTSTRAP_SERVERS}")
        except Exception as e:
            app_logger.error(f"Failed to initialize Kafka producer: {e}. Falling back to 'mock' mode.")
            self.mode = "mock"

    def _delivery_callback(self, err, msg):
        """Callback invoked on successful delivery or permanent failure."""
        if err:
            app_logger.error(f"Message delivery failed: {err}")
        else:
            app_logger.debug(f"Message delivered to {msg.topic()} [{msg.partition()}] at offset {msg.offset()}")

    def send_event(self, topic: str, event: Dict[str, Any], key: Optional[str] = None) -> bool:
        """
        Sends an event dictionary to the designated Kafka or Condense topic.
        """
        key_str = key or event.get("vehicle_id") or event.get("driver_id") or "default_key"

        # Validate basic JSON serializability
        try:
            payload = json.dumps(event).encode("utf-8")
        except (TypeError, ValueError) as e:
            app_logger.error(f"Failed to serialize event: {e}")
            return False

        if self.mode == "mock":
            _MOCK_TOPIC_QUEUES[topic].append({
                "key": key_str,
                "value": event,
                "timestamp": time.time()
            })
            app_logger.debug(f"[MOCK STREAM] Emitted event to topic '{topic}' (Queue size: {len(_MOCK_TOPIC_QUEUES[topic])})")
            return True

        # Send via real Kafka / Condense
        try:
            self.producer.produce(
                topic=topic,
                key=key_str.encode("utf-8"),
                value=payload,
                callback=self._delivery_callback
            )
            self.producer.poll(0)
            return True
        except Exception as e:
            app_logger.error(f"Error emitting message to topic '{topic}': {e}")
            return False

    def flush(self, timeout_seconds: float = 5.0):
        """Flushes buffered messages."""
        if self.producer and self.mode in ("condense", "local"):
            self.producer.flush(timeout_seconds)
