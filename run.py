"""
DrivRaksh AI - Master Orchestrator and Unified Multi-Service Runner.
Allows running the complete application or individual services (backend, dashboard, simulator, worker).
"""

import argparse
import sys
import os
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from config.settings import settings
from database.connection import init_db


def start_backend():
    print("🚀 Starting FastAPI Backend at http://localhost:8000 (Docs: /docs)...")
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=False)


def start_dashboard():
    print("🖥️ Starting Streamlit Fleet Command Center at http://localhost:8501...")
    subprocess.run([sys.executable, "-m", "streamlit", "run", "dashboard/app.py"])


def start_worker():
    print("⚙️ Starting Stream Pipeline Worker...")
    from consumer.pipeline_worker import StreamPipelineWorker
    worker = StreamPipelineWorker()
    worker.run_worker_loop()


def start_simulator():
    print("🚗 Starting Vehicle Telemetry Simulator...")
    from producer.vehicle_simulator import FleetSimulator
    from producer.kafka_producer import DrivRakshProducer
    producer = DrivRakshProducer()
    fleet = FleetSimulator(fleet_size=5)

    print("Emitting continuous fleet telemetry snapshots (Ctrl+C to stop)...")
    try:
        while True:
            events = fleet.generate_fleet_snapshot()
            for ev in events:
                producer.send_event(settings.TOPIC_VEHICLE_TELEMETRY, ev)
            time.sleep(2.0)
    except KeyboardInterrupt:
        print("Simulator stopped.")


def main():
    parser = argparse.ArgumentParser(description="DrivRaksh AI Master Runner")
    parser.add_argument(
        "--mode",
        choices=["backend", "dashboard", "worker", "simulator", "all"],
        default="dashboard",
        help="Service to start"
    )
    args = parser.parse_args()

    print("==================================================================")
    print("      🛡️  DrivRaksh AI — Intelligent Road Safety Platform         ")
    print("         Predict Risk. Prevent Accidents. Protect Lives.          ")
    print(f"         Streaming Mode: {settings.CONDENSE_MODE.upper()}         ")
    print("==================================================================")

    init_db()

    if args.mode == "backend":
        start_backend()
    elif args.mode == "dashboard":
        start_dashboard()
    elif args.mode == "worker":
        start_worker()
    elif args.mode == "simulator":
        start_simulator()
    elif args.mode == "all":
        print("Starting all microservices in parallel thread pool...")
        with ThreadPoolExecutor(max_workers=4) as executor:
            executor.submit(start_backend)
            executor.submit(start_worker)
            time.sleep(1)
            executor.submit(start_dashboard)


if __name__ == "__main__":
    main()
