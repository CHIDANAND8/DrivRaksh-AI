"""
End-to-End Streaming Worker Pipeline for DrivRaksh AI.

Subscribes to 'vehicle_telemetry', executes validation, behaviour detection,
dynamic 0-100 risk scoring, alert generation, and database persistence.
Emits results back onto downstream Kafka/Condense topics:
- driver_events
- safety_alerts
- driver_risk_scores
"""

import os
import sys
import uuid
import time
from datetime import datetime, timezone
from typing import Optional

# Ensure project root in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from config.settings import settings
from config.logging_config import app_logger
from consumer.kafka_consumer import DrivRakshConsumer
from producer.kafka_producer import DrivRakshProducer
from consumer.event_processor import EventProcessor
from ai_engine.behaviour_detector import BehaviourDetector
from ai_engine.risk_scoring import DriverRiskScorer
from ai_engine.recommendations import generate_recommendations
from database.connection import SessionLocal, init_db
from database.crud import (
    insert_telemetry, insert_driving_event, insert_safety_alert,
    update_driver_score_record
)


class StreamPipelineWorker:
    """
    Continuous worker coordinating stream processing, AI analysis, and persistence.
    """

    def __init__(self, mode: Optional[str] = None):
        self.mode = mode or settings.CONDENSE_MODE
        self.consumer = DrivRakshConsumer(topics=[settings.TOPIC_VEHICLE_TELEMETRY], mode=self.mode)
        self.producer = DrivRakshProducer(mode=self.mode)
        self.processor = EventProcessor()
        self.detector = BehaviourDetector()
        self.scorer = DriverRiskScorer()
        self._is_running = True
        init_db()

    def process_telemetry_event(self, raw_event: dict) -> dict:
        """Processes a single telemetry event through the complete AI safety pipeline."""
        # 1. Validation & Duplicate check
        is_valid, err = self.processor.validate_telemetry(raw_event)
        if not is_valid:
            app_logger.warning(f"Telemetry validation rejected: {err}")
            return {"status": "rejected", "reason": err}

        db = SessionLocal()
        try:
            # 2. Persist raw telemetry
            telemetry_record = insert_telemetry(db, raw_event)

            # 3. AI Behaviour Detection
            detected_events = self.detector.analyze_event(raw_event)
            driver_id = raw_event["driver_id"]
            vehicle_id = raw_event["vehicle_id"]

            generated_alerts = []
            for ev in detected_events:
                # Persist event
                insert_driving_event(db, ev)
                # Emit event to Kafka topic 'driver_events'
                self.producer.send_event(settings.TOPIC_DRIVER_EVENTS, ev)

                # Generate Safety Alert
                alert = {
                    "alert_id": str(uuid.uuid4()),
                    "driver_id": driver_id,
                    "vehicle_id": vehicle_id,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "alert_type": ev["event_type"].upper(),
                    "severity": ev["severity"],
                    "message": ev["details"],
                    "recommendation": generate_recommendations([ev], ev["severity"])[0]
                }
                insert_safety_alert(db, alert)
                # Emit to Kafka topic 'safety_alerts'
                self.producer.send_event(settings.TOPIC_SAFETY_ALERTS, alert)
                generated_alerts.append(alert)

            # 4. Update Driver Score
            if detected_events:
                score_summary = self.scorer.update_score_with_events(driver_id, detected_events)
            else:
                new_score = self.scorer.record_clean_driving(driver_id)
                score_summary = {
                    "driver_id": driver_id,
                    "score": new_score,
                    "risk_level": "LOW RISK",
                    "total_events": 0
                }

            update_driver_score_record(
                db,
                driver_id=driver_id,
                score=score_summary["score"],
                risk_level=score_summary["risk_level"],
                stats=score_summary
            )
            # Emit to Kafka topic 'driver_risk_scores'
            self.producer.send_event(settings.TOPIC_DRIVER_RISK_SCORES, score_summary)

            return {
                "status": "processed",
                "telemetry_id": telemetry_record.id,
                "detected_events_count": len(detected_events),
                "current_score": score_summary["score"],
                "risk_level": score_summary["risk_level"]
            }

        finally:
            db.close()

    def run_worker_loop(self, poll_interval: float = 0.5):
        """Continuously polls streaming topic and processes events."""
        app_logger.info(f"StreamPipelineWorker started in mode: {self.mode}")
        while self._is_running:
            messages = self.consumer.poll_messages(timeout_seconds=poll_interval, max_batch=10)
            for msg in messages:
                event_data = msg.get("data")
                if event_data:
                    self.process_telemetry_event(event_data)
            if not messages:
                time.sleep(poll_interval)


if __name__ == "__main__":
    worker = StreamPipelineWorker()
    worker.run_worker_loop()
