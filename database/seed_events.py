"""
Generate initial sample driving violations so the Accident Hotspot map and events table
are immediately populated with historical high-risk incidents.
"""

from datetime import datetime, timezone, timedelta
import random
import uuid
from database.connection import SessionLocal
from database.crud import insert_driving_event, insert_safety_alert, get_or_create_driver, get_or_create_vehicle
from ai_engine.recommendations import generate_recommendations


SAMPLE_INFRACTIONS = [
    {"driver_id": "DRV-1002", "vehicle_id": "VEH-502", "type": "overspeeding", "severity": "CRITICAL", "metric": 84.5, "limit": 50.0, "lat": 12.9866, "lon": 77.6066, "penalty": 15.0},
    {"driver_id": "DRV-1003", "vehicle_id": "VEH-503", "type": "harsh_braking", "severity": "HIGH", "metric": -6.2, "limit": -4.5, "lat": 12.9566, "lon": 77.5826, "penalty": 12.0},
    {"driver_id": "DRV-1002", "vehicle_id": "VEH-502", "type": "sharp_turning", "severity": "HIGH", "metric": 52.0, "limit": 35.0, "lat": 12.9780, "lon": 77.6010, "penalty": 10.0},
    {"driver_id": "DRV-1004", "vehicle_id": "VEH-504", "type": "aggressive_acceleration", "severity": "MEDIUM", "metric": 4.6, "limit": 3.8, "lat": 13.0016, "lon": 77.6186, "penalty": 6.0},
    {"driver_id": "DRV-1005", "vehicle_id": "VEH-505", "type": "harsh_braking", "severity": "MEDIUM", "metric": -5.1, "limit": -4.5, "lat": 13.0166, "lon": 77.6306, "penalty": 7.0}
]


def seed_sample_events():
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        for idx, item in enumerate(SAMPLE_INFRACTIONS):
            ts = now - timedelta(minutes=(idx + 1) * 12)
            ev = {
                "event_id": str(uuid.uuid4()),
                "driver_id": item["driver_id"],
                "vehicle_id": item["vehicle_id"],
                "timestamp": ts.isoformat(),
                "event_type": item["type"],
                "severity": item["severity"],
                "metric_value": item["metric"],
                "threshold_value": item["limit"],
                "score_penalty": item["penalty"],
                "latitude": item["lat"],
                "longitude": item["lon"]
            }
            insert_driving_event(db, ev)

            # Insert alert
            alert = {
                "alert_id": str(uuid.uuid4()),
                "driver_id": item["driver_id"],
                "vehicle_id": item["vehicle_id"],
                "timestamp": ts.isoformat(),
                "alert_type": item["type"].upper(),
                "severity": item["severity"],
                "message": f"{item['type'].replace('_', ' ').title()} recorded at ({item['lat']}, {item['lon']})",
                "recommendation": generate_recommendations([ev], item["severity"])[0]
            }
            insert_safety_alert(db, alert)
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed_sample_events()
