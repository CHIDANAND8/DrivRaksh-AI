"""
Safety Recommendation Generator for DrivRaksh AI.

Transforms raw driving infractions and risk scores into clear, actionable advice
for drivers and fleet safety supervisors.
"""

from typing import List, Dict, Any


RECOMMENDATION_CATALOG = {
    "overspeeding": [
        "Reduce vehicle speed immediately to stay within posted road limits.",
        "Maintain appropriate deceleration when approaching urban intersections and speed zones.",
        "Engage cruise control on highway corridors to prevent accidental speed creep."
    ],
    "harsh_braking": [
        "Increase following distance to at least 3 seconds to avoid panic braking.",
        "Anticipate signal changes and traffic slowdowns earlier to apply progressive braking.",
        "Inspect brake pads and sensor calibration if frequent harsh stops occur."
    ],
    "aggressive_acceleration": [
        "Apply gradual throttle input during vehicle launch to reduce transmission and tire wear.",
        "Avoid aggressive lane overtaking maneuvers from stationary positions.",
        "Smooth acceleration improves passenger comfort and fuel efficiency by up to 20%."
    ],
    "sharp_turning": [
        "Reduce vehicle speed before entering bends and curves, not mid-turn.",
        "Avoid sudden steering wheel jerks to preserve vehicle lateral stability.",
        "Check tire tread depth and alignment if lateral slipping occurs."
    ],
    "fatigue": [
        "Driver exhibits signs of prolonged eye closure or yawning. Pull over at the next safe rest stop.",
        "Hydrate and take a mandatory 15-minute rest break before resuming the journey."
    ]
}


def generate_recommendations(events: List[Dict[str, Any]], risk_level: str) -> List[str]:
    """
    Returns unique contextual safety tips tailored to the infractions detected.
    """
    recommendations = set()

    for ev in events:
        ev_type = ev.get("event_type")
        tips = RECOMMENDATION_CATALOG.get(ev_type, [])
        if tips:
            recommendations.add(tips[0])

    if risk_level in ("HIGH RISK", "CRITICAL RISK") and not recommendations:
        recommendations.add("Frequent minor infractions detected. Schedule a fleet defensive driving refresher course.")

    if not recommendations:
        recommendations.add("Excellent driving conduct observed. Maintain safe following distances and speed limits.")

    return list(recommendations)
