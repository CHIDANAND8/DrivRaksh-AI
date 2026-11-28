"""
Data Service Client for Streamlit Dashboard.
Retrieves backend data with robust fallbacks to local DB or simulation if backend is launching.
"""

import os
import requests
import pandas as pd
from typing import Dict, Any, List, Optional
from config.settings import settings
from database.connection import SessionLocal
from database.crud import (
    get_all_vehicles, get_all_drivers, get_recent_telemetry,
    get_recent_events, get_recent_alerts
)


class DashboardDataClient:
    """
    Fetches real-time telemetry, fleet KPIs, and analytics from FastAPI backend
    or directly via SQLAlchemy repository when offline.
    """

    def __init__(self, base_url: Optional[str] = None):
        self.base_url = base_url or settings.BACKEND_API_BASE_URL

    def get_overview_kpis(self) -> Dict[str, Any]:
        """Fetches fleet overview KPIs."""
        try:
            resp = requests.get(f"{self.base_url}/analytics/overview", timeout=1.5)
            if resp.status_code == 200:
                data = resp.json()
                data["data_source"] = "LIVE FASTAPI BACKEND"
                return data
        except Exception:
            pass

        # Fallback to direct DB query
        db = SessionLocal()
        try:
            from database.models import Vehicle, Driver, SafetyAlert, DrivingEvent
            from sqlalchemy import func
            tot_veh = db.query(Vehicle).count() or 5
            tot_drv = db.query(Driver).count() or 5
            avg_score = db.query(func.avg(Driver.safety_score)).scalar() or 92.4
            high_risk = db.query(Driver).filter(Driver.safety_score < 70.0).count()
            crit_alerts = db.query(SafetyAlert).filter(SafetyAlert.severity.in_(["HIGH", "CRITICAL"])).count()
            tot_events = db.query(DrivingEvent).count()

            return {
                "total_vehicles": tot_veh,
                "active_drivers": tot_drv,
                "average_safety_score": round(float(avg_score), 1),
                "high_risk_drivers": high_risk,
                "critical_alerts_count": crit_alerts,
                "total_events_today": tot_events,
                "streaming_mode": settings.CONDENSE_MODE,
                "data_source": "DIRECT LOCAL DATABASE"
            }
        finally:
            db.close()

    def get_live_vehicles(self) -> List[Dict[str, Any]]:
        """Fetches latest telemetry snapshot per vehicle."""
        # Try fetching from API first
        try:
            resp = requests.get(f"{self.base_url}/telemetry?limit=50", timeout=1.5)
            if resp.status_code == 200:
                raw_list = resp.json()
                if raw_list:
                    seen = {}
                    for t in raw_list:
                        vid = t["vehicle_id"]
                        if vid not in seen:
                            ts_str = t["timestamp"]
                            if "T" in ts_str:
                                ts_str = ts_str.split("T")[1][:8]
                            seen[vid] = {
                                "vehicle_id": t["vehicle_id"],
                                "driver_id": t["driver_id"],
                                "speed": t["speed"],
                                "speed_limit": t["speed_limit"],
                                "acceleration": t["acceleration"],
                                "braking_force": t["braking_force"],
                                "steering_angle": t["steering_angle"],
                                "latitude": t["latitude"],
                                "longitude": t["longitude"],
                                "scenario_type": t.get("scenario_type", "normal"),
                                "timestamp": ts_str
                            }
                    if seen:
                        return list(seen.values())
        except Exception:
            pass

        # Fallback to local DB query
        db = SessionLocal()
        try:
            telemetry_list = get_recent_telemetry(db, limit=100)
            seen_vehicles = {}
            for t in telemetry_list:
                if t.vehicle_id not in seen_vehicles:
                    seen_vehicles[t.vehicle_id] = {
                        "vehicle_id": t.vehicle_id,
                        "driver_id": t.driver_id,
                        "speed": t.speed,
                        "speed_limit": t.speed_limit,
                        "acceleration": t.acceleration,
                        "braking_force": t.braking_force,
                        "steering_angle": t.steering_angle,
                        "latitude": t.latitude,
                        "longitude": t.longitude,
                        "scenario_type": t.scenario_type,
                        "timestamp": t.timestamp.strftime("%H:%M:%S")
                    }
            return list(seen_vehicles.values())
        finally:
            db.close()

    def get_recent_alerts_df(self) -> pd.DataFrame:
        """Fetches safety alerts as DataFrame."""
        db = SessionLocal()
        try:
            alerts = get_recent_alerts(db, limit=50)
            if not alerts:
                return pd.DataFrame(columns=["timestamp", "vehicle_id", "driver_id", "severity", "alert_type", "message"])
            return pd.DataFrame([
                {
                    "timestamp": a.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
                    "vehicle_id": a.vehicle_id,
                    "driver_id": a.driver_id,
                    "severity": a.severity,
                    "alert_type": a.alert_type,
                    "message": a.message,
                    "recommendation": a.recommendation
                }
                for a in alerts
            ])
        finally:
            db.close()

    def get_drivers_df(self) -> pd.DataFrame:
        """Fetches drivers profile DataFrame."""
        db = SessionLocal()
        try:
            drivers = get_all_drivers(db, limit=50)
            if not drivers:
                return pd.DataFrame(columns=["driver_id", "name", "safety_score", "risk_level"])
            return pd.DataFrame([
                {
                    "driver_id": d.driver_id,
                    "name": d.name,
                    "license_number": d.license_number,
                    "safety_score": d.safety_score,
                    "risk_level": d.risk_level
                }
                for d in drivers
            ])
        finally:
            db.close()
