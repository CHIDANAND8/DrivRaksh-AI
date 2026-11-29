# DrivRaksh AI

**DrivRaksh AI** *(Predict Risk. Prevent Accidents. Protect Lives.)* is a real-time intelligent driver behaviour monitoring and road safety platform. It streams live vehicle telemetry through **Condense Kafka**, detects unsafe driving patterns, computes dynamic `0–100` driver safety scores, generates real-time interventions, and surfaces fleet intelligence through an interactive command center and AI Copilot.

[Architecture Diagrams](docs/diagrams/drivraksh_diagrams.html) · [Condense Setup](docs/condense_setup.md) · [API Contract](docs/api_contract.md) · [Hackathon Presentation](docs/hackathon_presentation.md)

![DrivRaksh AI Live Fleet Command Center & AI Copilot](docs/diagrams/drivraksh_live_dashboard.jpg)

---

## The problem

Commercial fleet operators rely on vehicle telemetry to track assets and ensure road safety. However, raw GPS coordinates and speed logs alone do not provide immediate situational intelligence. Dangerous habits—such as **overspeeding**, **harsh braking**, **aggressive acceleration**, and **sharp cornering**—often go unnoticed until after an accident, cargo damage, or insurance claim has occurred.

Some infractions are isolated spikes, while others form recurring risk patterns across specific drivers or accident-prone road corridors. Without real-time stream processing and automated scoring, fleet managers lack the visibility needed to intervene early.

---

## Our solution

**DrivRaksh AI** transforms raw vehicle telemetry into real-time road safety intelligence across four layers:

1. **Real-Time Telemetry Streaming:** Vehicle speed, acceleration, braking force, steering angle, and GPS coordinates are ingested into **Condense** Kafka topics in real time.
2. **AI Behaviour & Risk Scoring Engine:** Evaluates incoming telemetry against calibrated safety thresholds and ML risk models to detect infractions, update `0–100` driver safety scores, classify risk tiers (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), and generate contextual coaching recommendations.
3. **FastAPI + PostgreSQL Persistence:** Persists vehicles, drivers, telemetry snapshots, driving events, risk score history, and safety alerts in **PostgreSQL** (with automatic **SQLite** fallback for local development).
4. **Interactive Fleet Command Center & AI Copilot:** A **React 18 + Vite** dashboard featuring live KPIs, a click-to-zoom **Leaflet (OpenStreetMap)** GPS fleet map, driver risk profiles with AI recommendations, real-time safety alerts, a live Scenario Simulator, and a **Pydantic-validated AI Copilot** (`NVIDIA NIM` / `Gemini` with built-in rule-engine fallback).

---

## System architecture

![DrivRaksh AI System Architecture](docs/diagrams/drivraksh_architecture.svg)

The **Vehicle Telemetry Simulator** (or the **Scenario Simulator** in the UI) publishes live telemetry events into Condense. The **Consumer & AI Engine** independently validates each observation, flags unsafe driving events, recalculates driver risk scores, and emits structured alerts and score updates.

![DrivRaksh AI Real-Time Event & Risk Scoring Flow](docs/diagrams/drivraksh_data_flow.svg)

The **FastAPI** backend exposes REST endpoints (`/api/vehicles`, `/api/drivers`, `/api/telemetry`, `/api/events`, `/api/alerts`, `/api/analytics/overview`, `/api/ai/chat`) consumed by the **React Fleet Command Center**.

---

## How Condense fits into our architecture

Condense serves as the managed event-streaming backbone of DrivRaksh AI using `confluent-kafka` with `SASL_PLAINTEXT` / `SCRAM-SHA-512` authentication under the `quantumx` workspace prefix:

| Topic | Direction | Purpose |
|---|---|---|
| `quantumx.vehicle_telemetry` | Input | Raw vehicle speed, acceleration, braking, steering, and GPS telemetry |
| `quantumx.driver_events` | Output | Detected unsafe driving infractions with severity and penalty |
| `quantumx.safety_alerts` | Output | Real-time `HIGH` / `CRITICAL` fleet safety interventions |
| `quantumx.driver_risk_scores` | Output | Updated `0–100` driver safety scores and risk tier snapshots |

Environment variables support both `CONDENSE_*` and Condense-standard `KAFKA_*` keys (documented in [.env.example](.env.example) and [condense_envs.json](condense_envs.json)). The application is containerized via [Dockerfile](Dockerfile) (`python:3.11-slim` on Debian Trixie) and [docker-compose.yml](docker-compose.yml).

---

## Detection thresholds & risk tiers

### Infraction detection rules (`config/settings.py`)

| Behaviour | Condition | Default Threshold |
|---|---|---|
| **Overspeeding** | Speed exceeds posted limit | `> 110%` of `speed_limit` |
| **Harsh Braking** | Sudden negative acceleration / high brake force | `< -4.5 m/s²` |
| **Aggressive Acceleration** | Rapid positive throttle spike | `> 3.8 m/s²` |
| **Sharp Turning** | High lateral steering angle at speed | `> 35.0°` |

### Driver risk classification

| Safety Score | Risk Tier | Action |
|---|---|---|
| `90 – 100` | `LOW RISK` | Exemplary safe driving |
| `70 – 89` | `MEDIUM RISK` | Monitor driving patterns |
| `40 – 69` | `HIGH RISK` | Coaching advised |
| `0 – 39` | `CRITICAL RISK` | Urgent supervisor intervention |

---

## Tech stack

- **Streaming:** Condense, Apache Kafka (`confluent-kafka`, `SCRAM-SHA-512`)
- **Backend & Validation:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy
- **Database:** PostgreSQL (`psycopg2-binary`) with automatic SQLite local fallback (`drivraksh_local.db`)
- **AI / ML:** Scikit-learn, Pandas, NumPy, Joblib, NVIDIA NIM (`nvidia/nemotron-3-ultra-550b-a55b`) / Gemini API
- **Frontend:** React 18, Vite, Lucide Icons, Leaflet (OpenStreetMap)
- **DevOps & Testing:** Docker, Docker Compose, Pytest

---

## Limitations and future work

- **Synthetic telemetry:** Current validation uses simulated vehicle telemetry and controlled scenario injection; connecting live OBD-II / CAN-bus hardware would validate real-world sensor noise and network jitter.
- **Remote database reachability:** Cloud-deployed Condense output connectors require a publicly reachable PostgreSQL instance (e.g., Neon, Supabase, RDS, or a TCP tunnel) rather than `localhost`.
- **Fatigue & vision pipeline:** OpenCV-based driver fatigue monitoring is included as an optional capability and can be wired to live in-cab camera streams in future iterations.
- **Automated dispatch alerts:** Future work includes WhatsApp/SMS/Slack notifications and automated trip coaching summaries for `CRITICAL RISK` drivers.

---

## Try it yourself

### Prerequisites
- **Python 3.11+** and **Node.js 18+**
- *(Optional)* **Docker Desktop** for containerized PostgreSQL

### 1. Configure environment variables
Copy `.env.example` to `.env` and fill in your Condense credentials (and optional `NVIDIA_API_KEY` or `GEMINI_API_KEY` for the AI Copilot):

```powershell
cp .env.example .env
```

### 2. Start the FastAPI backend
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
*(Or run `.\start_backend.bat` on Windows. If local PostgreSQL is not running, the backend automatically falls back to `drivraksh_local.db` and seeds initial fleet drivers and vehicles.)*

### 3. Start the React dashboard
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:3000`** in your browser. Use **Live Monitoring** to click vehicle cards and zoom the GPS map, **Driver Risk Profiles** for AI coaching tips, **Scenario Simulator** to inject live events, and **DrivRaksh AI Bot** (bottom-right) for structured system analysis.

### 4. Run tests
```powershell
python -m pytest tests/ -v
```

---

## Declarations & license

- **License:** Released under the [MIT License](LICENSE).
- **AI Tools Used:** Built with assistance from **Antigravity** (AI coding assistant) for backend/frontend scaffolding, debugging, Condense configuration, and documentation diagrams.
