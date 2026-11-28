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
    DrivingEventOut, SafetyAlertOut, FleetOverviewOut,
    AIChatIn, AIChatOut
)
from ai_engine.recommendations import generate_recommendations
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
    drivers = get_all_drivers(db, limit=limit)
    enriched = []
    for drv in drivers:
        events = (
            db.query(DrivingEvent)
            .filter(DrivingEvent.driver_id == drv.driver_id)
            .order_by(DrivingEvent.timestamp.desc())
            .limit(50)
            .all()
        )
        tel_count = db.query(VehicleTelemetry).filter(VehicleTelemetry.driver_id == drv.driver_id).count()
        ev_dicts = [
            {"event_type": (ev.event_type or "").lower().replace("sharp_turn", "sharp_turning")}
            for ev in events
        ]
        recs = generate_recommendations(ev_dicts, drv.risk_level or "LOW RISK")
        enriched.append(
            DriverOut(
                driver_id=drv.driver_id,
                name=drv.name,
                license_number=drv.license_number,
                phone_number=drv.phone_number,
                safety_score=drv.safety_score,
                risk_level=drv.risk_level,
                total_events=len(events),
                trips=max(1, tel_count // 5) if tel_count else 0,
                recommendation=recs[0] if recs else None,
                recommendations=recs,
                created_at=drv.created_at,
            )
        )
    return enriched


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


# 6. AI System Analysis & Operations Assistant
@router.post("/ai/chat", response_model=AIChatOut, summary="AI Bot for system analysis & guided operations")
def ai_system_chat(payload: AIChatIn, db: Session = Depends(get_db)):
    q = payload.message.strip()
    ql = q.lower()

    drivers = db.query(Driver).order_by(Driver.safety_score.asc()).all()
    vehicles = db.query(Vehicle).all()
    alerts = db.query(SafetyAlert).order_by(SafetyAlert.timestamp.desc()).limit(10).all()
    events = db.query(DrivingEvent).order_by(DrivingEvent.timestamp.desc()).limit(25).all()
    avg_score = db.query(func.avg(Driver.safety_score)).scalar() or 100.0
    crit_count = db.query(SafetyAlert).filter(SafetyAlert.severity.in_(["HIGH", "CRITICAL"])).count()

    # Check if user asked about a specific driver or vehicle
    matched_driver = next((d for d in drivers if d.driver_id.lower() in ql or d.name.lower() in ql), None)
    matched_vehicle = next((v for v in vehicles if v.vehicle_id.lower() in ql), None)

    if matched_driver:
        d_events = [e for e in events if e.driver_id == matched_driver.driver_id]
        ev_dicts = [{"event_type": (e.event_type or "").lower().replace("sharp_turn", "sharp_turning")} for e in d_events]
        recs = generate_recommendations(ev_dicts, matched_driver.risk_level or "LOW RISK")
        veh = next((v for v in vehicles if v.current_driver_id == matched_driver.driver_id), None)
        reply = (
            f"Driver Analysis — {matched_driver.name} ({matched_driver.driver_id}):\n"
            f"• Safety Score: {matched_driver.safety_score:.1f}/100 ({matched_driver.risk_level})\n"
            f"• Recent Infractions: {len(d_events)}\n"
            f"• Top AI Coaching Tip: {recs[0] if recs else 'Maintain safe driving habits.'}"
        )
        actions = [{"label": "Open Driver Profiles", "tab": "drivers"}]
        if veh:
            actions.append({"label": f"Locate {veh.vehicle_id} on Map", "tab": "live", "vehicle_id": veh.vehicle_id})
        return AIChatOut(
            reply=reply,
            suggested_tab="drivers",
            suggested_vehicle_id=veh.vehicle_id if veh else None,
            quick_actions=actions,
        )

    if matched_vehicle:
        latest_tel = (
            db.query(VehicleTelemetry)
            .filter(VehicleTelemetry.vehicle_id == matched_vehicle.vehicle_id)
            .order_by(VehicleTelemetry.timestamp.desc())
            .first()
        )
        speed_info = f"{latest_tel.speed:.1f} km/h (limit {latest_tel.speed_limit:.0f})" if latest_tel else "No recent telemetry"
        gps_info = f"{latest_tel.latitude:.4f}°N, {latest_tel.longitude:.4f}°E" if latest_tel else "Default corridor"
        reply = (
            f"Vehicle Analysis — {matched_vehicle.vehicle_id} ({matched_vehicle.model}):\n"
            f"• Status: {matched_vehicle.status} | Driver: {matched_vehicle.current_driver_id or 'Unassigned'}\n"
            f"• Latest Speed: {speed_info}\n"
            f"• GPS Position: {gps_info}\n"
            f"Click below to zoom directly to {matched_vehicle.vehicle_id} on the Live Map."
        )
        return AIChatOut(
            reply=reply,
            suggested_tab="live",
            suggested_vehicle_id=matched_vehicle.vehicle_id,
            quick_actions=[
                {"label": f"Locate {matched_vehicle.vehicle_id} on Map", "tab": "live", "vehicle_id": matched_vehicle.vehicle_id},
                {"label": "View Events Log", "tab": "events"},
            ],
        )

    if any(k in ql for k in ["simulat", "test", "inject", "trigger", "how to"]):
        return AIChatOut(
            reply=(
                "Guided Operation — Live Scenario Simulation:\n"
                "1. Open the Scenario Simulator tab.\n"
                "2. Click any scenario (e.g. Overspeeding, Harsh Braking, Sharp Turn) to inject real-time telemetry.\n"
                "3. The event flows through FastAPI → AI Behaviour Engine → Risk Score & Alerts.\n"
                "4. Check Safety Alerts or Live Monitoring to see the updated alert and score."
            ),
            suggested_tab="scenarios",
            quick_actions=[
                {"label": "Open Scenario Simulator", "tab": "scenarios"},
                {"label": "View Safety Alerts", "tab": "alerts"},
            ],
        )

    if any(k in ql for k in ["alert", "critical", "warning", "incident"]):
        top_alerts = "\n".join([f"• [{a.severity}] {a.vehicle_id}: {a.alert_type} — {a.message}" for a in alerts[:3]]) or "No active alerts."
        return AIChatOut(
            reply=f"Active Safety Alerts ({crit_count} High/Critical):\n{top_alerts}",
            suggested_tab="alerts",
            quick_actions=[
                {"label": "Open Safety Alerts", "tab": "alerts"},
                {"label": "Open Live Monitoring", "tab": "live"},
            ],
        )

    if any(k in ql for k in ["condense", "kafka", "stream", "pipeline", "system", "health", "status"]):
        return AIChatOut(
            reply=(
                f"System & Streaming Status:\n"
                f"• Streaming Mode: {settings.CONDENSE_MODE.upper()}\n"
                f"• Fleet Size: {len(vehicles)} vehicles, {len(drivers)} drivers\n"
                f"• Topics: {settings.TOPIC_TELEMETRY}, {settings.TOPIC_EVENTS}, {settings.TOPIC_ALERTS}\n"
                f"• Average Fleet Safety Score: {avg_score:.1f}/100"
            ),
            suggested_tab="settings",
            quick_actions=[
                {"label": "Open System Settings", "tab": "settings"},
                {"label": "Open Overview", "tab": "overview"},
            ],
        )

    if any(k in ql for k in ["map", "gps", "location", "track", "live"]):
        riskiest_v = vehicles[0].vehicle_id if vehicles else "VH-105"
        return AIChatOut(
            reply=(
                f"Live GPS Fleet Tracking:\n"
                f"• {len(vehicles)} vehicles are tracked along the Bangalore Tech Corridor.\n"
                f"• Click any vehicle card on the right of Live Monitoring to zoom the map directly to its pin, or use 'Fit All Vehicles' to zoom out."
            ),
            suggested_tab="live",
            quick_actions=[
                {"label": "Open Live Monitoring", "tab": "live"},
                {"label": f"Focus {riskiest_v}", "tab": "live", "vehicle_id": riskiest_v},
            ],
        )

    # Default comprehensive fleet & risk analysis
    riskiest = drivers[0] if drivers else None
    risk_summary = (
        f"• Highest-Risk Driver: {riskiest.name} ({riskiest.driver_id}) — Score {riskiest.safety_score:.1f}/100 ({riskiest.risk_level})\n"
        if riskiest else ""
    )
    return AIChatOut(
        reply=(
            f"DrivRaksh AI Fleet Analysis:\n"
            f"• Active Fleet: {len(vehicles)} vehicles | {len(drivers)} drivers\n"
            f"• Average Safety Score: {avg_score:.1f}/100\n"
            f"• High/Critical Alerts: {crit_count} | Recent Events: {len(events)}\n"
            f"{risk_summary}"
            f"Ask me about a specific driver (e.g. DRV-105), vehicle (e.g. VH-102), alerts, Condense status, or how to run a simulation."
        ),
        suggested_tab="overview",
        quick_actions=[
            {"label": "Driver Risk Profiles", "tab": "drivers"},
            {"label": "Live Monitoring Map", "tab": "live"},
            {"label": "Scenario Simulator", "tab": "scenarios"},
        ],
    )
