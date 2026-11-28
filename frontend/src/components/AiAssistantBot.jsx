import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Sparkles, ArrowRight, Minimize2 } from 'lucide-react';

const QUICK_PROMPTS = [
  'Analyze overall fleet risk',
  'Who needs urgent coaching?',
  'Check critical safety alerts',
  'System & Condense status',
  'How do I simulate overspeeding?',
  'Locate VH-105 on live map',
];

function localAnalyze({ message, overview, vehicles, drivers, alerts, events, systemStatus }) {
  const ql = message.toLowerCase();
  const sortedDrivers = [...(drivers || [])].sort((a, b) => (a.safety_score ?? 100) - (b.safety_score ?? 100));

  const matchedDriver = sortedDrivers.find(
    d => ql.includes(d.driver_id.toLowerCase()) || ql.includes((d.name || '').toLowerCase())
  );
  if (matchedDriver) {
    const veh = (vehicles || []).find(v => v.driver_id === matchedDriver.driver_id || v.current_driver_id === matchedDriver.driver_id);
    const tip = matchedDriver.recommendations?.[0] || matchedDriver.recommendation || 'Schedule defensive driving review if score < 70.';
    return {
      reply:
        `Driver Analysis — ${matchedDriver.name} (${matchedDriver.driver_id}):\n` +
        `• Safety Score: ${Math.round(matchedDriver.safety_score)}/100\n` +
        `• Risk Level: ${matchedDriver.risk_level || 'CALCULATED'}\n` +
        `• AI Coaching Tip: ${tip}`,
      quick_actions: [
        { label: 'Open Driver Profiles', tab: 'drivers' },
        ...(veh ? [{ label: `Locate ${veh.vehicle_id} on Map`, tab: 'live', vehicle_id: veh.vehicle_id }] : []),
      ],
    };
  }

  const matchedVehicle = (vehicles || []).find(v => ql.includes(v.vehicle_id.toLowerCase()));
  if (matchedVehicle) {
    return {
      reply:
        `Vehicle Analysis — ${matchedVehicle.vehicle_id}:\n` +
        `• Driver: ${matchedVehicle.driver_id}\n` +
        `• Speed: ${matchedVehicle.speed?.toFixed(1)} / ${matchedVehicle.speed_limit} km/h\n` +
        `• Safety Score: ${matchedVehicle.score}/100 | Mode: ${matchedVehicle.scenario_type?.replace('_', ' ')}\n` +
        `• GPS: ${matchedVehicle.latitude?.toFixed(4)}°N, ${matchedVehicle.longitude?.toFixed(4)}°E`,
      quick_actions: [
        { label: `Locate ${matchedVehicle.vehicle_id} on Map`, tab: 'live', vehicle_id: matchedVehicle.vehicle_id },
        { label: 'View Events Log', tab: 'events' },
      ],
    };
  }

  if (ql.includes('simulat') || ql.includes('test') || ql.includes('inject') || ql.includes('how')) {
    return {
      reply:
        `Guided Operation — Live Scenario Simulation:\n` +
        `1. Go to Scenario Simulator.\n` +
        `2. Click any scenario button (Overspeeding, Harsh Braking, Sharp Turn).\n` +
        `3. Watch the telemetry event update scores and trigger alerts in real time.`,
      quick_actions: [
        { label: 'Open Scenario Simulator', tab: 'scenarios' },
        { label: 'Open Safety Alerts', tab: 'alerts' },
      ],
    };
  }

  if (ql.includes('alert') || ql.includes('critical') || ql.includes('incident')) {
    const top = (alerts || []).slice(0, 3).map(a => `• [${a.severity}] ${a.vehicle_id}: ${a.alert_type} — ${a.message}`).join('\n');
    return {
      reply: `Active Safety Alerts (${alerts?.length || 0} shown):\n${top || 'No active alerts.'}`,
      quick_actions: [
        { label: 'Open Safety Alerts', tab: 'alerts' },
        { label: 'Open Live Map', tab: 'live' },
      ],
    };
  }

  if (ql.includes('coach') || ql.includes('driver') || ql.includes('riskiest')) {
    const riskiest = sortedDrivers[0];
    return {
      reply: riskiest
        ? `Highest-Risk Driver:\n• ${riskiest.name} (${riskiest.driver_id}) — Score ${Math.round(riskiest.safety_score)}/100\n• Recommendation: ${riskiest.recommendations?.[0] || riskiest.recommendation || 'Immediate coaching advised.'}`
        : 'No driver data available.',
      quick_actions: [
        { label: 'Open Driver Risk Profiles', tab: 'drivers' },
        { label: 'View Fleet Analytics', tab: 'analytics' },
      ],
    };
  }

  if (ql.includes('condense') || ql.includes('system') || ql.includes('status') || ql.includes('kafka')) {
    return {
      reply:
        `System & Pipeline Status:\n` +
        `• Condense Mode: ${(systemStatus?.condense_mode || 'CONDENSE').toUpperCase()}\n` +
        `• Active Vehicles: ${vehicles?.length || 0} | Active Drivers: ${drivers?.length || 0}\n` +
        `• Avg Fleet Score: ${overview?.average_safety_score?.toFixed(1) || 'N/A'}/100`,
      quick_actions: [
        { label: 'Open System Settings', tab: 'settings' },
        { label: 'Open Overview', tab: 'overview' },
      ],
    };
  }

  if (ql.includes('map') || ql.includes('live') || ql.includes('gps') || ql.includes('locate')) {
    const targetV = vehicles?.[vehicles.length - 1]?.vehicle_id || 'VH-105';
    return {
      reply:
        `Live GPS Fleet Tracking:\n` +
        `• ${vehicles?.length || 0} vehicles online on Bangalore Tech Corridor.\n` +
        `• Click any vehicle card in Live Monitoring to zoom to its pin, or click below.`,
      quick_actions: [
        { label: 'Open Live Map', tab: 'live' },
        { label: `Focus ${targetV}`, tab: 'live', vehicle_id: targetV },
      ],
    };
  }

  const riskiest = sortedDrivers[0];
  return {
    reply:
      `DrivRaksh AI System Summary:\n` +
      `• Fleet: ${overview?.total_vehicles || vehicles?.length || 0} vehicles | ${overview?.active_drivers || drivers?.length || 0} drivers\n` +
      `• Avg Safety Score: ${overview?.average_safety_score?.toFixed(1) || '—'}/100\n` +
      `• High-Risk Drivers: ${overview?.high_risk_drivers ?? 0} | Critical Alerts: ${overview?.critical_alerts ?? 0}\n` +
      (riskiest ? `• Priority Coaching: ${riskiest.name} (${riskiest.driver_id}, score ${Math.round(riskiest.safety_score)})\n` : '') +
      `Ask me about any driver, vehicle, alert, or operation!`,
    quick_actions: [
      { label: 'Driver Risk Profiles', tab: 'drivers' },
      { label: 'Live Monitoring Map', tab: 'live' },
      { label: 'Scenario Simulator', tab: 'scenarios' },
    ],
  };
}

export default function AiAssistantBot({
  apiBase,
  backendOnline,
  overview,
  vehicles,
  drivers,
  alerts,
  events,
  systemStatus,
  onNavigate,
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text:
        'Hello! I am the DrivRaksh AI System Copilot.\n' +
        'Ask me to analyze fleet risk, inspect any driver/vehicle (e.g. DRV-105 or VH-102), review alerts, or guide you step-by-step through any operation.',
      quick_actions: [
        { label: 'Open Live Map', tab: 'live' },
        { label: 'Driver Profiles', tab: 'drivers' },
        { label: 'Run Simulation', tab: 'scenarios' },
      ],
    },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    if (!textOverride) setInput('');

    setMessages(prev => [...prev, { role: 'user', text }]);
    setLoading(true);

    try {
      let data = null;
      if (backendOnline) {
        const res = await fetch(`${apiBase}/ai/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text }),
        }).catch(() => null);
        if (res?.ok) data = await res.json();
      }
      if (!data) {
        data = localAnalyze({ message: text, overview, vehicles, drivers, alerts, events, systemStatus });
      }
      setMessages(prev => [
        ...prev,
        { role: 'bot', text: data.reply, quick_actions: data.quick_actions || [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 2000,
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '12px 18px', borderRadius: 999,
          background: 'linear-gradient(135deg, #00e5ff, #3b82f6)',
          color: '#070d18', fontWeight: 800, fontSize: '0.85rem',
          border: 'none', cursor: 'pointer',
          boxShadow: '0 8px 28px rgba(0, 229, 255, 0.35)',
        }}
      >
        <Bot size={18} />
        DrivRaksh AI Bot
        <Sparkles size={14} />
      </button>
    );
  }

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 2000,
      width: 390, maxWidth: 'calc(100vw - 32px)', height: 540, maxHeight: 'calc(100vh - 48px)',
      background: '#0b1526', border: '1px solid #1e3354', borderRadius: 14,
      boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '0.85rem 1rem', background: '#0f1d33', borderBottom: '1px solid #1e3354',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'linear-gradient(135deg, #00e5ff, #3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#070d18',
          }}>
            <Bot size={17} />
          </div>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#f8fafc' }}>DrivRaksh AI Copilot</div>
            <div style={{ fontSize: '0.66rem', color: '#10b981' }}>
              ● System Analysis & Guided Ops
            </div>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}
          title="Minimize"
        >
          <Minimize2 size={16} />
        </button>
      </div>

      {/* Quick Prompt Chips */}
      <div style={{
        padding: '0.55rem 0.75rem', borderBottom: '1px solid #16253d',
        display: 'flex', gap: 6, overflowX: 'auto', flexShrink: 0,
      }}>
        {QUICK_PROMPTS.map(p => (
          <button
            key={p}
            onClick={() => sendMessage(p)}
            style={{
              whiteSpace: 'nowrap', fontSize: '0.68rem', fontWeight: 600,
              padding: '4px 9px', borderRadius: 999, cursor: 'pointer',
              background: '#132238', border: '1px solid #1e3354', color: '#00e5ff',
            }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {messages.map((m, idx) => (
          <div key={idx} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '90%' }}>
            <div style={{
              padding: '0.65rem 0.85rem', borderRadius: 10, fontSize: '0.78rem', lineHeight: 1.5,
              whiteSpace: 'pre-line',
              background: m.role === 'user' ? 'rgba(0,229,255,0.14)' : '#132238',
              border: m.role === 'user' ? '1px solid rgba(0,229,255,0.35)' : '1px solid #1e3354',
              color: '#e2e8f0',
            }}>
              {m.text}
            </div>
            {m.quick_actions && m.quick_actions.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {m.quick_actions.map((act, aIdx) => (
                  <button
                    key={aIdx}
                    onClick={() => onNavigate(act.tab, act.vehicle_id || null)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4,
                      fontSize: '0.68rem', fontWeight: 700, padding: '4px 9px',
                      borderRadius: 6, cursor: 'pointer',
                      background: 'rgba(59,130,246,0.16)', border: '1px solid rgba(59,130,246,0.4)',
                      color: '#60a5fa',
                    }}
                  >
                    {act.label} <ArrowRight size={11} />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Analyzing live telemetry & system state...</div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
        style={{
          padding: '0.65rem 0.75rem', borderTop: '1px solid #1e3354', background: '#0f1d33',
          display: 'flex', gap: 8,
        }}
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about fleet, DRV-105, VH-102, alerts..."
          style={{
            flex: 1, background: '#070d18', border: '1px solid #1e3354', borderRadius: 8,
            padding: '8px 10px', color: '#f8fafc', fontSize: '0.78rem', outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          style={{
            background: '#00e5ff', color: '#070d18', border: 'none', borderRadius: 8,
            padding: '0 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            opacity: loading || !input.trim() ? 0.5 : 1,
          }}
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
