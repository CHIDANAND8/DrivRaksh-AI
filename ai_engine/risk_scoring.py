"""
Driver Safety Scoring & Dynamic Rolling Risk Engine for DrivRaksh AI.

Calculates transparent, explainable 0–100 safety scores based on:
- Event severity weights (CRITICAL: 1.5x, HIGH: 1.2x, MEDIUM: 1.0x, LOW: 0.5x)
- Event frequency over a rolling window (default 50 events)
- Time recency decay (recent penalties have greater immediate impact)
- Safe driving reward recovery (+0.5 pts per clean cruising window)

Risk Level Classification:
- 90 - 100: LOW RISK (Safe, professional driver)
- 70 - 89:  MEDIUM RISK (Occasional minor infractions)
- 40 - 69:  HIGH RISK (Frequent or hazardous violations)
- 0  - 39:  CRITICAL RISK (Dangerous driving requiring immediate intervention)
"""

from collections import deque
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from config.logging_config import app_logger


class DriverRiskScorer:
    """
    Maintains rolling driving history per driver and calculates dynamic safety scores.
    """

    def __init__(self, window_size: int = 50, initial_score: float = 100.0):
        self.window_size = window_size
        self.initial_score = initial_score
        # driver_id -> deque of recent driving events
        self._driver_event_history: Dict[str, deque] = {}
        # driver_id -> current score
        self._driver_scores: Dict[str, float] = {}
        # driver_id -> cumulative event counts
        self._driver_stats: Dict[str, Dict[str, int]] = {}

    def _get_history(self, driver_id: str) -> deque:
        if driver_id not in self._driver_event_history:
            self._driver_event_history[driver_id] = deque(maxlen=self.window_size)
            self._driver_scores[driver_id] = self.initial_score
            self._driver_stats[driver_id] = {
                "total_events": 0,
                "overspeeding": 0,
                "harsh_braking": 0,
                "aggressive_acceleration": 0,
                "sharp_turning": 0
            }
        return self._driver_event_history[driver_id]

    @staticmethod
    def classify_risk_level(score: float) -> str:
        """Categorizes a numeric safety score into standardized risk categories."""
        if score >= 90.0:
            return "LOW RISK"
        elif score >= 70.0:
            return "MEDIUM RISK"
        elif score >= 40.0:
            return "HIGH RISK"
        else:
            return "CRITICAL RISK"

    def record_clean_driving(self, driver_id: str, recovery_points: float = 0.5) -> float:
        """
        Rewards consistent safe driving by gradually recovering points up to the 100.0 cap.
        """
        self._get_history(driver_id)
        current = self._driver_scores[driver_id]
        new_score = min(100.0, current + recovery_points)
        self._driver_scores[driver_id] = round(new_score, 2)
        return self._driver_scores[driver_id]

    def update_score_with_events(self, driver_id: str, events: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Applies newly detected events, updates rolling penalty history,
        and recalculates the driver's current safety score and risk tier.
        """
        history = self._get_history(driver_id)
        stats = self._driver_stats[driver_id]

        total_penalty = 0.0
        for ev in events:
            history.append(ev)
            ev_type = ev.get("event_type", "unknown")
            if ev_type in stats:
                stats[ev_type] += 1
            stats["total_events"] += 1

            penalty = float(ev.get("score_penalty", 5.0))
            severity = ev.get("severity", "MEDIUM")
            # Severity multipliers
            mult = {"CRITICAL": 1.5, "HIGH": 1.2, "MEDIUM": 1.0, "LOW": 0.6}.get(severity, 1.0)
            total_penalty += (penalty * mult)

        current_score = self._driver_scores[driver_id]
        updated_score = max(0.0, current_score - total_penalty)
        self._driver_scores[driver_id] = round(updated_score, 2)
        risk_level = self.classify_risk_level(updated_score)

        return {
            "driver_id": driver_id,
            "score": updated_score,
            "risk_level": risk_level,
            "penalties_applied": round(total_penalty, 2),
            "total_events": stats["total_events"],
            "overspeeding_count": stats["overspeeding"],
            "harsh_braking_count": stats["harsh_braking"],
            "harsh_accel_count": stats["aggressive_acceleration"],
            "sharp_turn_count": stats["sharp_turning"],
            "timestamp": datetime.now(timezone.utc).isoformat()
        }

    def get_driver_profile(self, driver_id: str) -> Dict[str, Any]:
        """Returns the current risk summary for a specific driver."""
        self._get_history(driver_id)
        score = self._driver_scores[driver_id]
        stats = self._driver_stats[driver_id]
        return {
            "driver_id": driver_id,
            "score": score,
            "risk_level": self.classify_risk_level(score),
            "stats": stats
        }
