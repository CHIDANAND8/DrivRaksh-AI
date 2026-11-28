"""
Pydantic API Request and Response Schemas for DrivRaksh AI FastAPI Backend.
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class TelemetryIn(BaseModel):
    event_id: str
    driver_id: str
    vehicle_id: str
    timestamp: datetime
    speed: float = Field(..., ge=0, le=300)
    speed_limit: float = Field(..., ge=10, le=150)
    acceleration: float = Field(..., ge=-15.0, le=15.0)
    braking_force: float = Field(..., ge=0.0, le=100.0)
    steering_angle: float = Field(..., ge=-180.0, le=180.0)
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    scenario_type: str = "normal"


class TelemetryOut(TelemetryIn):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class DriverOut(BaseModel):
    driver_id: str
    name: str
    license_number: str
    phone_number: Optional[str] = None
    safety_score: float
    risk_level: str
    total_events: int = 0
    trips: int = 0
    recommendation: Optional[str] = None
    recommendations: List[str] = []
    created_at: datetime

    class Config:
        from_attributes = True


class VehicleOut(BaseModel):
    vehicle_id: str
    model: str
    license_plate: str
    status: str
    current_driver_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DrivingEventOut(BaseModel):
    event_id: str
    telemetry_event_id: Optional[str]
    driver_id: str
    vehicle_id: str
    timestamp: datetime
    event_type: str
    severity: str
    metric_value: float
    threshold_value: float
    score_penalty: float
    latitude: float
    longitude: float

    class Config:
        from_attributes = True


class SafetyAlertOut(BaseModel):
    alert_id: str
    driver_id: str
    vehicle_id: str
    timestamp: datetime
    alert_type: str
    severity: str
    message: str
    recommendation: str
    is_acknowledged: bool

    class Config:
        from_attributes = True


class FleetOverviewOut(BaseModel):
    total_vehicles: int
    active_drivers: int
    average_safety_score: float
    high_risk_drivers: int
    critical_alerts_count: int
    total_events_today: int
    streaming_mode: str


class AIChatIn(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)


class AIChatOut(BaseModel):
    reply: str
    suggested_tab: Optional[str] = None
    suggested_vehicle_id: Optional[str] = None
    quick_actions: List[Dict[str, str]] = []
