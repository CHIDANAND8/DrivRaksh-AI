"""
Streamlit Theme and CSS Styling Components for DrivRaksh AI.
Production Enterprise Road-Safety Command Center Theme.
"""

DARK_NAVY_THEME_CSS = """
<style>
    /* Global Background & Typography */
    .stApp {
        background-color: #0b1120;
        color: #f8fafc;
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* Metric KPI Card Styling */
    .kpi-card {
        background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
        border: 1px solid #334155;
        border-radius: 12px;
        padding: 16px 20px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -1px rgba(0, 0, 0, 0.2);
        margin-bottom: 12px;
        transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .kpi-card:hover {
        border-color: #38bdf8;
        transform: translateY(-2px);
    }
    .kpi-label {
        font-size: 0.85rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #94a3b8;
        margin-bottom: 6px;
    }
    .kpi-value {
        font-size: 2.2rem;
        font-weight: 800;
        color: #ffffff;
        line-height: 1.1;
    }
    .kpi-subtext {
        font-size: 0.82rem;
        color: #38bdf8;
        margin-top: 6px;
    }

    /* Actionable Live Alert Card */
    .action-card {
        background: #1e293b;
        border-left: 5px solid #ef4444;
        border-radius: 8px;
        padding: 14px 18px;
        margin-bottom: 12px;
    }
    .action-critical {
        border-left-color: #dc2626;
        background: rgba(220, 38, 38, 0.12);
    }
    .action-high {
        border-left-color: #f97316;
        background: rgba(249, 115, 22, 0.10);
    }
    .action-medium {
        border-left-color: #f59e0b;
        background: rgba(245, 158, 11, 0.08);
    }

    /* Risk Badges */
    .risk-badge {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 700;
        text-transform: uppercase;
    }
    .risk-low {
        background-color: rgba(16, 185, 129, 0.2);
        color: #10b981;
        border: 1px solid #10b981;
    }
    .risk-medium {
        background-color: rgba(245, 158, 11, 0.2);
        color: #f59e0b;
        border: 1px solid #f59e0b;
    }
    .risk-high {
        background-color: rgba(239, 68, 68, 0.2);
        color: #ef4444;
        border: 1px solid #ef4444;
    }
    .risk-critical {
        background-color: rgba(220, 38, 38, 0.3);
        color: #f87171;
        border: 1px solid #dc2626;
        animation: pulse 1.5s infinite;
    }

    @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
    }

    /* Header Banner */
    .header-banner {
        background: linear-gradient(90deg, #1e3a8a 0%, #0f172a 100%);
        border-left: 5px solid #38bdf8;
        padding: 16px 24px;
        border-radius: 8px;
        margin-bottom: 20px;
    }
    .header-title {
        font-size: 1.8rem;
        font-weight: 800;
        color: #ffffff;
        margin: 0;
    }
    .header-tagline {
        font-size: 0.95rem;
        color: #93c5fd;
        margin: 4px 0 0 0;
    }

    /* Real-Time Live Status Pill */
    .status-pill {
        display: inline-flex;
        align-items: center;
        background: #064e3b;
        color: #6ee7b7;
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 0.82rem;
        font-weight: 600;
    }
    .status-dot {
        width: 8px;
        height: 8px;
        background-color: #10b981;
        border-radius: 50%;
        margin-right: 6px;
        animation: blink 1.2s infinite;
    }
    @keyframes blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
    }
</style>
"""


def render_kpi(label: str, value: str, subtext: str = ""):
    """Returns HTML string for custom Dark Navy KPI Card."""
    return f"""
    <div class="kpi-card">
        <div class="kpi-label">{label}</div>
        <div class="kpi-value">{value}</div>
        {f'<div class="kpi-subtext">{subtext}</div>' if subtext else ''}
    </div>
    """


def get_risk_badge_html(risk_level: str) -> str:
    """Returns stylized badge HTML based on risk tier."""
    lvl = risk_level.upper()
    if "LOW" in lvl:
        cls = "risk-low"
    elif "MEDIUM" in lvl:
        cls = "risk-medium"
    elif "HIGH" in lvl:
        cls = "risk-high"
    else:
        cls = "risk-critical"
    return f'<span class="risk-badge {cls}">{risk_level}</span>'
