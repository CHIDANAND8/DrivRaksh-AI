# DrivRaksh AI — Condense Hackathon Presentation & Live Demo Guide

## Tagline: Predict Risk. Prevent Accidents. Protect Lives.

---

## 1. Problem Statement & Road-Safety Challenges
- Commercial fleet accidents cause thousands of fatalities and billions in operational losses annually.
- Telematics systems are historically **reactive**: data is logged to disk or uploaded in bulk hours after a crash occurred.
- Traditional threshold alerts lack **context**: a single hard-brake shouldn't penalize a driver the same way as continuous aggressive driving.
- Fleets lack real-time predictive intelligence to intervene **before** a dangerous habit leads to a collision.

---

## 2. Proposed Solution: DrivRaksh AI
DrivRaksh AI transforms raw high-frequency vehicle telemetry into **actionable real-time safety intelligence**:
1. **High-Throughput Streaming with Condense**: Instantaneous sub-second ingestion of telemetry events.
2. **Multi-Parameter Behaviour Detection**: Immediate identification of overspeeding, harsh deceleration, aggressive acceleration, and sharp cornering.
3. **Transparent 0–100 Dynamic Risk Scoring**: Rolling window scoring accounting for event frequency, severity multipliers, and clean driving recovery.
4. **Machine Learning Risk Prediction**: Random Forest / Gradient Boosting classification predicting high-risk driver states from kinematic patterns.
5. **Real-Time Fleet Command Center**: Live interactive dark-navy dashboard with GPS tracking, KPI cards, and safety recommendations.

---

## 3. Technology Stack
- **Streaming:** Condense Managed Kafka-compatible Event Streaming
- **Processing & ML:** Python, Pandas, NumPy, Scikit-learn, Joblib
- **Backend:** FastAPI, Pydantic, SQLAlchemy ORM
- **Database:** PostgreSQL (with SQLite development fallback)
- **Frontend:** Streamlit, Plotly Express & Graph Objects
- **DevOps:** Docker, Docker Compose

---

## 4. Live Hackathon Demonstration Sequence

### Scenario 1: Normal Cruising
1. Navigate to the **Simulation Trigger** tab in the dashboard.
2. Select **normal** scenario for `DRV-1001` and click **Emit Telemetry Event**.
3. **Outcome:** Telemetry is ingested; no violations detected; driver maintains a healthy **100/100 LOW RISK** score.

### Scenario 2: Severe Overspeeding
1. Select **overspeeding** scenario with a speed limit of 50 km/h. Click **Emit Telemetry Event**.
2. **Outcome:** Ingestion via Condense/Kafka; AI detector flags critical overspeeding; safety alert generated; driver score drops from 100 to 85 (MEDIUM RISK).

### Scenario 3: Harsh Braking & Risk Escalation
1. Select **harsh_braking** scenario twice consecutively.
2. **Outcome:** Violent deceleration detected ($-6.5\text{ m/s}^2$); multiple penalties compound; driver score drops to 60 (**HIGH RISK**); contextual safety recommendation generated: *"Increase following distance to at least 3 seconds to avoid panic braking."*

### Scenario 4: Fleet Overview & Incident Center
1. Navigate to **Overview Dashboard**: Observe live GPS markers on Bangalore map, KPI metric cards updated, and high-priority alerts feed populated.

---

## 5. Business Impact & ROI
- **30–45% Reduction in Risky Incidents:** Real-time feedback curbs dangerous habits rapidly.
- **15–20% Fuel & Maintenance Savings:** Eliminating harsh throttle and aggressive braking minimizes wear.
- **Reduced Insurance Premiums:** Verifiable driver safety scores lower commercial liability rates.
