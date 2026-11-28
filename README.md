# DrivRaksh AI 🛡️
> **Predict Risk. Prevent Accidents. Protect Lives.**  
> *Intelligent Driver Behaviour & Road Safety Platform*

---

## 📌 Overview
**DrivRaksh AI** is an intelligent, high-throughput road safety and driver monitoring platform designed for our company hackathon. By transforming raw vehicle telemetry into real-time safety intelligence, DrivRaksh AI detects dangerous driving behaviours (overspeeding, harsh braking, aggressive acceleration, sharp cornering), computes transparent rolling safety scores (0–100), predicts risk using machine learning, triggers real-time safety alerts, and empowers fleet managers with an interactive situational dashboard.

---

## 🏗️ System Architecture
```
Vehicle Telemetry Simulator (Normal, Overspeed, Harsh Braking, Sharp Turn, Mixed)
                  │
                  ▼
         Kafka / Condense Producer
                  │
                  ▼
┌────────────────────────────────────────────────────────┐
│      Condense / Apache Kafka Event Streaming           │
│   (Topics: vehicle_telemetry, driver_events, alerts)   │
└────────────────────────────────────────────────────────┘
                  │
                  ▼
         Kafka / Condense Consumer
                  │
                  ▼
┌────────────────────────────────────────────────────────┐
│           AI Driver Behaviour & Risk Engine            │
│  - Rule-based Multi-parameter Detector                 │
│  - Dynamic Rolling Risk Scoring (0 - 100)              │
│  - ML Risk Prediction (Scikit-Learn / XGBoost)         │
│  - Contextual Safety Recommendations                   │
└────────────────────────────────────────────────────────┘
                  │
        ┌─────────┴─────────┐
        ▼                   ▼
PostgreSQL Database    FastAPI Backend (/docs)
        │                   │
        └─────────┬─────────┘
                  ▼
Streamlit Fleet Command Dashboard (Dark Navy Road-Safety Theme)
```

---

## 📂 Project Structure & Directory Walkthrough

| Directory / File | Description |
|---|---|
| `producer/` | Vehicle telemetry simulator and Kafka/Condense producer implementations. |
| `consumer/` | Event stream consumers, validation filters, and processing orchestrators. |
| `backend/` | Production-grade FastAPI backend with routes, Pydantic schemas, and services. |
| `ai_engine/` | Behaviour detection rules, 0-100 risk scoring formulas, ML models, and safety recommendation generation. |
| `dashboard/` | Modern Streamlit command center featuring live GPS tracking, KPI cards, and Plotly analytics. |
| `database/` | PostgreSQL SQLAlchemy ORM models, CRUD repository layers, and SQL initialization scripts. |
| `config/` | Centralized environment configurations (`settings.py`) and structured logging (`logging_config.py`). |
| `schemas/` | Standardized JSON schemas (`telemetry_schema.json`) guaranteeing contract integrity. |
| `models/` | Serialized machine learning models (`.joblib`) for driver risk prediction. |
| `data/` | Sample and processed synthetic driving datasets for offline training and evaluation. |
| `tests/` | Pytest automated test suites for unit, integration, and end-to-end pipeline validation. |
| `docs/` | Architecture specs, API contracts, Condense guides, and hackathon presentation decks. |
| `run.py` | Unified execution entry point for local simulation and multi-service startup. |

---

## ⚙️ Configuration & Streaming Modes
DrivRaksh AI provides an abstraction layer supporting three transparent operating modes configured via `.env`:
1. `CONDENSE_MODE=condense` — Connects directly to high-performance Condense managed streaming infrastructure via SASL_SSL.
2. `CONDENSE_MODE=local` — Connects to a standard local Apache Kafka / Redpanda broker.
3. `CONDENSE_MODE=mock` — In-memory thread-safe event queue enabling immediate isolated development, offline evaluation, and zero-dependency testing.

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- Python 3.10+
- (Optional) Docker & Docker Compose for PostgreSQL / Kafka

### 2. Environment Setup
```powershell
# Windows PowerShell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
```

```bash
# Linux / macOS
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

### 3. Launch Services
```powershell
# Run FastAPI Backend
uvicorn backend.main:app --reload --port 8000

# Run Streamlit Fleet Command Center
streamlit run dashboard/app.py
```

---

## 👥 Hackathon Team Collaboration
Work is divided across three coordinated workstreams:
- **Workstream 1 (Backend & Streaming):** Condense integration, Kafka producer/consumer, PostgreSQL, and FastAPI endpoints.
- **Workstream 2 (AI/ML & Risk Engine):** Behaviour detection, 0–100 risk scoring formula, ML classification, and safety advice.
- **Workstream 3 (Frontend & DevOps):** Streamlit dashboard, Plotly visualizations, Docker deployment, and presentation.

---

## 📄 License & Hackathon Attribution
Developed for the **Condense Hackathon**.  
*Predict Risk. Prevent Accidents. Protect Lives.*
