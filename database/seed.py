"""
Seed initial active fleet vehicles, drivers, and starting telemetry into DrivRaksh AI database.
Called on database initialization so the dashboard and backend immediately display active fleet data.
"""

from datetime import datetime, timezone
import random
from sqlalchemy.orm import Session
from database.models import Driver, Vehicle, VehicleTelemetry
from database.connection import SessionLocal
from config.logging_config import app_logger


DEFAULT_FLEET = [
    {"driver_id": "DRV-1001", "name": "Rajesh Kumar", "vehicle_id": "VEH-501", "model": "Tata Prima 4028.S", "plate": "KA-01-EQ-501", "lat": 12.9716, "lon": 77.5946, "speed": 45.0, "limit": 60.0, "score": 96.0, "risk": "LOW RISK"},
    {"driver_id": "DRV-1002", "name": "Amit Sharma", "vehicle_id": "VEH-502", "model": "Ashok Leyland 2820", "plate": "KA-01-EQ-502", "lat": 12.9866, "lon": 77.6066, "speed": 78.5, "limit": 50.0, "score": 68.0, "risk": "HIGH RISK"},
    {"driver_id": "DRV-1003", "name": "Suresh Patel", "vehicle_id": "VEH-503", "model": "BharatBenz 3528C", "plate": "KA-01-EQ-503", "lat": 12.9566, "lon": 77.5826, "speed": 52.0, "limit": 60.0, "score": 88.0, "risk": "MEDIUM RISK"},
    {"driver_id": "DRV-1004", "name": "Vikram Singh", "vehicle_id": "VEH-504", "model": "Eicher Pro 6028", "plate": "KA-01-EQ-504", "lat": 13.0016, "lon": 77.6186, "speed": 38.0, "limit": 40.0, "score": 98.0, "risk": "LOW RISK"},
    {"driver_id": "DRV-1005", "name": "Anil Verma", "vehicle_id": "VEH-505", "model": "Mahindra Blazo X 28", "plate": "KA-01-EQ-505", "lat": 13.0166, "lon": 77.6306, "speed": 62.0, "limit": 60.0, "score": 91.0, "risk": "LOW RISK"}
]


def seed_fleet_if_empty(db: Session = None):
    """Populates drivers, vehicles, and initial telemetry if tables are empty."""
    should_close = False
    if db is None:
        db = SessionLocal()
        should_close = True

    try:
        driver_count = db.query(Driver).count()
        if driver_count == 0:
            app_logger.info("Database is empty. Seeding initial fleet assets & drivers...")
            now = datetime.now(timezone.utc)

            for item in DEFAULT_FLEET:
                # 1. Driver
                drv = Driver(
                    driver_id=item["driver_id"],
                    name=item["name"],
                    license_number=f"DL-{item['driver_id']}-KA",
                    phone_number="+91 98765 43210",
                    safety_score=item["score"],
                    risk_level=item["risk"],
                    created_at=now
                )
                db.add(drv)

                # 2. Vehicle
                veh = Vehicle(
                    vehicle_id=item["vehicle_id"],
                    model=item["model"],
                    license_plate=item["plate"],
                    status="active",
                    current_driver_id=item["driver_id"],
                    created_at=now
                )
                db.add(veh)

                # 3. Initial Telemetry snapshot
                telem = VehicleTelemetry(
                    event_id=f"seed-init-{item['vehicle_id']}",
                    driver_id=item["driver_id"],
                    vehicle_id=item["vehicle_id"],
                    timestamp=now,
                    speed=item["speed"],
                    speed_limit=item["limit"],
                    acceleration=0.2,
                    braking_force=0.0,
                    steering_angle=random.uniform(-3.0, 3.0),
                    latitude=item["lat"],
                    longitude=item["lon"],
                    scenario_type="normal" if item["risk"] == "LOW RISK" else "overspeeding"
                )
                db.add(telem)

            db.commit()
            app_logger.info("Successfully seeded 5 initial fleet vehicles and active drivers.")
    except Exception as e:
        db.rollback()
        app_logger.error(f"Error seeding fleet data: {e}")
    finally:
        if should_close:
            db.close()


if __name__ == "__main__":
    seed_fleet_if_empty()
