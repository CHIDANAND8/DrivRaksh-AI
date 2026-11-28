"""
SQLAlchemy ORM Models for DrivRaksh AI.
Defines drivers, vehicles, trips, vehicle_telemetry, driving_events, driver_risk_scores, safety_alerts.
"""

from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Float, Integer, Boolean, DateTime, Text, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from database.connection import Base


class Driver(Base):
    __tablename__ = "drivers"

    driver_id = Column(String(50), primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    license_number = Column(String(50), unique=True, nullable=False)
    phone_number = Column(String(20), nullable=True)
    safety_score = Column(Float, default=100.0)
    risk_level = Column(String(20), default="LOW RISK")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    telemetry = relationship("VehicleTelemetry", back_populates="driver")
    events = relationship("DrivingEvent", back_populates="driver")
    alerts = relationship("SafetyAlert", back_populates="driver")


class Vehicle(Base):
    __tablename__ = "vehicles"

    vehicle_id = Column(String(50), primary_key=True, index=True)
    model = Column(String(100), nullable=False)
    license_plate = Column(String(50), unique=True, nullable=False)
    status = Column(String(20), default="active")
    current_driver_id = Column(String(50), ForeignKey("drivers.driver_id"), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    telemetry = relationship("VehicleTelemetry", back_populates="vehicle")
    events = relationship("DrivingEvent", back_populates="vehicle")


class Trip(Base):
    __tablename__ = "trips"

    trip_id = Column(String(50), primary_key=True, index=True)
    driver_id = Column(String(50), ForeignKey("drivers.driver_id"), nullable=False)
    vehicle_id = Column(String(50), ForeignKey("vehicles.vehicle_id"), nullable=False)
    start_time = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    end_time = Column(DateTime, nullable=True)
    status = Column(String(20), default="in_progress")
    distance_km = Column(Float, default=0.0)
    average_speed = Column(Float, default=0.0)
    trip_score = Column(Float, default=100.0)


class VehicleTelemetry(Base):
    __tablename__ = "vehicle_telemetry"

    id = Column(Integer, primary_key=True, autoincrement=True)
    event_id = Column(String(50), unique=True, nullable=False, index=True)
    driver_id = Column(String(50), ForeignKey("drivers.driver_id"), nullable=False, index=True)
    vehicle_id = Column(String(50), ForeignKey("vehicles.vehicle_id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    speed = Column(Float, nullable=False)
    speed_limit = Column(Float, nullable=False)
    acceleration = Column(Float, nullable=False)
    braking_force = Column(Float, nullable=False)
    steering_angle = Column(Float, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    scenario_type = Column(String(50), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    driver = relationship("Driver", back_populates="telemetry")
    vehicle = relationship("Vehicle", back_populates="telemetry")


class DrivingEvent(Base):
    __tablename__ = "driving_events"

    event_id = Column(String(50), primary_key=True, index=True)
    telemetry_event_id = Column(String(50), nullable=True)
    driver_id = Column(String(50), ForeignKey("drivers.driver_id"), nullable=False, index=True)
    vehicle_id = Column(String(50), ForeignKey("vehicles.vehicle_id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    event_type = Column(String(50), nullable=False, index=True)
    severity = Column(String(20), nullable=False)
    metric_value = Column(Float, nullable=False)
    threshold_value = Column(Float, nullable=False)
    score_penalty = Column(Float, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    driver = relationship("Driver", back_populates="events")
    vehicle = relationship("Vehicle", back_populates="events")


class DriverRiskScore(Base):
    __tablename__ = "driver_risk_scores"

    id = Column(Integer, primary_key=True, autoincrement=True)
    driver_id = Column(String(50), ForeignKey("drivers.driver_id"), nullable=False, index=True)
    score = Column(Float, nullable=False)
    risk_level = Column(String(20), nullable=False)
    total_events = Column(Integer, default=0)
    overspeeding_count = Column(Integer, default=0)
    harsh_braking_count = Column(Integer, default=0)
    harsh_accel_count = Column(Integer, default=0)
    sharp_turn_count = Column(Integer, default=0)
    calculated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)


class SafetyAlert(Base):
    __tablename__ = "safety_alerts"

    alert_id = Column(String(50), primary_key=True, index=True)
    driver_id = Column(String(50), ForeignKey("drivers.driver_id"), nullable=False, index=True)
    vehicle_id = Column(String(50), ForeignKey("vehicles.vehicle_id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    alert_type = Column(String(50), nullable=False)
    severity = Column(String(20), nullable=False, index=True)
    message = Column(Text, nullable=False)
    recommendation = Column(Text, nullable=False)
    is_acknowledged = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    driver = relationship("Driver", back_populates="alerts")
