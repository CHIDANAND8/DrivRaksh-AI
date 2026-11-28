"""
FastAPI Route Handlers for DrivRaksh AI.
Provides vehicles, drivers, telemetry, safety events, alerts, and analytics.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from database.connection import get_db
from database.models import Driver, Vehicle, VehicleTelemetry, DrivingEvent, SafetyAlert
from database.crud import (
    get_all_vehicles, get_all_drivers, get_recent_telemetry,
    get_recent_events, get_recent_alerts, insert_telemetry
)
from backend.schemas.api_models import (
    VehicleOut, DriverOut, TelemetryIn, TelemetryOut,
    DrivingEventOut, SafetyAlertOut, FleetOverviewOut
)
from config.settings import settings

router = APIRouter()


# 1. Vehicles API Group
@router.get("/vehicles", response_model=List[VehicleOut], summary="List all fleet vehicles")
def list_vehicles(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return get_all_vehicles(db, limit=limit)


@router.get("/vehicles/{vehicle_id}", response_model=VehicleOut, summary="Get vehicle details")
def get_vehicle(vehicle_id: str, db: Session = Depends(get_db)):
    veh = db.query(Vehicle).filter(Vehicle.vehicle_id == vehicle_id).first()
    if not veh:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return veh


@router.get("/vehicles/{vehicle_id}/telemetry", response_model=List[TelemetryOut], summary="Get recent vehicle telemetry")
def get_vehicle_telemetry(vehicle_id: str, limit: int = Query(50, ge=1, le=100), db: Session = Depends(get_db)):
    return get_recent_telemetry(db, vehicle_id=vehicle_id, limit=limit)


# 2. Drivers API Group
@router.get("/drivers", response_model=List[DriverOut], summary="List all drivers")
def list_drivers(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return get_all_drivers(db, limit=limit)


@router.get("/drivers/{driver_id}", response_model=DriverOut, summary="Get driver profile")
def get_driver(driver_id: str, db: Session = Depends(get_db)):
    drv = db.query(Driver).filter(Driver.driver_id == driver_id).first()
    if not drv:
        raise HTTPException(status_code=404, detail="Driver not found")
    return drv


@router.get("/drivers/{driver_id}/risk", summary="Get driver risk score details")
def get_driver_risk(driver_id: str, db: Session = Depends(get_db)):
    drv = db.query(Driver).filter(Driver.driver_id == driver_id).first()
    if not drv:
        raise HTTPException(status_code=404, detail="Driver not found")
    events = db.query(DrivingEvent).filter(DrivingEvent.driver_id == driver_id).all()
    return {
        "driver_id": drv.driver_id,
        "name": drv.name,
        "safety_score": drv.safety_score,
        "risk_level": drv.risk_level,
        "total_violations": len(events)
    }


# 3. Telemetry Ingestion & Query
@router.post("/telemetry", response_model=TelemetryOut, status_code=201, summary="Ingest telemetry event")
def create_telemetry(payload: TelemetryIn, db: Session = Depends(get_db)):
    return insert_telemetry(db, payload.model_dump())


@router.get("/telemetry", response_model=List[TelemetryOut], summary="Get latest telemetry feed")
def list_telemetry(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return get_recent_telemetry(db, limit=limit)


# 4. Safety & Alerts APIs
@router.get("/events", response_model=List[DrivingEventOut], summary="List detected unsafe driving events")
def list_events(driver_id: Optional[str] = None, limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return get_recent_events(db, driver_id=driver_id, limit=limit)


@router.get("/alerts", response_model=List[SafetyAlertOut], summary="List safety alerts")
def list_alerts(severity: Optional[str] = None, limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    return get_recent_alerts(db, severity=severity, limit=limit)


# 5. Analytics APIs
@router.get("/analytics/overview", response_model=FleetOverviewOut, summary="Fleet executive summary overview")
def fleet_overview(db: Session = Depends(get_db)):
    tot_veh = db.query(Vehicle).count()
    tot_drv = db.query(Driver).count()

    # If backend database has not been seeded yet, auto-seed defaults so dashboard displays active drivers immediately
    if tot_drv == 0:
        from database.seed import seed_fleet_if_empty
        seed_fleet_if_empty(db)
        tot_veh = db.query(Vehicle).count()
        tot_drv = db.query(Driver).count()

    avg_score = db.query(func.avg(Driver.safety_score)).scalar() or 100.0
    high_risk = db.query(Driver).filter(Driver.safety_score < 70.0).count()
    crit_alerts = db.query(SafetyAlert).filter(SafetyAlert.severity.in_(["HIGH", "CRITICAL"])).count()
    tot_events = db.query(DrivingEvent).count()

    return FleetOverviewOut(
        total_vehicles=tot_veh,
        active_drivers=tot_drv,
        average_safety_score=round(float(avg_score), 1),
        high_risk_drivers=high_risk,
        critical_alerts_count=crit_alerts,
        total_events_today=tot_events,
        streaming_mode=settings.CONDENSE_MODE
    )


@router.get("/analytics/locations", summary="Accident-prone and high-risk GPS coordinates")
def risk_locations(db: Session = Depends(get_db)):
    events = db.query(
        DrivingEvent.latitude,
        DrivingEvent.longitude,
        DrivingEvent.event_type,
        DrivingEvent.severity
    ).limit(300).all()

    return [
        {
            "latitude": ev.latitude,
            "longitude": ev.longitude,
            "event_type": ev.event_type,
            "severity": ev.severity
        }
        for ev in events
    ]
