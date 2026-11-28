"""
FastAPI Main Application Entry Point for DrivRaksh AI.
Provides CORS, API versioning, Swagger documentation at /docs, and health probes.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database.connection import init_db
from backend.routes.api_router import router as api_router
from config.settings import settings
from config.logging_config import app_logger

# Initialize Database tables
init_db()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Intelligent Driver Behaviour & Road Safety Platform REST Backend. Tagline: Predict Risk. Prevent Accidents. Protect Lives.",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for Streamlit and frontend consumers
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routes
app.include_router(api_router, prefix="/api")


@app.get("/health", summary="Service health check")
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "streaming_mode": settings.CONDENSE_MODE
    }


@app.get("/api/system/status", summary="System operational status")
def system_status():
    return {
        "app_env": settings.APP_ENV,
        "condense_mode": settings.CONDENSE_MODE,
        "bootstrap_servers": settings.CONDENSE_BOOTSTRAP_SERVERS,
        "topics": {
            "telemetry": settings.TOPIC_VEHICLE_TELEMETRY,
            "events": settings.TOPIC_DRIVER_EVENTS,
            "alerts": settings.TOPIC_SAFETY_ALERTS,
            "risk_scores": settings.TOPIC_DRIVER_RISK_SCORES
        }
    }
