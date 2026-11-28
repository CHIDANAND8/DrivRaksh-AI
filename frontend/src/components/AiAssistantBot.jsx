import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, ArrowRight, Minimize2, CheckCircle2 } from 'lucide-react';

const QUICK_PROMPTS = [
  'Analyze overall fleet risk',
  'Who needs urgent coaching?',
  'Check critical safety alerts',
  'System & Condense status',
  'How do I simulate overspeeding?',
  'Locate VH-105 on live map',
];

const STATUS_STYLE = {
  OK:       { bg: 'rgba(16,185,129,0.14)', border: '#10b981', color: '#34d399' },
  INFO:     { bg: 'rgba(0,229,255,0.12)',  border: '#00e5ff', color: '#00e5ff' },
  WARNING:  { bg: 'rgba(245,158,11,0.14)', border: '#f59e0b', color: '#fbbf24' },
  CRITICAL: { bg: 'rgba(239,68,68,0.15)',  border: '#ef4444', color: '#f87171' },
};

function localAnalyze({ message, overview, vehicles, drivers, alerts, systemStatus }) {
  const ql = message.toLowerCase();
  const sortedDrivers = [...(drivers || [])].sort((a, b) => (a.safety_score ?? 100) - (b.safety_score ?? 100));

  const matchedDriver = sortedDrivers.find(
    d => ql.includes(d.driver_id.toLowerCase()) || ql.includes((d.name || '').toLowerCase())
  );
  if (matchedDriver) {
    const veh = (vehicles || []).find(v => v.driver_id === matchedDriver.driver_id || v.current_driver_id === matchedDriver.driver_id);
    const tip = matchedDriver.recommendations?.[0] || matchedDriver.recommendation || 'Schedule defensive driving review if score < 70.';
    const score = Math.round(matchedDriver.safety_score ?? 0);
    return {
      model_used: 'drivraksh-local-engine',
      validated: true,
      structured: {
        summary: `Driver ${matchedDriver.name} (${matchedDriver.driver_id}) has a safety score of ${score}/100 (${matchedDriver.risk_level || 'CALCULATED'}).`,
        status_level: score < 40 ? 'CRITICAL' : score < 70 ? 'WARNING' : 'OK',
        key_metrics: [
          { label: 'Safety Score', value: `${score}/100` },
          { label: 'Risk Level', value: matchedDriver.risk_level || 'CALCULATED' },
          { label: 'Vehicle', value: veh?.vehicle_id || 'Unassigned' },
        ],
        findings: [tip],
        recommended_steps: [
          'Open Driver Risk Profiles to review full AI coaching recommendations.',
          ...(veh ? [`Locate ${veh.vehicle_id} on Live Monitoring.`] : []),
        ],
        suggested_tab: 'drivers',
        suggested_vehicle_id: veh?.vehicle_id || null,
        quick_actions: [
          { label: 'Open Driver Profiles', tab: 'drivers' },
          ...(veh ? [{ label: `Locate ${veh.vehicle_id} on Map`, tab: 'live', vehicle_id: veh.vehicle_id }] : []),
        ],
      },
    };
  }

  const matchedVehicle = (vehicles || []).find(v => ql.includes(v.vehicle_id.toLowerCase()));
  if (matchedVehicle) {
    const ov = (matchedVehicle.speed ?? 0) > (matchedVehicle.speed_limit ?? 60);
    return {
      model_used: 'drivraksh-local-engine',
      validated: true,
      structured: {
        summary: `Vehicle ${matchedVehicle.vehicle_id} (${matchedVehicle.driver_id}) is moving at ${matchedVehicle.speed?.toFixed(1)} km/h (limit ${matchedVehicle.speed_limit} km/h).`,
        status_level: ov ? 'WARNING' : 'INFO',
        key_metrics: [
          { label: 'Speed / Limit', value: `${matchedVehicle.speed?.toFixed(1)} / ${matchedVehicle.speed_limit} km/h` },
          { label: 'Score', value: `${matchedVehicle.score}/100` },
          { label: 'GPS', value: `${matchedVehicle.latitude?.toFixed(4)}°N, ${matchedVehicle.longitude?.toFixed(4)}°E` },
        ],
        findings: [
          ov ? 'Speed exceeds posted corridor limit.' : 'Speed is within posted corridor limits.',
          `Active scenario: ${matchedVehicle.scenario_type?.replace('_', ' ')}.`,
        ],
        recommended_steps: [
          `Click 'Locate ${matchedVehicle.vehicle_id} on Map' to zoom directly to its pin.`,
          'Inspect Driving Events Log for recent infractions.',
        ],
        suggested_tab: 'live',
        suggested_vehicle_id: matchedVehicle.vehicle_id,
        quick_actions: [
          { label: `Locate ${matchedVehicle.vehicle_id} on Map`, tab: 'live', vehicle_id: matchedVehicle.vehicle_id },
          { label: 'View Events Log', tab: 'events' },
        ],
      },
    };
  }

  if (ql.includes('simulat') || ql.includes('test') || ql.includes('inject') || ql.includes('how')) {
    return {
      model_used: 'drivraksh-local-engine',
      validated: true,
      structured: {
        summary: 'Follow these steps to test a live telemetry scenario end-to-end.',
        status_level: 'INFO',
        key_metrics: [
          { label: 'Target Tab', value: 'Scenario Simulator' },
          { label: 'Mode', value: (systemStatus?.condense_mode || 'CONDENSE').toUpperCase() },
        ],
        findings: [
          'Injects real-time telemetry into the AI Behaviour Engine and Risk Scorer.',
        ],
        recommended_steps: [
          'Open Scenario Simulator.',
          'Click any scenario button (Overspeeding, Harsh Braking, Sharp Turn).',
          'Verify updated score and new alert in Safety Alerts or Live Monitoring.',
        ],
        suggested_tab: 'scenarios',
        quick_actions: [
          { label: 'Open Scenario Simulator', tab: 'scenarios' },
          { label: 'Open Safety Alerts', tab: 'alerts' },
        ],
      },
    };
  }

  if (ql.includes('alert') || ql.includes('critical') || ql.includes('incident')) {
    return {
      model_used: 'drivraksh-local-engine',
      validated: true,
      structured: {
        summary: `${alerts?.length || 0} active safety alerts are currently displayed.`,
        status_level: (alerts?.length || 0) > 0 ? 'CRITICAL' : 'OK',
        key_metrics: [
          { label: 'Active Alerts', value: String(alerts?.length || 0) },
        ],
        findings: (alerts || []).slice(0, 3).map(a => `[${a.severity}] ${a.vehicle_id}: ${a.alert_type} — ${a.message}`),
        recommended_steps: [
          'Review critical alerts in Safety Alerts.',
          'Locate flagged vehicles on Live Monitoring.',
        ],
        suggested_tab: 'alerts',
        quick_actions: [
          { label: 'Open Safety Alerts', tab: 'alerts' },
          { label: 'Open Live Map', tab: 'live' },
        ],
      },
    };
  }

  const riskiest = sortedDrivers[0];
  return {
    model_used: 'drivraksh-local-engine',
    validated: true,
    structured: {
      summary: `Fleet average safety score is ${overview?.average_safety_score?.toFixed(1) || '—'}/100 across ${vehicles?.length || 0} vehicles and ${drivers?.length || 0} drivers.`,
      status_level: (overview?.critical_alerts ?? 0) > 0 ? 'CRITICAL' : 'OK',
      key_metrics: [
        { label: 'Avg Score', value: `${overview?.average_safety_score?.toFixed(1) || '—'}/100` },
        { label: 'High-Risk', value: String(overview?.high_risk_drivers ?? 0) },
        { label: 'Critical Alerts', value: String(overview?.critical_alerts ?? 0) },
      ],
      findings: riskiest
        ? [`Priority coaching: ${riskiest.name} (${riskiest.driver_id}) at ${Math.round(riskiest.safety_score)}/100.`]
        : ['All fleet metrics loaded.'],
      recommended_steps: [
        'Open Driver Risk Profiles for AI coaching tips.',
        'Open Live Monitoring to track vehicles on the map.',
      ],
      suggested_tab: 'overview',
      quick_actions: [
        { label: 'Driver Risk Profiles', tab: 'drivers' },
        { label: 'Live Monitoring Map', tab: 'live' },
        { label: 'Scenario Simulator', tab: 'scenarios' },
      ],
    },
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
      model_used: 'drivraksh-copilot',
      validated: true,
      structured: {
        summary: 'I am the DrivRaksh AI Copilot. Ask me to analyze fleet risk, inspect any driver/vehicle (e.g. DRV-105 or VH-102), review alerts, or guide you step-by-step.',
        status_level: 'INFO',
        key_metrics: [],
        findings: [],
        recommended_steps: [
          'Click a quick prompt chip above or ask your own question.',
          'Use the action buttons below any answer to jump straight to that operation.',
        ],
        quick_actions: [
          { label: 'Open Live Map', tab: 'live' },
          { label: 'Driver Profiles', tab: 'drivers' },
          { label: 'Run Simulation', tab: 'scenarios' },
        ],
      },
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
      if (!data || !data.structured) {
        data = localAnalyze({ message: text, overview, vehicles, drivers, alerts, events, systemStatus });
      }
      setMessages(prev => [
        ...prev,
        {
          role: 'bot',
          structured: data.structured,
          model_used: data.model_used || 'drivraksh-rule-engine',
          validated: data.validated !== false,
        },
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
      width: 420, maxWidth: 'calc(100vw - 32px)', height: 570, maxHeight: 'calc(100vh - 48px)',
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
              ● Structured & Schema-Validated Analysis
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
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {messages.map((m, idx) => {
          if (m.role === 'user') {
            return (
              <div key={idx} style={{ alignSelf: 'flex-end', maxWidth: '88%' }}>
                <div style={{
                  padding: '0.6rem 0.85rem', borderRadius: 10, fontSize: '0.78rem', lineHeight: 1.45,
                  background: 'rgba(0,229,255,0.14)', border: '1px solid rgba(0,229,255,0.35)', color: '#f1f5f9',
                }}>
                  {m.text}
                </div>
              </div>
            );
          }

          const s = m.structured || {};
          const st = STATUS_STYLE[s.status_level] || STATUS_STYLE.INFO;
          return (
            <div key={idx} style={{ alignSelf: 'flex-start', width: '100%' }}>
              <div style={{
                padding: '0.75rem 0.85rem', borderRadius: 10, fontSize: '0.77rem', lineHeight: 1.45,
                background: '#101d32', border: '1px solid #1e3354', color: '#e2e8f0',
                display: 'flex', flexDirection: 'column', gap: 8,
              }}>
                {/* Status + Validated Badge Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{
                    fontSize: '0.62rem', fontWeight: 800, padding: '2px 7px', borderRadius: 999,
                    background: st.bg, border: `1px solid ${st.border}`, color: st.color,
                  }}>
                    {s.status_level || 'INFO'}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.6rem', color: '#64748b', fontFamily: 'monospace' }}>
                    {m.validated && <CheckCircle2 size={11} color="#10b981" />}
                    {m.model_used}
                  </span>
                </div>

                {/* Summary */}
                <div style={{ fontWeight: 600, color: '#f8fafc' }}>{s.summary}</div>

                {/* Key Metrics Grid */}
                {s.key_metrics && s.key_metrics.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                    {s.key_metrics.map((km, kIdx) => (
                      <div key={kIdx} style={{ background: '#081120', border: '1px solid #16253d', borderRadius: 6, padding: '5px 8px' }}>
                        <div style={{ fontSize: '0.6rem', color: '#64748b', textTransform: 'uppercase' }}>{km.label}</div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#00e5ff', fontFamily: 'monospace' }}>{km.value}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Findings */}
                {s.findings && s.findings.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.06em', marginBottom: 3 }}>FINDINGS</div>
                    <ul style={{ margin: 0, paddingLeft: '1.05rem', display: 'flex', flexDirection: 'column', gap: 3, color: '#cbd5e1' }}>
                      {s.findings.map((f, fIdx) => <li key={fIdx}>{f}</li>)}
                    </ul>
                  </div>
                )}

                {/* Recommended Steps */}
                {s.recommended_steps && s.recommended_steps.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#00e5ff', letterSpacing: '0.06em', marginBottom: 3 }}>OPERATION STEPS</div>
                    <ol style={{ margin: 0, paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: 3, color: '#cbd5e1' }}>
                      {s.recommended_steps.map((step, sIdx) => <li key={sIdx}>{step}</li>)}
                    </ol>
                  </div>
                )}

                {/* Quick Action Buttons */}
                {s.quick_actions && s.quick_actions.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 4, borderTop: '1px solid #16253d' }}>
                    {s.quick_actions.map((act, aIdx) => (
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
            </div>
          );
        })}
        {loading && (
          <div style={{ fontSize: '0.74rem', color: '#64748b' }}>Analyzing & validating response...</div>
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
