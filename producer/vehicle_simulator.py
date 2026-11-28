"""
Realistic Vehicle Telemetry Simulator for DrivRaksh AI.

Generates continuous telemetry compliant with schemas/telemetry_schema.json across:
1. Normal driving
2. Overspeeding
3. Harsh braking
4. Aggressive acceleration
5. Sharp turning
6. Mixed driving behaviour

Features:
- GPS movement simulation along realistic bounding boxes (Bangalore tech-corridor coordinates)
- Realistic physics transitions (velocity, acceleration, pedal force, steering dynamics)
- Repeatable scenarios using random seeds
- Graceful shutdown handling
- Batch or real-time streaming generator mode
"""

import math
import random
import time
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, Generator, List, Optional


# Driving Scenario Definitions
SCENARIOS = [
    "normal",
    "overspeeding",
    "harsh_braking",
    "aggressive_acceleration",
    "sharp_turning",
    "mixed"
]


class VehicleSimulator:
    """
    Simulates dynamic vehicle telemetry for individual vehicles and drivers.
    Maintains continuous state (position, velocity, orientation) for realistic physics.
    """

    def __init__(
        self,
        driver_id: str = "DRV-1001",
        vehicle_id: str = "VEH-501",
        initial_lat: float = 12.9716,  # Bangalore Central coordinates
        initial_lon: float = 77.5946,
        seed: Optional[int] = None,
        default_speed_limit: float = 60.0
    ):
        self.driver_id = driver_id
        self.vehicle_id = vehicle_id
        self.lat = initial_lat
        self.lon = initial_lon
        self.speed_limit = default_speed_limit
        self.speed = 30.0  # Starting speed in km/h
        self.heading_rad = random.uniform(0, 2 * math.pi)  # Direction of travel
        self.steering_angle = 0.0
        self.acceleration = 0.0
        self.braking_force = 0.0
        self._is_running = True

        if seed is not None:
            random.seed(seed)

    def stop(self):
        """Signals the simulator to stop generating events gracefully."""
        self._is_running = False

    def update_physics(self, scenario: str, dt_seconds: float = 1.0):
        """
        Updates internal speed, acceleration, brake pedal, steering angle,
        and GPS coordinates according to scenario context.
        """
        # Resolve mixed scenario dynamically
        active_scenario = scenario
        if scenario == "mixed":
            active_scenario = random.choices(
                ["normal", "overspeeding", "harsh_braking", "aggressive_acceleration", "sharp_turning"],
                weights=[0.60, 0.10, 0.10, 0.10, 0.10]
            )[0]

        if active_scenario == "normal":
            # Cruising smoothly within speed limit
            target_speed = random.uniform(self.speed_limit * 0.65, self.speed_limit * 0.95)
            self.acceleration = max(-1.5, min(1.5, (target_speed - self.speed) * 0.4))
            self.braking_force = 0.0 if self.acceleration >= 0 else min(25.0, abs(self.acceleration) * 8.0)
            self.steering_angle = random.gauss(0.0, 3.5)  # minor lane deviations

        elif active_scenario == "overspeeding":
            # Exceeding speed limit by 25% to 60%
            target_speed = self.speed_limit * random.uniform(1.25, 1.65)
            self.acceleration = max(0.5, min(2.5, (target_speed - self.speed) * 0.5))
            self.braking_force = 0.0
            self.steering_angle = random.gauss(0.0, 4.0)

        elif active_scenario == "harsh_braking":
            # Violent deceleration (-4.8 to -9.0 m/s^2)
            self.acceleration = random.uniform(-8.5, -5.0)
            self.braking_force = random.uniform(75.0, 100.0)
            self.steering_angle = random.gauss(0.0, 8.0)

        elif active_scenario == "aggressive_acceleration":
            # Rapid aggressive throttle launch (+4.0 to +7.0 m/s^2)
            self.acceleration = random.uniform(4.0, 6.8)
            self.braking_force = 0.0
            self.steering_angle = random.gauss(0.0, 5.0)

        elif active_scenario == "sharp_turning":
            # Abrupt steering maneuver (> 35 degrees)
            self.acceleration = random.uniform(-1.0, 1.0)
            self.braking_force = random.uniform(0.0, 20.0)
            direction_sign = random.choice([-1.0, 1.0])
            self.steering_angle = direction_sign * random.uniform(40.0, 85.0)

        # Update speed (v = u + a * t) with conversion m/s -> km/h
        delta_v_kmh = (self.acceleration * dt_seconds) * 3.6
        self.speed = max(0.0, min(220.0, self.speed + delta_v_kmh))

        # Update heading & GPS coordinates
        # Heading changes with steering angle and forward speed
        heading_delta = math.radians(self.steering_angle * 0.15) * (self.speed / 50.0) * dt_seconds
        self.heading_rad = (self.heading_rad + heading_delta) % (2 * math.pi)

        # Displace GPS position: speed in m/s * dt
        distance_meters = (self.speed / 3.6) * dt_seconds
        # 1 deg latitude ~= 111,000 meters; 1 deg longitude ~= 111,000 * cos(lat)
        delta_lat = (distance_meters * math.cos(self.heading_rad)) / 111000.0
        delta_lon = (distance_meters * math.sin(self.heading_rad)) / (111000.0 * math.cos(math.radians(self.lat)))

        self.lat += delta_lat
        self.lon += delta_lon

        return active_scenario

    def generate_event(self, scenario: str = "normal", dt_seconds: float = 1.0) -> Dict[str, Any]:
        """Generates a single telemetry payload adhering to telemetry_schema.json."""
        active_scenario = self.update_physics(scenario=scenario, dt_seconds=dt_seconds)

        event = {
            "event_id": str(uuid.uuid4()),
            "driver_id": self.driver_id,
            "vehicle_id": self.vehicle_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "speed": round(self.speed, 2),
            "speed_limit": round(self.speed_limit, 1),
            "acceleration": round(self.acceleration, 2),
            "braking_force": round(self.braking_force, 1),
            "steering_angle": round(self.steering_angle, 2),
            "latitude": round(self.lat, 6),
            "longitude": round(self.lon, 6),
            "scenario_type": active_scenario
        }
        return event

    def stream(
        self,
        scenario: str = "normal",
        interval_seconds: float = 1.0,
        max_events: Optional[int] = None
    ) -> Generator[Dict[str, Any], None, None]:
        """Generates a continuous generator stream of telemetry events with interval pacing."""
        count = 0
        while self._is_running:
            if max_events is not None and count >= max_events:
                break
            yield self.generate_event(scenario=scenario, dt_seconds=interval_seconds)
            count += 1
            if interval_seconds > 0:
                time.sleep(interval_seconds)


class FleetSimulator:
    """
    Simulates an entire fleet of vehicles concurrently, each with customizable scenarios.
    """

    def __init__(self, fleet_size: int = 5, base_seed: int = 42):
        self.simulators: List[VehicleSimulator] = []
        for i in range(1, fleet_size + 1):
            drv_id = f"DRV-{1000 + i}"
            veh_id = f"VEH-{500 + i}"
            # Offset starting locations across Bangalore region
            lat_offset = (i * 0.015) - 0.03
            lon_offset = (i * 0.012) - 0.02
            sim = VehicleSimulator(
                driver_id=drv_id,
                vehicle_id=veh_id,
                initial_lat=12.9716 + lat_offset,
                initial_lon=77.5946 + lon_offset,
                seed=base_seed + i,
                default_speed_limit=random.choice([40.0, 50.0, 60.0, 80.0])
            )
            self.simulators.append(sim)

    def generate_fleet_snapshot(self, scenarios: Optional[Dict[str, str]] = None) -> List[Dict[str, Any]]:
        """Generates a synchronous snapshot containing telemetry for all vehicles in the fleet."""
        snapshot = []
        for sim in self.simulators:
            scenario = "normal"
            if scenarios and sim.driver_id in scenarios:
                scenario = scenarios[sim.driver_id]
            snapshot.append(sim.generate_event(scenario=scenario))
        return snapshot
