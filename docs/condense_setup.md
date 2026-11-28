# Condense Event Streaming Setup Guide for DrivRaksh AI

## 1. Overview
DrivRaksh AI uses **Condense** as the enterprise event-streaming backbone for high-throughput vehicle telemetry ingestion and real-time safety alert distribution.

---

## 2. Topic Architecture
The following Kafka-compatible topics are configured on Condense:

1. `vehicle_telemetry`: High-frequency raw sensor data streams (speed, GPS, acceleration, steering angle, braking force).
2. `driver_events`: Unsafe driving events detected by the rule-based AI engine (overspeeding, harsh braking, sharp turning).
3. `safety_alerts`: High-priority safety notifications delivered in real-time to fleet managers.
4. `driver_risk_scores`: Continuously computed driver safety ratings (0–100 scale).

---

## 3. Configuration & Credentials

To connect DrivRaksh AI to your live Condense cluster, update `.env`:

```ini
CONDENSE_MODE=condense
CONDENSE_BOOTSTRAP_SERVERS=<your_condense_cluster_bootstrap_url>
CONDENSE_API_KEY=<your_condense_sasl_api_key>
CONDENSE_API_SECRET=<your_condense_sasl_api_secret>
CONDENSE_SECURITY_PROTOCOL=SASL_SSL
CONDENSE_SASL_MECHANISM=PLAIN
```

### Local & Offline Fallbacks
- To run against a local Kafka or Redpanda instance:
  ```ini
  CONDENSE_MODE=local
  CONDENSE_BOOTSTRAP_SERVERS=localhost:9092
  ```
- To run with zero external dependencies (instant hackathon simulation mode):
  ```ini
  CONDENSE_MODE=mock
  ```

---

## 4. Verification Check
Run the integration verification script:
```powershell
python tests/verify_phase_3.py
```
This tests producer emission, consumer polling, JSON schema serialization, and duplicate rejection.
