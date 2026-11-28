"""
Standalone Condense Kafka Connection Test.
Verifies broker connectivity, authentication (SCRAM-SHA-512), and ACL topic access.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from config.settings import settings
from config.logging_config import app_logger


def test_condense_connection():
    print("==================================================================")
    print("     DrivRaksh AI — Condense Kafka Live Connectivity Test        ")
    print("==================================================================")
    print(f"Bootstrap Server:    {settings.CONDENSE_BOOTSTRAP_SERVERS}")
    print(f"Team Prefix:         {settings.CONDENSE_TEAM_PREFIX}")
    print(f"Username:            {settings.CONDENSE_API_KEY}")
    print(f"Security Protocol:   {settings.CONDENSE_SECURITY_PROTOCOL}")
    print(f"SASL Mechanism:      {settings.CONDENSE_SASL_MECHANISM}")
    print("------------------------------------------------------------------")
    print(f"Mapped Topics with ACL prefix:")
    print(f" - Telemetry:   {settings.TOPIC_VEHICLE_TELEMETRY}")
    print(f" - Events:      {settings.TOPIC_DRIVER_EVENTS}")
    print(f" - Alerts:      {settings.TOPIC_SAFETY_ALERTS}")
    print(f" - Risk Scores: {settings.TOPIC_DRIVER_RISK_SCORES}")
    print("==================================================================")

    try:
        from confluent_kafka import Producer, Consumer
        from confluent_kafka.admin import AdminClient
    except ImportError:
        print("❌ confluent-kafka is not installed in the active environment.")
        return False

    conf = {
        "bootstrap.servers": settings.CONDENSE_BOOTSTRAP_SERVERS,
        "security.protocol": settings.CONDENSE_SECURITY_PROTOCOL,
        "sasl.mechanisms": settings.CONDENSE_SASL_MECHANISM,
        "sasl.username": settings.CONDENSE_API_KEY,
        "sasl.password": settings.CONDENSE_API_SECRET,
        "socket.timeout.ms": 5000
    }

    try:
        print("\nConnecting to Condense cluster...")
        admin = AdminClient(conf)
        metadata = admin.list_topics(timeout=10)
        print("✅ SUCCESS! Connected to Condense Kafka Cluster.")
        print(f"Brokers found: {len(metadata.brokers)}")
        for b_id, broker in metadata.brokers.items():
            print(f"  • Broker ID {b_id}: {broker.host}:{broker.port}")

        print(f"\nExisting Cluster Topics count: {len(metadata.topics)}")
        matched_topics = [t for t in metadata.topics.keys() if settings.CONDENSE_TEAM_PREFIX in t]
        print(f"Topics matching team prefix '{settings.CONDENSE_TEAM_PREFIX}': {matched_topics}")

        return True
    except Exception as e:
        print(f"❌ Connection attempt error: {e}")
        return False


if __name__ == "__main__":
    test_condense_connection()
