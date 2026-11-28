# DrivRaksh AI - Database Initialization
CREATE TABLE IF NOT EXISTS drivers (
    driver_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    license_number VARCHAR(50) UNIQUE NOT NULL,
    phone_number VARCHAR(20),
    safety_score FLOAT DEFAULT 100.0,
    risk_level VARCHAR(20) DEFAULT 'LOW RISK',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id VARCHAR(50) PRIMARY KEY,
    model VARCHAR(100) NOT NULL,
    license_plate VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    current_driver_id VARCHAR(50) REFERENCES drivers(driver_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trips (
    trip_id VARCHAR(50) PRIMARY KEY,
    driver_id VARCHAR(50) REFERENCES drivers(driver_id),
    vehicle_id VARCHAR(50) REFERENCES vehicles(vehicle_id),
    start_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'in_progress',
    distance_km FLOAT DEFAULT 0.0,
    average_speed FLOAT DEFAULT 0.0,
    trip_score FLOAT DEFAULT 100.0
);

CREATE TABLE IF NOT EXISTS vehicle_telemetry (
    id BIGSERIAL PRIMARY KEY,
    event_id UUID NOT NULL UNIQUE,
    driver_id VARCHAR(50) REFERENCES drivers(driver_id),
    vehicle_id VARCHAR(50) REFERENCES vehicles(vehicle_id),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    speed FLOAT NOT NULL,
    speed_limit FLOAT NOT NULL,
    acceleration FLOAT NOT NULL,
    braking_force FLOAT NOT NULL,
    steering_angle FLOAT NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    scenario_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_telemetry_driver_time ON vehicle_telemetry(driver_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_telemetry_vehicle_time ON vehicle_telemetry(vehicle_id, timestamp DESC);

CREATE TABLE IF NOT EXISTS driving_events (
    event_id VARCHAR(50) PRIMARY KEY,
    telemetry_event_id UUID REFERENCES vehicle_telemetry(event_id),
    driver_id VARCHAR(50) REFERENCES drivers(driver_id),
    vehicle_id VARCHAR(50) REFERENCES vehicles(vehicle_id),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    metric_value FLOAT NOT NULL,
    threshold_value FLOAT NOT NULL,
    score_penalty FLOAT NOT NULL,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_events_driver ON driving_events(driver_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_events_type ON driving_events(event_type);

CREATE TABLE IF NOT EXISTS driver_risk_scores (
    id BIGSERIAL PRIMARY KEY,
    driver_id VARCHAR(50) REFERENCES drivers(driver_id),
    score FLOAT NOT NULL,
    risk_level VARCHAR(20) NOT NULL,
    total_events INT DEFAULT 0,
    overspeeding_count INT DEFAULT 0,
    harsh_braking_count INT DEFAULT 0,
    harsh_accel_count INT DEFAULT 0,
    sharp_turn_count INT DEFAULT 0,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS safety_alerts (
    alert_id VARCHAR(50) PRIMARY KEY,
    driver_id VARCHAR(50) REFERENCES drivers(driver_id),
    vehicle_id VARCHAR(50) REFERENCES vehicles(vehicle_id),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    recommendation TEXT NOT NULL,
    is_acknowledged BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alerts_severity ON safety_alerts(severity, timestamp DESC);
