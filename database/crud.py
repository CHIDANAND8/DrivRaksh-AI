"""
Database CRUD repository operations for DrivRaksh AI.
Provides clean abstraction for querying and persisting vehicles, drivers, events, alerts, and scores.
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import desc, func
from database.models import Driver, Vehicle, VehicleTelemetry, DrivingEvent, DriverRiskScore, SafetyAlert


def get_or_create_driver(db: Session, driver_id: str, name: Optional[str] = None) -> Driver:
    drv = db.query(Driver).filter(Driver.driver_id == driver_id).first()
    if not drv:
        drv = Driver(
            driver_id=driver_id,
            name=name or f"Driver {driver_id}",
            license_number=f"DL-{driver_id}-IN",
            safety_score=100.0,
            risk_level="LOW RISK"
        )
        db.add(drv)
        db.commit()
        db.refresh(drv)
    return drv


def get_or_create_vehicle(db: Session, vehicle_id: str, current_driver_id: Optional[str] = None) -> Vehicle:
    veh = db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_id).first()
    if not veh:
        veh = Vehicle(
            vehicle_id=vehicle_id,
            model="Fleet Transit Pro",
            license_plate=f"KA-01-EQ-{vehicle_id[-3:] if len(vehicle_id) >= 3 else '999'}",
            status="active",
            current_driver_id=current_driver_id
        )
        db.add(veh)
        db.commit()
        db.refresh(veh)
    return veh


def insert_telemetry(db: Session, data: Dict[str, Any]) -> VehicleTelemetry:
    get_or_create_driver(db, data["driver_id"])
    get_or_create_vehicle(db, data["vehicle_id"], data["driver_id"])

    ts = datetime.fromisoformat(data["timestamp"].replace("Z", "+00:00")) if isinstance(data["timestamp"], str) else data["timestamp"]

    telemetry = VehicleTelemetry(
        event_id=data["event_id"],
        driver_id=data["driver_id"],
        vehicle_id=data["vehicle_id"],
        timestamp=ts,
        speed=float(data["speed"]),
        speed_limit=float(data["speed_limit"]),
        acceleration=float(data["acceleration"]),
        braking_force=float(data["braking_force"]),
        steering_angle=float(data["steering_angle"]),
        latitude=float(data["latitude"]),
        longitude=float(data["longitude"]),
        scenario_type=data.get("scenario_type", "normal")
    )
    db.add(telemetry)
    db.commit()
    db.refresh(telemetry)
    return telemetry


def insert_driving_event(db: Session, ev: Dict[str, Any]) -> DrivingEvent:
    get_or_create_driver(db, ev["driver_id"])
    get_or_create_vehicle(db, ev["vehicle_id"])

    ts = datetime.fromisoformat(ev["timestamp"].replace("Z", "+00:00")) if isinstance(ev["timestamp"], str) else ev["timestamp"]

    driving_ev = DrivingEvent(
        event_id=ev["event_id"],
        telemetry_event_id=ev.get("telemetry_event_id"),
        driver_id=ev["driver_id"],
        vehicle_id=ev["vehicle_id"],
        timestamp=ts,
        event_type=ev["event_type"],
        severity=ev["severity"],
        metric_value=float(ev["metric_value"]),
        threshold_value=float(ev["threshold_value"]),
        score_penalty=float(ev["score_penalty"]),
        latitude=float(ev["latitude"]),
        longitude=float(ev["longitude"])
    )
    db.add(driving_ev)
    db.commit()
    db.refresh(driving_ev)
    return driving_ev


def insert_safety_alert(db: Session, alert: Dict[str, Any]) -> SafetyAlert:
    ts = datetime.fromisoformat(alert["timestamp"].replace("Z", "+00:00")) if isinstance(alert["timestamp"], str) else alert["timestamp"]

    sa = SafetyAlert(
        alert_id=alert["alert_id"],
        driver_id=alert["driver_id"],
        vehicle_id=alert["vehicle_id"],
        timestamp=ts,
        alert_type=alert["alert_type"],
        severity=alert["severity"],
        message=alert["message"],
        recommendation=alert["recommendation"]
    )
    db.add(sa)
    db.commit()
    db.refresh(sa)
    return sa


def update_driver_score_record(db: Session, driver_id: str, score: float, risk_level: str, stats: Dict[str, int]) -> Driver:
    drv = get_or_create_driver(db, driver_id)
    drv.safety_score = score
    drv.risk_level = risk_level

    history_record = DriverRiskScore(
        driver_id=driver_id,
        score=score,
        risk_level=risk_level,
        total_events=stats.get("total_events", 0),
        overspeeding_count=stats.get("overspeeding", 0),
        harsh_braking_count=stats.get("harsh_braking", 0),
        harsh_accel_count=stats.get("aggressive_acceleration", 0),
        sharp_turn_count=stats.get("sharp_turning", 0)
    )
    db.add(history_record)
    db.commit()
    db.refresh(drv)
    return drv


def get_all_vehicles(db: Session, limit: int = 50) -> List[Vehicle]:
    return db.query(Vehicle).limit(limit).all()


def get_all_drivers(db: Session, limit: int = 50) -> List[Driver]:
    return db.query(Driver).limit(limit).all()


def get_recent_telemetry(db: Session, vehicle_id: Optional[str] = None, limit: int = 50) -> List[VehicleTelemetry]:
    q = db.query(VehicleTelemetry)
    if vehicle_id:
        q = q.filter(VehicleTelemetry.vehicle_id == vehicle_id)
    return q.order_by(desc(VehicleTelemetry.timestamp)).limit(limit).all()


def get_recent_events(db: Session, driver_id: Optional[str] = None, limit: int = 50) -> List[DrivingEvent]:
    q = db.query(DrivingEvent)
    if driver_id:
        q = q.filter(DrivingEvent.driver_id == driver_id)
    return q.order_by(desc(DrivingEvent.timestamp)).limit(limit).all()


def get_recent_alerts(db: Session, severity: Optional[str] = None, limit: int = 50) -> List[SafetyAlert]:
    q = db.query(SafetyAlert)
    if severity:
        q = q.filter(SafetyAlert.severity == severity.upper())
    return q.order_by(desc(SafetyAlert.timestamp)).limit(limit).all()
