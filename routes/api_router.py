"""
FastAPI Route Handlers for DrivRaksh AI.
Provides vehicles, drivers, telemetry, safety events, alerts, and analytics.
"""

from typing import List, Optional
import json
import re
import urllib.request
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
    AIChatIn, AIChatOut, AIStructuredPayload, AIQuickAction, AIMetricItem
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


# 6. AI System Analysis & Operations Assistant (Structured + Validated)
def _parse_and_validate_ai_json(raw_text: str, valid_vehicle_ids: set) -> Optional[AIStructuredPayload]:
    """Extract JSON from LLM output and validate against AIStructuredPayload."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)
    else:
        brace_match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if brace_match:
            cleaned = brace_match.group(0)

    data = json.loads(cleaned)
    payload = AIStructuredPayload.model_validate(data)

    if payload.suggested_vehicle_id and payload.suggested_vehicle_id not in valid_vehicle_ids:
        payload.suggested_vehicle_id = None
    for act in payload.quick_actions:
        if act.vehicle_id and act.vehicle_id not in valid_vehicle_ids:
            act.vehicle_id = None
    return payload


def _build_chat_out(structured: AIStructuredPayload, model_used: str) -> AIChatOut:
    return AIChatOut(
        reply=structured.summary,
        structured=structured,
        model_used=model_used,
        validated=True,
        suggested_tab=structured.suggested_tab,
        suggested_vehicle_id=structured.suggested_vehicle_id,
        quick_actions=structured.quick_actions,
    )


@router.post("/ai/chat", response_model=AIChatOut, summary="AI Bot for structured & validated system analysis")
def ai_system_chat(payload: AIChatIn, db: Session = Depends(get_db)):
    q = payload.message.strip()
    ql = q.lower()

    drivers = db.query(Driver).order_by(Driver.safety_score.asc()).all()
    vehicles = db.query(Vehicle).all()
    alerts = db.query(SafetyAlert).order_by(SafetyAlert.timestamp.desc()).limit(10).all()
    events = db.query(DrivingEvent).order_by(DrivingEvent.timestamp.desc()).limit(25).all()
    avg_score = db.query(func.avg(Driver.safety_score)).scalar() or 100.0
    crit_count = db.query(SafetyAlert).filter(SafetyAlert.severity.in_(["HIGH", "CRITICAL"])).count()
    valid_vehicle_ids = {v.vehicle_id for v in vehicles}

    # Check if user asked about a specific driver or vehicle
    matched_driver = next((d for d in drivers if d.driver_id.lower() in ql or d.name.lower() in ql), None)
    matched_vehicle = next((v for v in vehicles if v.vehicle_id.lower() in ql), None)

    if matched_driver:
        d_events = [e for e in events if e.driver_id == matched_driver.driver_id]
        ev_dicts = [{"event_type": (e.event_type or "").lower().replace("sharp_turn", "sharp_turning")} for e in d_events]
        recs = generate_recommendations(ev_dicts, matched_driver.risk_level or "LOW RISK")
        veh = next((v for v in vehicles if v.current_driver_id == matched_driver.driver_id), None)
        status = "CRITICAL" if matched_driver.safety_score < 40 else ("WARNING" if matched_driver.safety_score < 70 else "OK")
        actions = [AIQuickAction(label="Open Driver Profiles", tab="drivers")]
        if veh:
            actions.append(AIQuickAction(label=f"Locate {veh.vehicle_id} on Map", tab="live", vehicle_id=veh.vehicle_id))
        structured = AIStructuredPayload(
            summary=f"Driver {matched_driver.name} ({matched_driver.driver_id}) is currently {matched_driver.risk_level} with a safety score of {matched_driver.safety_score:.1f}/100.",
            status_level=status,
            key_metrics=[
                AIMetricItem(label="Safety Score", value=f"{matched_driver.safety_score:.1f}/100"),
                AIMetricItem(label="Risk Level", value=matched_driver.risk_level),
                AIMetricItem(label="Recent Events", value=str(len(d_events))),
                AIMetricItem(label="Vehicle", value=veh.vehicle_id if veh else "Unassigned"),
            ],
            findings=[
                f"Detected {len(d_events)} recent driving events for {matched_driver.driver_id}.",
                f"Primary coaching focus: {recs[0] if recs else 'Maintain current safe habits.'}",
            ],
            recommended_steps=recs[:3] if recs else ["Continue monitoring via Live Monitoring."],
            suggested_tab="drivers",
            suggested_vehicle_id=veh.vehicle_id if veh else None,
            quick_actions=actions,
        )
        return _build_chat_out(structured, "drivraksh-rule-engine")

    if matched_vehicle:
        latest_tel = (
            db.query(VehicleTelemetry)
            .filter(VehicleTelemetry.vehicle_id == matched_vehicle.vehicle_id)
            .order_by(VehicleTelemetry.timestamp.desc())
            .first()
        )
        overspeed = bool(latest_tel and latest_tel.speed > latest_tel.speed_limit)
        speed_info = f"{latest_tel.speed:.1f} / {latest_tel.speed_limit:.0f} km/h" if latest_tel else "No telemetry"
        gps_info = f"{latest_tel.latitude:.4f}°N, {latest_tel.longitude:.4f}°E" if latest_tel else "Default corridor"
        structured = AIStructuredPayload(
            summary=f"Vehicle {matched_vehicle.vehicle_id} ({matched_vehicle.model}) is {matched_vehicle.status}, assigned to {matched_vehicle.current_driver_id or 'Unassigned'}.",
            status_level="WARNING" if overspeed else "INFO",
            key_metrics=[
                AIMetricItem(label="Speed / Limit", value=speed_info),
                AIMetricItem(label="GPS", value=gps_info),
                AIMetricItem(label="Driver", value=matched_vehicle.current_driver_id or "N/A"),
                AIMetricItem(label="Scenario", value=(latest_tel.scenario_type if latest_tel else "normal").upper()),
            ],
            findings=[
                "Vehicle is exceeding speed limit." if overspeed else "Vehicle speed is within posted limits.",
                f"Last reported GPS position: {gps_info}.",
            ],
            recommended_steps=[
                f"Click 'Locate {matched_vehicle.vehicle_id} on Map' to zoom directly to its live pin.",
                "Inspect the Events Log for recent infractions on this vehicle.",
            ],
            suggested_tab="live",
            suggested_vehicle_id=matched_vehicle.vehicle_id,
            quick_actions=[
                AIQuickAction(label=f"Locate {matched_vehicle.vehicle_id} on Map", tab="live", vehicle_id=matched_vehicle.vehicle_id),
                AIQuickAction(label="View Events Log", tab="events"),
            ],
        )
        return _build_chat_out(structured, "drivraksh-rule-engine")

    if any(k in ql for k in ["simulat", "test", "inject", "trigger", "how to"]):
        structured = AIStructuredPayload(
            summary="Follow these steps to inject and verify a live telemetry scenario through the DrivRaksh AI pipeline.",
            status_level="INFO",
            key_metrics=[
                AIMetricItem(label="Target Tab", value="Scenario Simulator"),
                AIMetricItem(label="Streaming Mode", value=settings.CONDENSE_MODE.upper()),
            ],
            findings=[
                "Scenarios test Overspeeding, Harsh Braking, Aggressive Acceleration, and Sharp Turning.",
                "Each injected event updates driver risk scores and generates real-time alerts.",
            ],
            recommended_steps=[
                "Open the Scenario Simulator tab.",
                "Click a scenario button (e.g. Overspeeding Event or Sharp Turn).",
                "Open Safety Alerts or Live Monitoring to verify the new alert and score update.",
            ],
            suggested_tab="scenarios",
            quick_actions=[
                AIQuickAction(label="Open Scenario Simulator", tab="scenarios"),
                AIQuickAction(label="View Safety Alerts", tab="alerts"),
            ],
        )
        return _build_chat_out(structured, "drivraksh-rule-engine")

    if any(k in ql for k in ["alert", "critical", "warning", "incident"]):
        structured = AIStructuredPayload(
            summary=f"There are {crit_count} High/Critical safety alerts currently recorded in the fleet.",
            status_level="CRITICAL" if crit_count > 0 else "OK",
            key_metrics=[
                AIMetricItem(label="High/Critical", value=str(crit_count)),
                AIMetricItem(label="Recent Listed", value=str(len(alerts))),
            ],
            findings=[
                f"[{a.severity}] {a.vehicle_id}: {a.alert_type} — {a.message}" for a in alerts[:3]
            ] or ["No active safety alerts detected."],
            recommended_steps=[
                "Review unacknowledged critical alerts in Safety Alerts.",
                "Locate flagged vehicles on Live Monitoring and notify fleet supervisors.",
            ],
            suggested_tab="alerts",
            quick_actions=[
                AIQuickAction(label="Open Safety Alerts", tab="alerts"),
                AIQuickAction(label="Open Live Monitoring", tab="live"),
            ],
        )
        return _build_chat_out(structured, "drivraksh-rule-engine")

    if any(k in ql for k in ["condense", "kafka", "stream", "pipeline", "system", "health", "status"]):
        structured = AIStructuredPayload(
            summary=f"DrivRaksh AI is operating in {settings.CONDENSE_MODE.upper()} streaming mode with {len(vehicles)} vehicles and {len(drivers)} drivers.",
            status_level="OK",
            key_metrics=[
                AIMetricItem(label="Streaming Mode", value=settings.CONDENSE_MODE.upper()),
                AIMetricItem(label="Fleet Size", value=f"{len(vehicles)}V / {len(drivers)}D"),
                AIMetricItem(label="Avg Score", value=f"{avg_score:.1f}/100"),
                AIMetricItem(label="Critical Alerts", value=str(crit_count)),
            ],
            findings=[
                f"Telemetry topic: {settings.TOPIC_VEHICLE_TELEMETRY}",
                f"Events topic: {settings.TOPIC_DRIVER_EVENTS}",
                f"Alerts topic: {settings.TOPIC_SAFETY_ALERTS}",
            ],
            recommended_steps=[
                "Inspect Condense / Kafka connection details in Settings.",
                "Use Scenario Simulator to verify end-to-end event ingestion.",
            ],
            suggested_tab="settings",
            quick_actions=[
                AIQuickAction(label="Open System Settings", tab="settings"),
                AIQuickAction(label="Open Overview", tab="overview"),
            ],
        )
        return _build_chat_out(structured, "drivraksh-rule-engine")

    if any(k in ql for k in ["map", "gps", "location", "track", "live"]):
        riskiest_v = vehicles[0].vehicle_id if vehicles else None
        actions = [AIQuickAction(label="Open Live Monitoring", tab="live")]
        if riskiest_v:
            actions.append(AIQuickAction(label=f"Focus {riskiest_v}", tab="live", vehicle_id=riskiest_v))
        structured = AIStructuredPayload(
            summary=f"Live GPS Fleet Tracking is monitoring {len(vehicles)} vehicles across the Bangalore Tech Corridor.",
            status_level="INFO",
            key_metrics=[
                AIMetricItem(label="Tracked Vehicles", value=str(len(vehicles))),
                AIMetricItem(label="Zoom Range", value="Level 2–19"),
            ],
            findings=[
                "Markers are color-coded by live driver risk score (Green/Yellow/Orange/Red).",
                "Accident-prone hotspot zones are highlighted with dashed red circles.",
            ],
            recommended_steps=[
                "Open Live Monitoring.",
                "Click any vehicle card on the right to fly the map directly to that vehicle.",
                "Click 'Fit All Vehicles' on the map to zoom back out to the full fleet.",
            ],
            suggested_tab="live",
            suggested_vehicle_id=riskiest_v,
            quick_actions=actions,
        )
        return _build_chat_out(structured, "drivraksh-rule-engine")

    # Optional LLM analysis (NVIDIA NIM or Gemini) with strict JSON schema validation
    riskiest = drivers[0] if drivers else None
    if settings.NVIDIA_API_KEY or settings.GEMINI_API_KEY:
        fleet_context = {
            "streaming_mode": settings.CONDENSE_MODE,
            "average_safety_score": round(float(avg_score), 1),
            "high_risk_or_critical_alerts": crit_count,
            "drivers": [
                {"id": d.driver_id, "name": d.name, "score": round(d.safety_score, 1), "risk": d.risk_level}
                for d in drivers[:10]
            ],
            "vehicles": [
                {"id": v.vehicle_id, "driver_id": v.current_driver_id, "status": v.status}
                for v in vehicles[:10]
            ],
            "recent_alerts": [
                {"severity": a.severity, "vehicle": a.vehicle_id, "type": a.alert_type, "message": a.message}
                for a in alerts[:5]
            ],
        }
        schema_spec = {
            "summary": "1-2 sentence concise answer grounded ONLY in Live Context",
            "status_level": "OK | WARNING | CRITICAL | INFO",
            "key_metrics": [{"label": "Metric Name", "value": "Value"}],
            "findings": ["Bullet insight 1", "Bullet insight 2"],
            "recommended_steps": ["Step 1", "Step 2"],
            "suggested_tab": "overview | live | drivers | alerts | analytics | events | scenarios | settings",
            "suggested_vehicle_id": "VH-105 or null",
            "quick_actions": [{"label": "Button Label", "tab": "live", "vehicle_id": "VH-105 or null"}],
        }
        system_prompt = (
            "You are DrivRaksh AI Copilot. Respond ONLY with a valid JSON object matching this exact schema "
            "(no markdown prose outside JSON):\n"
            f"{json.dumps(schema_spec)}\n"
            "Ground all numbers, driver IDs, and vehicle IDs strictly in the Live Context."
        )
        user_prompt = f"Live Context:\n{json.dumps(fleet_context)}\n\nUser Question: {q}"

        if settings.NVIDIA_API_KEY:
            try:
                nv_payload = {
                    "model": settings.NVIDIA_MODEL,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 700,
                }
                req = urllib.request.Request(
                    settings.NVIDIA_BASE_URL,
                    data=json.dumps(nv_payload).encode("utf-8"),
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {settings.NVIDIA_API_KEY}",
                    },
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=25) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                    raw_content = body["choices"][0]["message"]["content"]
                    validated = _parse_and_validate_ai_json(raw_content, valid_vehicle_ids)
                    if validated:
                        return _build_chat_out(validated, settings.NVIDIA_MODEL)
            except Exception:
                pass  # Fall through to Gemini or built-in validated rule engine

        if settings.GEMINI_API_KEY:
            try:
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{settings.GEMINI_MODEL}:generateContent?key={settings.GEMINI_API_KEY}"
                )
                req = urllib.request.Request(
                    url,
                    data=json.dumps({"contents": [{"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}]}).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with urllib.request.urlopen(req, timeout=8) as resp:
                    body = json.loads(resp.read().decode("utf-8"))
                    raw_content = body["candidates"][0]["content"]["parts"][0]["text"]
                    validated = _parse_and_validate_ai_json(raw_content, valid_vehicle_ids)
                    if validated:
                        return _build_chat_out(validated, settings.GEMINI_MODEL)
            except Exception:
                pass  # Fall back to built-in validated rule engine

    # Default comprehensive validated fleet & risk analysis
    structured = AIStructuredPayload(
        summary=f"Fleet average safety score is {avg_score:.1f}/100 across {len(vehicles)} vehicles and {len(drivers)} drivers, with {crit_count} High/Critical alerts.",
        status_level="CRITICAL" if crit_count > 0 else ("WARNING" if avg_score < 75 else "OK"),
        key_metrics=[
            AIMetricItem(label="Avg Score", value=f"{avg_score:.1f}/100"),
            AIMetricItem(label="Vehicles / Drivers", value=f"{len(vehicles)} / {len(drivers)}"),
            AIMetricItem(label="Critical Alerts", value=str(crit_count)),
            AIMetricItem(label="Recent Events", value=str(len(events))),
        ],
        findings=[
            f"Highest-risk driver: {riskiest.name} ({riskiest.driver_id}) — {riskiest.safety_score:.1f}/100 ({riskiest.risk_level})."
            if riskiest else "No driver records found.",
            f"Streaming mode is {settings.CONDENSE_MODE.upper()}.",
        ],
        recommended_steps=[
            "Open Driver Risk Profiles to review AI coaching recommendations.",
            "Open Live Monitoring to track vehicles and zoom to high-risk units.",
            "Use Scenario Simulator to test live pipeline alerts.",
        ],
        suggested_tab="overview",
        quick_actions=[
            AIQuickAction(label="Driver Risk Profiles", tab="drivers"),
            AIQuickAction(label="Live Monitoring Map", tab="live"),
            AIQuickAction(label="Scenario Simulator", tab="scenarios"),
        ],
    )
    return _build_chat_out(structured, "drivraksh-rule-engine")
