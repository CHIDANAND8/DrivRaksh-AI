"""
Plotly Chart Generators for DrivRaksh AI Fleet Dashboard.
Builds speed/acceleration telemetry graphs, driver score gauges, risk distributions, and event heatmaps.
"""

import plotly.express as px
import plotly.graph_objects as go
import pandas as pd
from typing import Dict, Any, List


DARK_PLOT_LAYOUT = {
    "paper_bgcolor": "#0f172a",
    "plot_bgcolor": "#1e293b",
    "font": {"color": "#e2e8f0", "family": "Inter, sans-serif"},
    "margin": {"l": 40, "r": 20, "t": 40, "b": 40},
    "xaxis": {"gridcolor": "#334155", "showline": True, "linecolor": "#475569"},
    "yaxis": {"gridcolor": "#334155", "showline": True, "linecolor": "#475569"}
}


def build_safety_gauge(score: float, driver_name: str = "Driver") -> go.Figure:
    """Builds a gauge chart for individual or fleet safety scores."""
    # Determine color zone
    if score >= 90:
        bar_color = "#10b981"  # Emerald Green
    elif score >= 70:
        bar_color = "#f59e0b"  # Amber
    elif score >= 40:
        bar_color = "#f97316"  # Orange
    else:
        bar_color = "#ef4444"  # Red

    fig = go.Figure(go.Indicator(
        mode="gauge+number",
        value=score,
        domain={'x': [0, 1], 'y': [0, 1]},
        title={'text': f"Safety Score: {driver_name}", 'font': {'size': 18, 'color': '#f8fafc'}},
        gauge={
            'axis': {'range': [0, 100], 'tickwidth': 1, 'tickcolor': "#94a3b8"},
            'bar': {'color': bar_color},
            'bgcolor': "#1e293b",
            'borderwidth': 2,
            'bordercolor': "#334155",
            'steps': [
                {'range': [0, 40], 'color': 'rgba(239, 68, 68, 0.25)'},
                {'range': [40, 70], 'color': 'rgba(249, 115, 22, 0.25)'},
                {'range': [70, 90], 'color': 'rgba(245, 158, 11, 0.25)'},
                {'range': [90, 100], 'color': 'rgba(16, 185, 129, 0.25)'}
            ],
            'threshold': {
                'line': {'color': "white", 'width': 3},
                'thickness': 0.8,
                'value': score
            }
        }
    ))
    fig.update_layout(
        paper_bgcolor="#0f172a",
        font={"color": "#ffffff"},
        height=260,
        margin={"l": 30, "r": 30, "t": 40, "b": 20}
    )
    return fig


def build_events_distribution_chart(events_df: pd.DataFrame) -> go.Figure:
    """Builds bar chart showing frequency of violations by event type."""
    if events_df.empty or "event_type" not in events_df.columns:
        fig = go.Figure()
        fig.add_annotation(text="No driving violations detected yet", showarrow=False, font={"size": 14, "color": "#94a3b8"})
        fig.update_layout(**DARK_PLOT_LAYOUT, height=280)
        return fig

    counts = events_df["event_type"].value_counts().reset_index()
    counts.columns = ["event_type", "count"]

    fig = px.bar(
        counts,
        x="event_type",
        y="count",
        color="event_type",
        color_discrete_sequence=["#ef4444", "#f59e0b", "#38bdf8", "#a855f7"],
        title="Unsafe Driving Events by Category"
    )
    fig.update_layout(**DARK_PLOT_LAYOUT, height=280, showlegend=False)
    return fig


def build_live_gps_map(vehicles_data: List[Dict[str, Any]]) -> go.Figure:
    """Renders interactive GPS scatter plot map of fleet vehicles with guaranteed visible basemap and markers."""
    if not vehicles_data:
        fig = go.Figure()
        fig.add_annotation(text="Waiting for active vehicle GPS telemetry...", showarrow=False, font={"size": 14, "color": "#94a3b8"})
        fig.update_layout(**DARK_PLOT_LAYOUT, height=450)
        return fig

    df = pd.DataFrame(vehicles_data)

    # Ensure all expected columns are present in DataFrame with fallbacks to avoid Plotly validation errors
    if "vehicle_id" not in df.columns:
        df["vehicle_id"] = "VEH-UNKNOWN"
    if "driver_id" not in df.columns:
        df["driver_id"] = "DRV-UNKNOWN"
    if "speed" not in df.columns:
        df["speed"] = 40.0
    if "speed_limit" not in df.columns:
        df["speed_limit"] = 60.0
    if "scenario_type" not in df.columns:
        df["scenario_type"] = "normal"

    available_cols = set(df.columns)
    hover_cols = ["driver_id", "speed", "speed_limit", "scenario_type"]

    # In Plotly 6.x+, scatter_map uses OpenStreetMap without requiring external tokens
    if hasattr(px, "scatter_map"):
        fig = px.scatter_map(
            df,
            lat="latitude",
            lon="longitude",
            hover_name="vehicle_id" if "vehicle_id" in available_cols else None,
            hover_data=hover_cols,
            color="speed" if "speed" in available_cols else None,
            size="speed" if "speed" in available_cols else None,
            size_max=18,
            zoom=10,
            center=dict(lat=float(df["latitude"].mean()), lon=float(df["longitude"].mean())),
            color_continuous_scale="Turbo",
            title="Live Fleet GPS Tracking Map (Bangalore Corridor)"
        )
        fig.update_layout(
            map_style="open-street-map",
            margin={"l": 0, "r": 0, "t": 35, "b": 0},
            paper_bgcolor="#0f172a",
            height=460
        )
        return fig
    elif hasattr(px, "scatter_mapbox"):
        fig = px.scatter_mapbox(
            df,
            lat="latitude",
            lon="longitude",
            hover_name="vehicle_id" if "vehicle_id" in available_cols else None,
            hover_data=hover_cols,
            color="speed" if "speed" in available_cols else None,
            size="speed" if "speed" in available_cols else None,
            size_max=18,
            zoom=10,
            center=dict(lat=float(df["latitude"].mean()), lon=float(df["longitude"].mean())),
            color_continuous_scale="Turbo",
            title="Live Fleet GPS Tracking Map (Bangalore Corridor)"
        )
        fig.update_layout(
            mapbox_style="open-street-map",
            margin={"l": 0, "r": 0, "t": 35, "b": 0},
            paper_bgcolor="#0f172a",
            height=460
        )
        return fig
    else:
        # Fallback using standard scatter
        fig = px.scatter(
            df,
            x="longitude",
            y="latitude",
            color="speed",
            size="speed",
            hover_name="vehicle_id",
            hover_data=["driver_id", "speed", "scenario_type"],
            title="Live Fleet GPS Tracking Map"
        )
        fig.update_layout(**DARK_PLOT_LAYOUT, height=460)
        return fig
