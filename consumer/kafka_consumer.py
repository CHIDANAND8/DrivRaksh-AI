"""
Unified Kafka and Condense Consumer for DrivRaksh AI.

Supports:
1. 'condense' - Managed Condense streaming consumer
2. 'local' - Local Kafka broker
3. 'mock' - In-memory mock queue consumer for instant testing

Features:
- Topic subscription and offset management
- Deserialization & validation
- Graceful shutdown handling
"""

import json
import time
from typing import Dict, Any, List, Optional, Generator
from collections import defaultdict

from config.settings import settings
from config.logging_config import app_logger
from producer.kafka_producer import _MOCK_TOPIC_QUEUES


class DrivRakshConsumer:
    """
    Kafka / Condense Consumer client with multi-mode abstraction.
    """

    def __init__(
        self,
        topics: List[str],
        group_id: str = "drivraksh-ai-consumer-group",
        mode: Optional[str] = None
    ):
        self.topics = topics
        self.group_id = group_id
        self.mode = mode or settings.CONDENSE_MODE.lower()
        self.consumer = None
        self._is_running = True
        app_logger.info(f"Initializing DrivRakshConsumer on topics {topics} in mode: '{self.mode}'")

        if self.mode in ("condense", "local"):
            self._init_kafka_consumer()
        elif self.mode == "mock":
            app_logger.info("DrivRakshConsumer initialized using In-Memory Mock Queue.")
        else:
            raise ValueError(f"Unsupported CONDENSE_MODE: '{self.mode}'")

    def _init_kafka_consumer(self):
        """Initializes confluent_kafka.Consumer with appropriate SASL or plaintext configs."""
        try:
            from confluent_kafka import Consumer
        except ImportError:
            app_logger.warning("confluent-kafka not installed. Falling back to 'mock' mode.")
            self.mode = "mock"
            return

        conf = {
            "bootstrap.servers": settings.CONDENSE_BOOTSTRAP_SERVERS,
            "group.id": self.group_id,
            "auto.offset.reset": "earliest",
            "enable.auto.commit": True
        }

        if self.mode == "condense":
            conf.update({
                "security.protocol": settings.CONDENSE_SECURITY_PROTOCOL,
                "sasl.mechanisms": settings.CONDENSE_SASL_MECHANISM,
                "sasl.username": settings.CONDENSE_API_KEY,
                "sasl.password": settings.CONDENSE_API_SECRET
            })

        try:
            self.consumer = Consumer(conf)
            self.consumer.subscribe(self.topics)
            app_logger.info(f"Consumer subscribed to topics: {self.topics}")
        except Exception as e:
            app_logger.error(f"Failed to initialize Kafka consumer: {e}. Falling back to 'mock' mode.")
            self.mode = "mock"

    def stop(self):
        """Signals consumer to gracefully exit."""
        self._is_running = False
        if self.consumer:
            try:
                self.consumer.close()
            except Exception:
                pass

    def poll_messages(self, timeout_seconds: float = 1.0, max_batch: int = 10) -> List[Dict[str, Any]]:
        """
        Polls for a batch of messages from subscribed topics.
        Returns a list of parsed JSON dictionaries with metadata.
        """
        results = []

        if self.mode == "mock":
            for topic in self.topics:
                queue = _MOCK_TOPIC_QUEUES.get(topic, [])
                while queue and len(results) < max_batch:
                    item = queue.pop(0)
                    results.append({
                        "topic": topic,
                        "key": item.get("key"),
                        "data": item.get("value"),
                        "timestamp": item.get("timestamp")
                    })
            return results

        # Real Kafka / Condense Polling
        if not self.consumer:
            return results

        try:
            msg = self.consumer.poll(timeout=timeout_seconds)
            if msg is None:
                return results
            if msg.error():
                app_logger.error(f"Kafka consumer error: {msg.error()}")
                return results

            try:
                payload = json.loads(msg.value().decode("utf-8"))
                results.append({
                    "topic": msg.topic(),
                    "partition": msg.partition(),
                    "offset": msg.offset(),
                    "key": msg.key().decode("utf-8") if msg.key() else None,
                    "data": payload,
                    "timestamp": msg.timestamp()[1]
                })
            except Exception as e:
                app_logger.error(f"Failed to deserialize Kafka message: {e}")

        except Exception as e:
            app_logger.error(f"Error polling from Kafka: {e}")

        return results

    def consume_stream(self, poll_interval: float = 0.5) -> Generator[Dict[str, Any], None, None]:
        """Continuous generator yielding messages as they arrive."""
        while self._is_running:
            batch = self.poll_messages(timeout_seconds=poll_interval)
            for item in batch:
                yield item
            if not batch:
                time.sleep(poll_interval)
