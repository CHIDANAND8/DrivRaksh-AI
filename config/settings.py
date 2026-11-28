"""
DrivRaksh AI Configuration Management.
Provides environment-driven configuration with robust validation and fallbacks.
"""

import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, model_validator


class Settings(BaseSettings):
    # App Settings
    APP_ENV: str = Field(default="development", description="Environment: development, staging, production")
    APP_NAME: str = Field(default="DrivRaksh AI", description="Application Title")
    APP_VERSION: str = Field(default="1.0.0", description="Application Version")
    LOG_LEVEL: str = Field(default="INFO", description="Logging verbosity")

    # Streaming / Condense Configuration
    # Modes: 'condense' (Live Condense Platform), 'local' (Local Kafka), 'mock' (Isolated queue for tests & local demo)
    CONDENSE_MODE: str = Field(default="mock", description="Streaming mode: 'condense', 'local', 'mock'")
    CONDENSE_BOOTSTRAP_SERVERS: str = Field(default="localhost:9092", description="Kafka / Condense bootstrap servers")
    CONDENSE_API_KEY: str = Field(default="", description="Condense SASL API Key / Username")
    CONDENSE_API_SECRET: str = Field(default="", description="Condense SASL Secret / Password")
    CONDENSE_SECURITY_PROTOCOL: str = Field(default="SASL_SSL", description="Security protocol (e.g. SASL_SSL or PLAINTEXT)")
    CONDENSE_SASL_MECHANISM: str = Field(default="PLAIN", description="SASL mechanism (e.g. PLAIN or SCRAM-SHA-256)")

    # Hackathon Team Prefix (MANDATORY per Hackathon Manual Section 07)
    CONDENSE_TEAM_PREFIX: str = Field(default="", description="Assigned team prefix for Condense ACLs e.g. 'byte-runners'")

    # Standard Condense / Kafka Broker Aliases (matches Condense example apps)
    KAFKA_BROKERS: str = Field(default="", description="Kafka / Condense broker host:port")
    KAFKA_TOPIC: str = Field(default="quantumx.vehicle_telemetry", description="Primary Kafka telemetry topic")
    KAFKA_CLIENT_ID: str = Field(default="drivraksh-telemetry-producer", description="Kafka client identifier")
    KAFKA_SASL_USERNAME: str = Field(default="", description="Kafka SASL username")
    KAFKA_SASL_PASSWORD: str = Field(default="", description="Kafka SASL password")
    KAFKA_SASL_MECHANISM: str = Field(default="SCRAM-SHA-512", description="Kafka SASL mechanism")
    KAFKA_SSL: bool = Field(default=False, description="Enable SSL/TLS for Kafka connection")
    SEND_INTERVAL_MS: int = Field(default=2000, description="Telemetry stream interval in milliseconds")

    @model_validator(mode="after")
    def _sync_kafka_and_condense_vars(self) -> "Settings":
        """Allow either CONDENSE_* or standard Condense KAFKA_* env vars to configure the broker."""
        if self.KAFKA_BROKERS and self.CONDENSE_BOOTSTRAP_SERVERS == "localhost:9092":
            self.CONDENSE_BOOTSTRAP_SERVERS = self.KAFKA_BROKERS
        elif not self.KAFKA_BROKERS:
            self.KAFKA_BROKERS = self.CONDENSE_BOOTSTRAP_SERVERS

        if self.KAFKA_SASL_USERNAME and not self.CONDENSE_API_KEY:
            self.CONDENSE_API_KEY = self.KAFKA_SASL_USERNAME
        elif not self.KAFKA_SASL_USERNAME:
            self.KAFKA_SASL_USERNAME = self.CONDENSE_API_KEY

        if self.KAFKA_SASL_PASSWORD and not self.CONDENSE_API_SECRET:
            self.CONDENSE_API_SECRET = self.KAFKA_SASL_PASSWORD
        elif not self.KAFKA_SASL_PASSWORD:
            self.KAFKA_SASL_PASSWORD = self.CONDENSE_API_SECRET

        if self.KAFKA_SASL_MECHANISM:
            self.CONDENSE_SASL_MECHANISM = self.KAFKA_SASL_MECHANISM
        return self

    # Kafka Topic Names (dynamically prefixed with team prefix if provided)
    @property
    def TOPIC_VEHICLE_TELEMETRY(self) -> str:
        prefix = f"{self.CONDENSE_TEAM_PREFIX}." if self.CONDENSE_TEAM_PREFIX else ""
        return f"{prefix}vehicle_telemetry"

    @property
    def TOPIC_DRIVER_EVENTS(self) -> str:
        prefix = f"{self.CONDENSE_TEAM_PREFIX}." if self.CONDENSE_TEAM_PREFIX else ""
        return f"{prefix}driver_events"

    @property
    def TOPIC_SAFETY_ALERTS(self) -> str:
        prefix = f"{self.CONDENSE_TEAM_PREFIX}." if self.CONDENSE_TEAM_PREFIX else ""
        return f"{prefix}safety_alerts"

    @property
    def TOPIC_DRIVER_RISK_SCORES(self) -> str:
        prefix = f"{self.CONDENSE_TEAM_PREFIX}." if self.CONDENSE_TEAM_PREFIX else ""
        return f"{prefix}driver_risk_scores"

    # Database Configuration
    POSTGRES_USER: str = Field(default="drivraksh_admin")
    POSTGRES_PASSWORD: str = Field(default="drivraksh_secure_password")
    POSTGRES_DB: str = Field(default="drivraksh_db")
    POSTGRES_HOST: str = Field(default="localhost")
    POSTGRES_PORT: int = Field(default=5432)
    DATABASE_URL: str = Field(
        default="postgresql://drivraksh_admin:drivraksh_secure_password@localhost:5432/drivraksh_db"
    )
    DATABASE_URL_MOCK: str = Field(default="sqlite:///./drivraksh_local.db")

    # API Configuration
    BACKEND_HOST: str = Field(default="0.0.0.0")
    BACKEND_PORT: int = Field(default=8000)
    BACKEND_CORS_ORIGINS: List[str] = Field(default=["http://localhost:3000", "http://localhost:8501"])

    # Frontend Configuration
    STREAMLIT_SERVER_PORT: int = Field(default=8501)
    STREAMLIT_SERVER_ADDRESS: str = Field(default="0.0.0.0")
    BACKEND_API_BASE_URL: str = Field(default="http://localhost:8000/api")

    # Safety Thresholds & AI Parameters
    OVERSPEED_THRESHOLD_PERCENT: float = Field(default=1.10, description="10% over speed limit")
    HARSH_BRAKE_THRESHOLD_MS2: float = Field(default=-4.5, description="Acceleration threshold in m/s^2 for harsh braking")
    HARSH_ACCEL_THRESHOLD_MS2: float = Field(default=3.8, description="Acceleration threshold in m/s^2 for harsh acceleration")
    SHARP_TURN_THRESHOLD_DEG: float = Field(default=35.0, description="Steering angle threshold in degrees for sharp turn")

    # Optional Free-Tier LLM (NVIDIA NIM / Google AI Studio Gemini API)
    NVIDIA_API_KEY: str = Field(default="", description="Optional NVIDIA NIM API key (nvapi-...) for AI Copilot")
    NVIDIA_MODEL: str = Field(default="meta/llama-3.1-8b-instruct", description="NVIDIA NIM model name")
    NVIDIA_BASE_URL: str = Field(default="https://integrate.api.nvidia.com/v1/chat/completions", description="NVIDIA NIM endpoint")
    GEMINI_API_KEY: str = Field(default="", description="Optional Gemini API key for AI Copilot")
    GEMINI_MODEL: str = Field(default="gemini-2.0-flash", description="Gemini model name")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
