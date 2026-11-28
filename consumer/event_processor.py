"""
Event Processor for DrivRaksh AI.
Coordinates schema validation, duplicate detection, and dispatching events to the AI Engine.
"""

import json
import os
from typing import Dict, Any, Optional, Tuple
from config.logging_config import app_logger


class EventProcessor:
    """
    Validates and transforms raw streaming events before feeding them into
    the AI Driver Behaviour Analysis Engine.
    """

    def __init__(self, schema_path: Optional[str] = None):
        self.schema = None
        self._processed_event_ids = set()
        
        path = schema_path or os.path.join(
            os.path.dirname(os.path.dirname(__file__)),
            "schemas",
            "telemetry_schema.json"
        )
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    self.schema = json.load(f)
                app_logger.info("EventProcessor loaded telemetry schema successfully.")
            except Exception as e:
                app_logger.error(f"Failed to load telemetry schema: {e}")

    def validate_telemetry(self, event: Dict[str, Any]) -> Tuple[bool, Optional[str]]:
        """
        Validates event against required keys, numerical boundaries, and duplicate checks.
        Returns (is_valid, error_message).
        """
        if not isinstance(event, dict):
            return False, "Telemetry event must be a JSON object"

        # Check for duplicate events
        event_id = event.get("event_id")
        if not event_id:
            return False, "Missing 'event_id'"
        
        if event_id in self._processed_event_ids:
            return False, f"Duplicate event_id detected: {event_id}"

        # Schema required fields validation
        if self.schema:
            for field in self.schema.get("required", []):
                if field not in event or event[field] is None:
                    return False, f"Missing required telemetry field: '{field}'"

        # Sanity check physics bounds
        if not (0.0 <= event.get("speed", 0.0) <= 300.0):
            return False, f"Invalid speed value: {event.get('speed')}"

        if not (-15.0 <= event.get("acceleration", 0.0) <= 15.0):
            return False, f"Invalid acceleration value: {event.get('acceleration')}"

        # Mark processed to prevent duplicate reprocessing
        self._processed_event_ids.add(event_id)
        if len(self._processed_event_ids) > 10000:
            # Prevent memory bloat by cycling older IDs
            self._processed_event_ids.clear()

        return True, None
