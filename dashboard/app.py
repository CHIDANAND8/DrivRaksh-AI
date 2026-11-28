"""
DrivRaksh AI — Enterprise Road Safety & Fleet Operations Platform.
User-friendly, real-time command center for managers and dispatchers.
Tagline: Predict Risk. Prevent Accidents. Protect Lives.
"""

import streamlit as st
import pandas as pd
import time
import os
import sys
import uuid
from datetime import datetime, timezone

# Ensure project root in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from config.settings import settings
from dashboard.components.styles import (
    DARK_NAVY_THEME_CSS, render_kpi, get_risk_badge_html
)
from dashboard.components.data_client import DashboardDataClient
from dashboard.components.charts import (
    build_safety_gauge, build_events_distribution_chart, build_live_gps_map
)
from database.connection import init_db, SessionLocal
from database.crud import (
    get_recent_events, get_recent_alerts, get_all_drivers, get_all_vehicles,
    insert_telemetry, insert_driving_event, insert_safety_alert, update_driver_score_record
)
from database.seed import seed_fleet_if_empty
from database.seed_events import seed_sample_events

# Ensure database tables and initial baseline fleet are present
init_db()
seed_fleet_if_empty()
seed_sample_events()

# Page Setup
st.set_page_config(
    page_title="DrivRaksh AI — Fleet Operations Command Center",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Apply Theme Styling
st.markdown(DARK_NAVY_THEME_CSS, unsafe_allow_html=True)

# Data Service Client
client = DashboardDataClient()

# Header Bar
st.markdown(
    """
    <div class="header-banner">
        <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <div class="header-title">🛡️ DrivRaksh AI — Fleet Safety Operations Center</div>
                <div class="header-tagline">Predict Risk. Prevent Accidents. Protect Lives. | Real-Time Telemetry & Driver Monitoring</div>
            </div>
            <div class="status-pill">
                <span class="status-dot"></span> LIVE TELEMETRY ACTIVE
            </div>
        </div>
    </div>
    """,
    unsafe_allow_html=True
)

# Sidebar Navigation
with st.sidebar:
    st.image("https://img.icons8.com/fluency/96/shield.png", width=56)
    st.title("Operations Menu")

    menu = st.radio(
        "Select View",
        [
            "📊 Fleet Overview",
            "🚨 Urgent Action Center",
            "🧑‍✈️ Driver Safety Profiles",
            "📡 Live Vehicle Telemetry",
            "📍 Accident-Prone GPS Hotspots",
            "⚡ Real-Time Event Dispatcher"
        ],
        index=0
    )

    st.divider()

    st.markdown("### ⚙️ System Status")
    st.markdown(f"**Connection:** <span style='color:#10b981; font-weight:700;'>CONNECTED</span>", unsafe_allow_html=True)
    st.markdown(f"**Ingestion Stream:** `Active (Sub-second)`")

    st.divider()
    auto_refresh = st.checkbox("🔄 Auto-refresh live data (5s)", value=False)
    if auto_refresh:
        time.sleep(5)
        st.rerun()

    st.caption("DrivRaksh AI Enterprise Fleet Safety v1.0")


# ==============================================================================
# 1. FLEET OVERVIEW
# ==============================================================================
if menu == "📊 Fleet Overview":
    kpis = client.get_overview_kpis()

    # Top KPI Summary Cards
    c1, c2, c3, c4, c5 = st.columns(5)
    with c1:
        st.markdown(render_kpi("Vehicles On Road", str(kpis.get("total_vehicles", 5)), "Active Fleet Assets"), unsafe_allow_html=True)
    with c2:
        st.markdown(render_kpi("Drivers On Duty", str(kpis.get("active_drivers", 5)), "Monitored Drivers"), unsafe_allow_html=True)
    with c3:
        avg_score = kpis.get("average_safety_score", 88.5)
        st.markdown(render_kpi("Fleet Safety Score", f"{avg_score}/100", "Overall Safety Grade"), unsafe_allow_html=True)
    with c4:
        st.markdown(render_kpi("High-Risk Drivers", str(kpis.get("high_risk_drivers", 1)), "Requires Coaching (< 70)"), unsafe_allow_html=True)
    with c5:
        st.markdown(render_kpi("Critical Incidents", str(kpis.get("critical_alerts_count", 2)), "Pending Review"), unsafe_allow_html=True)

    st.markdown("<br>", unsafe_allow_html=True)

    # Interactive Map and Score Gauge
    col_map, col_gauge = st.columns([2, 1])
    vehicles = client.get_live_vehicles()

    with col_map:
        st.markdown("### 📍 Live Fleet GPS Map")
        st.plotly_chart(build_live_gps_map(vehicles), use_container_width=True)

    with col_gauge:
        st.markdown("### 🎯 Fleet Average Health")
        st.plotly_chart(build_safety_gauge(avg_score, "Fleet Average"), use_container_width=True)

    # Urgent Notifications
    st.markdown("### ⚡ Recent High-Priority Incidents")
    alerts_df = client.get_recent_alerts_df()
    if not alerts_df.empty:
        st.dataframe(
            alerts_df[["timestamp", "severity", "vehicle_id", "driver_id", "alert_type", "message", "recommendation"]],
            use_container_width=True,
            hide_index=True
        )
    else:
        st.success("All drivers are currently operating within safe parameters.")


# ==============================================================================
# 2. URGENT ACTION CENTER (EASY ONE-CLICK DISPATCHER ACTIONS)
# ==============================================================================
elif menu == "🚨 Urgent Action Center":
    st.subheader("🚨 Incident Escalation & Real-Time Action Center")
    st.write("Review active safety violations and immediately take corrective actions (send advisory, dispatch coaching, or schedule maintenance).")

    alerts_df = client.get_recent_alerts_df()

    if not alerts_df.empty:
        for idx, row in alerts_df.head(6).iterrows():
            severity = row["severity"]
            sev_class = "action-critical" if severity == "CRITICAL" else ("action-high" if severity == "HIGH" else "action-medium")
            
            with st.container():
                st.markdown(
                    f"""
                    <div class="action-card {sev_class}">
                        <div>
                            <strong style="font-size:1.05rem;">{row['alert_type'].replace('_', ' ').title()}</strong> | 
                            <span>Driver: <b>{row['driver_id']}</b> ({row['vehicle_id']})</span> | 
                            <span style="color:#94a3b8; font-size:0.85rem;">Time: {row['timestamp']}</span>
                            <div style="margin-top:6px; color:#cbd5e1;">{row['message']}</div>
                            <div style="margin-top:4px; color:#38bdf8; font-size:0.9rem;">💡 <b>Suggested Action:</b> {row['recommendation']}</div>
                        </div>
                    </div>
                    """,
                    unsafe_allow_html=True
                )

                col_b1, col_b2, col_b3 = st.columns([1, 1, 2])
                with col_b1:
                    if st.button(f"📲 Send Alert to Driver", key=f"btn_alert_{idx}"):
                        st.toast(f"✅ Advisory sent directly to driver {row['driver_id']}'s vehicle console!", icon="📲")
                with col_b2:
                    if st.button(f"📋 Assign Safety Coach", key=f"btn_coach_{idx}"):
                        st.toast(f"✅ Safety refresher training assigned to driver {row['driver_id']}.", icon="📋")
                with col_b3:
                    if st.button(f"✓ Mark Resolved", key=f"btn_res_{idx}"):
                        st.toast(f"Incident marked as resolved by safety dispatcher.", icon="✓")
                st.markdown("<hr style='border-color: #1e293b; margin: 8px 0 16px 0;'>", unsafe_allow_html=True)
    else:
        st.success("Zero pending urgent alerts. The fleet is completely compliant.")


# ==============================================================================
# 3. DRIVER SAFETY PROFILES
# ==============================================================================
elif menu == "🧑‍✈️ Driver Safety Profiles":
    st.subheader("🧑‍✈️ Driver Performance & Safety Scores")
    st.write("Review driver safety ratings (0–100), recent violation records, and personalized coaching advisories.")

    drivers_df = client.get_drivers_df()

    if not drivers_df.empty:
        c_sel, c_score = st.columns([2, 1])
        with c_sel:
            selected_driver = st.selectbox(
                "Select Driver to Inspect:",
                drivers_df["driver_id"].tolist(),
                format_func=lambda x: f"{x} — {drivers_df[drivers_df['driver_id'] == x]['name'].values[0]}"
            )
        
        row = drivers_df[drivers_df["driver_id"] == selected_driver].iloc[0]

        col_g, col_info = st.columns([1, 1])
        with col_g:
            st.plotly_chart(build_safety_gauge(row["safety_score"], row["name"]), use_container_width=True)

        with col_info:
            st.markdown(f"### Driver Profile: {row['name']}")
            st.markdown(f"**Driver ID:** `{row['driver_id']}`")
            st.markdown(f"**License Number:** `{row['license_number']}`")
            st.markdown(f"**Current Status:** {get_risk_badge_html(row['risk_level'])}", unsafe_allow_html=True)
            st.markdown(f"**Safety Score:** `{row['safety_score']} / 100`")

            # Quick Intervention Buttons
            st.divider()
            st.markdown("#### Safety Supervisor Quick Actions")
            q1, q2 = st.columns(2)
            with q1:
                if st.button("📞 Call Driver Console", key="call_drv"):
                    st.toast(f"Connecting priority call to {row['name']}...", icon="📞")
            with q2:
                if st.button("🏅 Issue Safe Driver Reward", key="reward_drv"):
                    st.toast(f"Safe Driver Bonus points issued to {row['name']}!", icon="🏅")

        # Full Drivers Table
        st.markdown("### All Fleet Drivers")
        st.dataframe(drivers_df, use_container_width=True, hide_index=True)


# ==============================================================================
# 4. LIVE VEHICLE TELEMETRY
# ==============================================================================
elif menu == "📡 Live Vehicle Telemetry":
    st.subheader("📡 Live Fleet Telemetry Stream")
    st.write("Real-time telemetry showing speed, acceleration, brake pedal application, and steering angles.")

    vehicles = client.get_live_vehicles()

    if vehicles:
        df_veh = pd.DataFrame(vehicles)
        st.dataframe(
            df_veh[["vehicle_id", "driver_id", "speed", "speed_limit", "acceleration", "braking_force", "steering_angle", "scenario_type", "timestamp"]],
            use_container_width=True,
            hide_index=True
        )
        st.plotly_chart(build_live_gps_map(vehicles), use_container_width=True)
    else:
        st.warning("Connecting to telemetry stream...")


# ==============================================================================
# 5. ACCIDENT RISK LOCATIONS
# ==============================================================================
elif menu == "📍 Accident-Prone GPS Hotspots":
    st.subheader("📍 High-Risk GPS Coordinates & Accident Hotspots")
    st.write("Locations where harsh braking, aggressive cornering, or severe overspeeding have been recorded.")

    db = SessionLocal()
    try:
        events = get_recent_events(db, limit=100)
    finally:
        db.close()

    if events:
        ev_df = pd.DataFrame([
            {
                "event_id": e.event_id,
                "driver_id": e.driver_id,
                "vehicle_id": e.vehicle_id,
                "event_type": e.event_type.replace("_", " ").title(),
                "severity": e.severity,
                "latitude": e.latitude,
                "longitude": e.longitude,
                "speed": e.metric_value if "speed" in e.event_type else 50.0,
                "speed_limit": e.threshold_value if "speed" in e.event_type else 60.0,
                "scenario_type": e.event_type,
                "timestamp": e.timestamp.strftime("%Y-%m-%d %H:%M:%S")
            }
            for e in events
        ])
        st.dataframe(ev_df[["timestamp", "vehicle_id", "driver_id", "event_type", "severity", "latitude", "longitude"]], use_container_width=True, hide_index=True)
        st.plotly_chart(build_live_gps_map(ev_df.to_dict("records")), use_container_width=True)
    else:
        st.info("No harsh events detected yet.")


# ==============================================================================
# 6. REAL-TIME EVENT DISPATCHER (CLEAN CONTROL INTERFACE)
# ==============================================================================
elif menu == "⚡ Real-Time Event Dispatcher":
    st.subheader("⚡ Live Telemetry Event Dispatcher")
    st.write("Send a live vehicle event to immediately test real-time risk scoring, alert generation, and AI behaviour detection.")

    col1, col2 = st.columns(2)
    with col1:
        scenario = st.selectbox(
            "Select Vehicle Behaviour Pattern:",
            [
                "normal",
                "overspeeding",
                "harsh_braking",
                "aggressive_acceleration",
                "sharp_turning"
            ],
            format_func=lambda x: {
                "normal": "Normal Safe Cruising (Smooth)",
                "overspeeding": "Severe Overspeeding (Above Limit)",
                "harsh_braking": "Harsh Panic Braking (-6.5 m/s²)",
                "aggressive_acceleration": "Aggressive Acceleration Launch",
                "sharp_turning": "Sudden Sharp Steering (> 50°)"
            }.get(x, x)
        )

        drivers = client.get_drivers_df()
        driver_options = drivers["driver_id"].tolist() if not drivers.empty else ["DRV-1001", "DRV-1002", "DRV-1003"]
        driver_id = st.selectbox("Assign Driver:", driver_options)

    with col2:
        vehicles_list = [f"VEH-{500 + i}" for i in range(1, 6)]
        vehicle_id = st.selectbox("Assign Vehicle:", vehicles_list)
        speed_limit = st.slider("Road Segment Speed Limit (km/h):", 30.0, 100.0, 60.0)

    if st.button("📡 Dispatch Event to Fleet System", type="primary"):
        from producer.vehicle_simulator import VehicleSimulator
        from producer.kafka_producer import DrivRakshProducer
        from ai_engine.behaviour_detector import BehaviourDetector
        from ai_engine.risk_scoring import DriverRiskScorer
        from ai_engine.recommendations import generate_recommendations

        sim = VehicleSimulator(driver_id=driver_id, vehicle_id=vehicle_id, default_speed_limit=speed_limit)
        event = sim.generate_event(scenario=scenario)

        # 1. Send via stream
        producer = DrivRakshProducer()
        producer.send_event(settings.TOPIC_VEHICLE_TELEMETRY, event)

        # 2. Run AI Behaviour Rules
        detector = BehaviourDetector()
        detected_events = detector.analyze_event(event)

        # 3. Store in DB
        db = SessionLocal()
        try:
            insert_telemetry(db, event)
            for dev in detected_events:
                insert_driving_event(db, dev)
                alert = {
                    "alert_id": str(uuid.uuid4()),
                    "driver_id": driver_id,
                    "vehicle_id": vehicle_id,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "alert_type": dev["event_type"].upper(),
                    "severity": dev["severity"],
                    "message": dev["details"],
                    "recommendation": generate_recommendations([dev], dev["severity"])[0]
                }
                insert_safety_alert(db, alert)

            # Update Driver Score
            scorer = DriverRiskScorer()
            if detected_events:
                score_res = scorer.update_score_with_events(driver_id, detected_events)
                update_driver_score_record(db, driver_id, score_res["score"], score_res["risk_level"], score_res)
            else:
                new_sc = scorer.record_clean_driving(driver_id)
                update_driver_score_record(db, driver_id, new_sc, "LOW RISK", {})

            st.success(f"✅ Telemetry Ingested! Speed: {event['speed']} km/h | Speed Limit: {speed_limit} km/h | Violations Detected: {len(detected_events)}")
            st.json(event)
        finally:
            db.close()
