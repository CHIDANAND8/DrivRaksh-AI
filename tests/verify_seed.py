"""
Quick verification of seed and dashboard data client.
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from database.connection import init_db
from database.seed import seed_fleet_if_empty
from dashboard.components.data_client import DashboardDataClient

init_db()
seed_fleet_if_empty()

client = DashboardDataClient()
kpis = client.get_overview_kpis()
vehicles = client.get_live_vehicles()
drivers = client.get_drivers_df()

print("=================================================")
print(f"Total Vehicles: {kpis.get('total_vehicles')}")
print(f"Active Drivers: {kpis.get('active_drivers')}")
print(f"Average Safety Score: {kpis.get('average_safety_score')}")
print(f"Live vehicles on map: {len(vehicles)}")
print(f"Drivers table rows: {len(drivers)}")
print("=================================================")
