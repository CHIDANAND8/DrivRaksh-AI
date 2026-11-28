import React, { useState, useEffect, useCallback } from 'react';
import InteractiveMap from './components/InteractiveMap';
import AiAssistantBot from './components/AiAssistantBot';
import {
  ShieldAlert, Activity, Car, Users, AlertTriangle, RefreshCw,
  Radio, MapPin, Zap, Gauge, BarChart2, FileText, Settings,
  TrendingUp, TrendingDown, Clock, CheckCircle, XCircle,
  Navigation, Cpu, Database, Wifi, Eye, ChevronRight
} from 'lucide-react';

const API_BASE = '/api';

// ─── Default / seed data shown when backend is offline ─────────────────────
const DEFAULT_OVERVIEW = {
  total_vehicles: 5, active_drivers: 5, total_trips: 128,
  average_safety_score: 76.4, high_risk_drivers: 2, critical_alerts: 3,
};

const DEFAULT_VEHICLES = [
  { vehicle_id: 'VH-101', driver_id: 'DRV-101', speed: 54.2, speed_limit: 60, acceleration: 0.6, braking_force: 1.2, steering_angle: 3.1, latitude: 12.9716, longitude: 77.5946, scenario_type: 'normal', score: 94 },
  { vehicle_id: 'VH-102', driver_id: 'DRV-102', speed: 85.5, speed_limit: 60, acceleration: 1.2, braking_force: 2.0, steering_angle: 5.0, latitude: 12.9352, longitude: 77.6245, scenario_type: 'overspeeding', score: 58 },
  { vehicle_id: 'VH-103', driver_id: 'DRV-103', speed: 44.0, speed_limit: 50, acceleration: 0.4, braking_force: 1.0, steering_angle: 2.0, latitude: 12.9279, longitude: 77.6830, scenario_type: 'normal', score: 88 },
  { vehicle_id: 'VH-104', driver_id: 'DRV-104', speed: 38.0, speed_limit: 40, acceleration: 0.3, braking_force: 0.8, steering_angle: 1.5, latitude: 13.0358, longitude: 77.5970, scenario_type: 'normal', score: 96 },
  { vehicle_id: 'VH-105', driver_id: 'DRV-105', speed: 104.0, speed_limit: 70, acceleration: 4.2, braking_force: 8.5, steering_angle: 41.0, latitude: 12.8452, longitude: 77.6602, scenario_type: 'harsh_braking', score: 31 },
];

const DEFAULT_DRIVERS = [
  { driver_id: 'DRV-101', name: 'Rajesh Kumar', safety_score: 94, total_events: 1, risk_level: 'LOW', trips: 32, recommendation: 'Outstanding safe driving. Maintain current habits.' },
  { driver_id: 'DRV-102', name: 'Vikram Singh', safety_score: 58, total_events: 11, risk_level: 'HIGH', trips: 24, recommendation: 'Reduce speed on urban corridors. Overspeeding detected frequently.' },
  { driver_id: 'DRV-103', name: 'Amit Sharma', safety_score: 88, total_events: 3, risk_level: 'MEDIUM', trips: 29, recommendation: 'Good driving. Slight improvement needed in sharp roundabouts.' },
  { driver_id: 'DRV-104', name: 'Sunil Verma', safety_score: 96, total_events: 0, risk_level: 'LOW', trips: 27, recommendation: 'Top driver in the fleet. Zero unsafe events this period.' },
  { driver_id: 'DRV-105', name: 'Karan Patel', safety_score: 31, total_events: 18, risk_level: 'CRITICAL', trips: 16, recommendation: 'Immediate coaching required. Persistent harsh braking & overspeeding.' },
];

const DEFAULT_ALERTS = [
  { alert_id: 'ALT-001', alert_type: 'OVERSPEEDING_CRITICAL', driver_id: 'DRV-102', vehicle_id: 'VH-102', message: 'Vehicle exceeded speed limit by 25.5 km/h on Hosur Road corridor.', severity: 'HIGH', timestamp: '19:41:12' },
  { alert_id: 'ALT-002', alert_type: 'HARSH_BRAKING', driver_id: 'DRV-105', vehicle_id: 'VH-105', message: 'Braking force 8.5 m/s² detected. Potential tailgating collision risk.', severity: 'CRITICAL', timestamp: '19:40:48' },
  { alert_id: 'ALT-003', alert_type: 'SHARP_TURN', driver_id: 'DRV-105', vehicle_id: 'VH-105', message: 'Steering angle 41° recorded. Roll-over risk on Outer Ring Road.', severity: 'CRITICAL', timestamp: '19:39:22' },
  { alert_id: 'ALT-004', alert_type: 'SCORE_DEGRADATION', driver_id: 'DRV-102', vehicle_id: 'VH-102', message: 'Driver safety score dropped below 60. Fleet manager notified.', severity: 'HIGH', timestamp: '19:38:05' },
  { alert_id: 'ALT-005', alert_type: 'AGGRESSIVE_ACCEL', driver_id: 'DRV-105', vehicle_id: 'VH-105', message: 'Acceleration spike 4.2 m/s² at Silk Board Junction.', severity: 'CRITICAL', timestamp: '19:35:51' },
];

const DEFAULT_EVENTS = [
  { event_id: 'EVT-001', event_type: 'OVERSPEEDING', driver_id: 'DRV-102', vehicle_id: 'VH-102', severity: 'HIGH', speed: 85.5, speed_limit: 60, timestamp: '19:41:12' },
  { event_id: 'EVT-002', event_type: 'HARSH_BRAKING', driver_id: 'DRV-105', vehicle_id: 'VH-105', severity: 'CRITICAL', braking_force: 8.5, timestamp: '19:40:48' },
  { event_id: 'EVT-003', event_type: 'SHARP_TURN', driver_id: 'DRV-105', vehicle_id: 'VH-105', severity: 'CRITICAL', steering_angle: 41.0, timestamp: '19:39:22' },
  { event_id: 'EVT-004', event_type: 'NORMAL', driver_id: 'DRV-101', vehicle_id: 'VH-101', severity: 'NONE', speed: 54.2, speed_limit: 60, timestamp: '19:38:00' },
  { event_id: 'EVT-005', event_type: 'NORMAL', driver_id: 'DRV-104', vehicle_id: 'VH-104', severity: 'NONE', speed: 38.0, speed_limit: 40, timestamp: '19:37:30' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const riskClass = (score) => {
  if (score >= 90) return 'badge-low';
  if (score >= 70) return 'badge-medium';
  if (score >= 40) return 'badge-high';
  return 'badge-critical';
};
const riskLabel = (score) => {
  if (score >= 90) return 'LOW RISK';
  if (score >= 70) return 'MEDIUM RISK';
  if (score >= 40) return 'HIGH RISK';
  return 'CRITICAL RISK';
};
const riskColor = (score) => {
  if (score >= 90) return '#10b981';
  if (score >= 70) return '#f59e0b';
  if (score >= 40) return '#f97316';
  return '#ef4444';
};
const severityClass = (s) => {
  if (s === 'CRITICAL') return 'badge-critical';
  if (s === 'HIGH') return 'badge-high';
  if (s === 'MEDIUM') return 'badge-medium';
  return 'badge-low';
};
const scoreBarColor = (score) => {
  if (score >= 80) return 'linear-gradient(90deg, #10b981, #34d399)';
  if (score >= 60) return 'linear-gradient(90deg, #f59e0b, #fbbf24)';
  if (score >= 40) return 'linear-gradient(90deg, #f97316, #fb923c)';
  return 'linear-gradient(90deg, #ef4444, #f87171)';
};

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ title, value, unit, sub, icon: Icon, color, pulse }) {
  return (
    <div className="glass-card" style={{ position: 'relative', overflow: 'hidden' }}>
      {pulse && (
        <span style={{
          position: 'absolute', top: 10, right: 10,
          width: 10, height: 10, borderRadius: '50%',
          background: color, boxShadow: `0 0 10px ${color}`,
          animation: 'pulse-glow 2s infinite'
        }} />
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.07em', color: '#64748b', textTransform: 'uppercase' }}>{title}</span>
        {Icon && <Icon size={18} color={color} />}
      </div>
      <div style={{ fontSize: '2rem', fontWeight: 800, color, margin: '8px 0 4px 0', letterSpacing: '-0.03em' }}>
        {value}<span style={{ fontSize: '1rem', color: '#64748b', fontWeight: 500 }}>{unit}</span>
      </div>
      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{sub}</div>
    </div>
  );
}

// ─── Score Ring ───────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 90 }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const offset = circ * (1 - pct / 100);
  const color = riskColor(score);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e3354" strokeWidth={8} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={8}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ filter: `drop-shadow(0 0 6px ${color})`, transition: 'stroke-dashoffset 0.6s ease' }}
      />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central"
        fontSize={size < 80 ? '1rem' : '1.2rem'} fontWeight="800" fill={color}>
        {score}
      </text>
    </svg>
  );
}

// ─── Sidebar Nav ──────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'overview',   label: 'Overview Dashboard',    icon: Activity },
  { id: 'live',       label: 'Live Monitoring',        icon: Radio },
  { id: 'drivers',    label: 'Driver Risk Profiles',   icon: Users },
  { id: 'alerts',     label: 'Safety Alerts',          icon: ShieldAlert },
  { id: 'analytics',  label: 'Fleet Analytics',        icon: BarChart2 },
  { id: 'events',     label: 'Driving Events Log',     icon: FileText },
  { id: 'scenarios',  label: 'Scenario Simulator',     icon: Zap },
  { id: 'settings',   label: 'Settings',               icon: Settings },
];

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab]       = useState('overview');
  const [overview, setOverview]         = useState(DEFAULT_OVERVIEW);
  const [vehicles, setVehicles]         = useState(DEFAULT_VEHICLES);
  const [drivers, setDrivers]           = useState(DEFAULT_DRIVERS);
  const [alerts, setAlerts]             = useState(DEFAULT_ALERTS);
  const [events, setEvents]             = useState(DEFAULT_EVENTS);
  const [systemStatus, setSystemStatus] = useState(null);
  const [backendOnline, setBackend]     = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simLog, setSimLog]             = useState([]);
  const [lastRefresh, setLastRefresh]   = useState(new Date());
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [ovR, vhR, telR, alR, evR, drR, syR] = await Promise.all([
        fetch(`${API_BASE}/analytics/overview`).catch(() => null),
        fetch(`${API_BASE}/vehicles`).catch(() => null),
        fetch(`${API_BASE}/telemetry?limit=50`).catch(() => null),
        fetch(`${API_BASE}/alerts?limit=15`).catch(() => null),
        fetch(`${API_BASE}/events?limit=15`).catch(() => null),
        fetch(`${API_BASE}/drivers`).catch(() => null),
        fetch(`${API_BASE}/system/status`).catch(() => null),
      ]);
      let online = false;
      if (ovR?.ok) {
        const ovData = await ovR.json();
        setOverview({
          ...ovData,
          total_trips: ovData.total_trips ?? ovData.total_events_today ?? 0,
          critical_alerts: ovData.critical_alerts ?? ovData.critical_alerts_count ?? 0,
        });
        online = true;
      }
      const drData = drR?.ok ? await drR.json() : null;
      if (drData) setDrivers(drData);

      const telData = telR?.ok ? await telR.json() : [];
      const latestTelByVehicle = {};
      if (Array.isArray(telData)) {
        telData.forEach(t => {
          if (t?.vehicle_id && !latestTelByVehicle[t.vehicle_id]) {
            latestTelByVehicle[t.vehicle_id] = t;
          }
        });
      }

      const driverScoreMap = {};
      (drData || DEFAULT_DRIVERS).forEach(d => {
        driverScoreMap[d.driver_id] = d.safety_score;
      });

      if (vhR?.ok) {
        const vhData = await vhR.json();
        if (Array.isArray(vhData) && vhData.length > 0) {
          const mergedVehicles = vhData.map((v, idx) => {
            const fallback = DEFAULT_VEHICLES.find(dv => dv.vehicle_id === v.vehicle_id) || DEFAULT_VEHICLES[idx % DEFAULT_VEHICLES.length];
            const tel = latestTelByVehicle[v.vehicle_id];
            const driverId = tel?.driver_id || v.current_driver_id || v.driver_id || fallback.driver_id;
            return {
              ...fallback,
              ...v,
              driver_id: driverId,
              speed: tel?.speed ?? v.speed ?? fallback.speed,
              speed_limit: tel?.speed_limit ?? v.speed_limit ?? fallback.speed_limit,
              acceleration: tel?.acceleration ?? v.acceleration ?? fallback.acceleration,
              braking_force: tel?.braking_force ?? v.braking_force ?? fallback.braking_force,
              steering_angle: tel?.steering_angle ?? v.steering_angle ?? fallback.steering_angle,
              latitude: typeof tel?.latitude === 'number' ? tel.latitude : (typeof v.latitude === 'number' ? v.latitude : fallback.latitude),
              longitude: typeof tel?.longitude === 'number' ? tel.longitude : (typeof v.longitude === 'number' ? v.longitude : fallback.longitude),
              scenario_type: tel?.scenario_type ?? v.scenario_type ?? fallback.scenario_type,
              score: Math.round(driverScoreMap[driverId] ?? v.score ?? fallback.score),
            };
          });
          setVehicles(mergedVehicles);
        }
      }
      if (alR?.ok) setAlerts(await alR.json());
      if (evR?.ok) setEvents(await evR.json());
      if (syR?.ok) setSystemStatus(await syR.json());
      setBackend(online);
    } catch { setBackend(false); }
    setLastRefresh(new Date());
  }, []);

  useEffect(() => {
    fetchData();
    const t = setInterval(fetchData, 4000);
    return () => clearInterval(t);
  }, [fetchData]);

  const triggerScenario = async (scenario) => {
    setIsSimulating(true);
    const speeds = { normal: 48, overspeeding: 108, harsh_braking: 30, aggressive_acceleration: 55, sharp_turn: 50 };
    const brakes = { normal: 1.2, overspeeding: 1.5, harsh_braking: 9.1, aggressive_acceleration: 1.0, sharp_turn: 2.5 };
    const accels = { normal: 0.5, overspeeding: 2.0, harsh_braking: -6.5, aggressive_acceleration: 4.8, sharp_turn: 1.2 };
    const angles = { normal: 3,   overspeeding: 4,   harsh_braking: 5,   aggressive_acceleration: 4, sharp_turn: 44 };
    const payload = {
      event_id: `sim-${Date.now()}`,
      driver_id: 'DRV-105', vehicle_id: 'VH-105',
      timestamp: new Date().toISOString(),
      speed: speeds[scenario] || 48, speed_limit: 60,
      acceleration: accels[scenario] || 0.5,
      braking_force: brakes[scenario] || 1.2,
      steering_angle: angles[scenario] || 3,
      latitude: 12.9716 + (Math.random() - 0.5) * 0.05,
      longitude: 77.5946 + (Math.random() - 0.5) * 0.05,
      scenario_type: scenario,
    };
    try {
      const r = await fetch(`${API_BASE}/telemetry`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const label = scenario.replace('_', ' ').toUpperCase();
      const status = r.ok ? '✅ Sent to Condense pipeline' : '⚠️ Simulated locally (backend offline)';
      setSimLog(prev => [`${new Date().toLocaleTimeString()} — ${label}: ${status}`, ...prev.slice(0, 9)]);
      await fetchData();
    } catch {
      setSimLog(prev => [`${new Date().toLocaleTimeString()} — ${scenario.toUpperCase()}: ⚠️ Local simulation only`, ...prev.slice(0, 9)]);
    } finally {
      setIsSimulating(false);
    }
  };

  // ─── Overview ───────────────────────────────────────────────────────────────
  const OverviewTab = () => (
    <div>
      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <KpiCard title="Active Vehicles" value={overview.total_vehicles} icon={Car}         color="#00e5ff" sub="100% telemetry online" />
        <KpiCard title="Active Drivers"  value={overview.active_drivers} icon={Users}        color="#3b82f6" sub="Monitored this session" />
        <KpiCard title="Total Trips"     value={overview.total_trips}    icon={Navigation}   color="#8b5cf6" sub="Completed trips" />
        <KpiCard title="Avg Fleet Score" value={overview.average_safety_score?.toFixed(1)} unit="/100" icon={Gauge} color={riskColor(overview.average_safety_score || 76)} sub={riskLabel(overview.average_safety_score || 76)} />
        <KpiCard title="High-Risk"       value={overview.high_risk_drivers} icon={AlertTriangle} color="#f97316" sub="Requires coaching" pulse />
        <KpiCard title="Critical Alerts" value={overview.critical_alerts}   icon={ShieldAlert}   color="#ef4444" sub="Live interventions"  pulse />
      </div>

      {/* Fleet Status Table + Score Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={16} color="#00e5ff" /> Live Fleet Status
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3354', color: '#64748b' }}>
                  {['Vehicle', 'Driver', 'Speed / Limit', 'Scenario', 'Score', 'Risk'].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.vehicle_id} style={{ borderBottom: '1px solid #0d1e30', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#111f36'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '10px', fontWeight: 700, color: '#00e5ff', fontFamily: 'monospace' }}>{v.vehicle_id}</td>
                    <td style={{ padding: '10px', color: '#f8fafc' }}>{v.driver_id}</td>
                    <td style={{ padding: '10px', color: v.speed > v.speed_limit ? '#f87171' : '#94a3b8', fontWeight: v.speed > v.speed_limit ? 700 : 400 }}>
                      {v.speed?.toFixed(0)} <span style={{ color: '#475569' }}>/ {v.speed_limit} km/h</span>
                    </td>
                    <td style={{ padding: '10px' }}>
                      <span style={{ fontSize: '0.72rem', background: '#0d1e30', padding: '2px 8px', borderRadius: 4, color: '#94a3b8', textTransform: 'uppercase' }}>
                        {v.scenario_type?.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '10px', fontWeight: 700, color: riskColor(v.score) }}>{v.score}</td>
                    <td style={{ padding: '10px' }}>
                      <span className={`badge ${riskClass(v.score)}`}>{riskLabel(v.score)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Score distribution */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Gauge size={16} color="#10b981" /> Driver Score Summary
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {drivers.map(d => (
              <div key={d.driver_id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                  <span style={{ color: '#f8fafc', fontWeight: 600 }}>{d.name}</span>
                  <span style={{ color: riskColor(d.safety_score), fontWeight: 700 }}>{d.safety_score}</span>
                </div>
                <div style={{ height: 6, background: '#0d1e30', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${d.safety_score}%`, borderRadius: 4, background: scoreBarColor(d.safety_score), transition: 'width 0.5s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ─── Live Monitoring — Map + Clickable Vehicle Cards ─────────────────────────
  const LiveTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ── Live KPI Strip ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '1rem' }}>
        <KpiCard title="Vehicles Online" value={vehicles.length} icon={Car} color="#00e5ff" sub="Real-time telemetry active" pulse />
        <KpiCard title="Avg Speed" value={(vehicles.reduce((s,v) => s + (v.speed||0), 0) / (vehicles.length||1)).toFixed(0)} unit=" km/h" icon={Gauge} color="#3b82f6" sub="Fleet average this moment" />
        <KpiCard title="Overspeeding" value={vehicles.filter(v => v.speed > v.speed_limit).length} icon={AlertTriangle} color="#f97316" sub="Vehicles above speed limit" pulse />
        <KpiCard title="Critical Risk" value={vehicles.filter(v => v.score < 40).length} icon={ShieldAlert} color="#ef4444" sub="Immediate attention needed" pulse />
      </div>

      {/* ── Map + Vehicle Sidebar ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem' }}>

        {/* Interactive Map */}
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid #1e3354', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={16} color="#00e5ff" /> GPS Fleet Tracking — Bangalore Tech Corridor
            </h3>
            <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>● Live Telemetry</span>
          </div>
          <InteractiveMap
            vehicles={vehicles}
            selectedVehicleId={selectedVehicleId}
            onResetSelection={() => setSelectedVehicleId(null)}
            height={520}
          />
        </div>

        {/* Vehicle Cards — click to fly to location on map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 590, overflowY: 'auto', paddingRight: 4 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 2 }}>
            Click a vehicle to locate on map
          </div>
          {vehicles.map(v => {
            const isSelected = selectedVehicleId === v.vehicle_id;
            return (
              <div key={v.vehicle_id} className="glass-card"
                onClick={() => setSelectedVehicleId(prev => prev === v.vehicle_id ? null : v.vehicle_id)}
                style={{
                  padding: '0.9rem', cursor: 'pointer',
                  borderLeft: `3px solid ${riskColor(v.score)}`,
                  outline: isSelected ? `2px solid ${riskColor(v.score)}` : 'none',
                  outlineOffset: -1,
                  background: isSelected ? 'rgba(0,229,255,0.06)' : undefined,
                  transition: 'transform 0.15s, box-shadow 0.15s, outline 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 4px 16px ${riskColor(v.score)}22`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                {/* Vehicle header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Car size={15} color="#00e5ff" />
                    <span style={{ fontWeight: 800, color: '#00e5ff', fontFamily: 'monospace', fontSize: '0.9rem' }}>{v.vehicle_id}</span>
                  </div>
                  <span className={`badge ${riskClass(v.score)}`} style={{ fontSize: '0.62rem' }}>{riskLabel(v.score)}</span>
                </div>

                {/* Metrics grid */}
                <div style={{ fontSize: '0.76rem', color: '#94a3b8', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 10px' }}>
                  <span>Driver: <strong style={{ color: '#f8fafc' }}>{v.driver_id}</strong></span>
                  <span style={{ color: v.speed > v.speed_limit ? '#f87171' : '#94a3b8' }}>
                    {v.speed?.toFixed(0)} <span style={{ color: '#475569' }}>/ {v.speed_limit} km/h</span>
                  </span>
                  <span>Score: <strong style={{ color: riskColor(v.score) }}>{v.score}</strong></span>
                  <span>Mode: <strong style={{ color: '#f8fafc', textTransform: 'capitalize' }}>{v.scenario_type?.replace('_', ' ')}</strong></span>
                </div>

                {/* GPS + locate button */}
                <div style={{ marginTop: 8, padding: '5px 8px', background: '#060d18', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.68rem', color: '#475569' }}>
                  <MapPin size={11} color={isSelected ? '#00e5ff' : '#475569'} />
                  <span style={{ fontFamily: 'monospace' }}>{v.latitude?.toFixed(4)}°N, {v.longitude?.toFixed(4)}°E</span>
                  <span style={{ marginLeft: 'auto', color: isSelected ? '#00e5ff' : '#10b981', fontWeight: 600, fontSize: '0.62rem' }}>
                    {isSelected ? '📍 FOCUSED' : '● LIVE'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Full Telemetry Data Table ── */}
      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={16} color="#00e5ff" /> Real-Time Vehicle Telemetry Stream
          <span style={{ marginLeft: 'auto', fontSize: '0.68rem', color: '#10b981', fontWeight: 600 }}>● STREAMING</span>
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1e3354', color: '#64748b' }}>
                {['Vehicle', 'Driver', 'Speed / Limit', 'Accel', 'Braking', 'Steering', 'GPS Lat', 'GPS Lon', 'Scenario', 'Score', 'Risk'].map(h => (
                  <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vehicles.map(v => (
                <tr key={v.vehicle_id}
                  onClick={() => setSelectedVehicleId(v.vehicle_id)}
                  style={{ borderBottom: '1px solid #0d1e30', transition: 'background 0.15s', cursor: 'pointer',
                    background: selectedVehicleId === v.vehicle_id ? 'rgba(0,229,255,0.07)' : 'transparent' }}
                  onMouseEnter={e => e.currentTarget.style.background = selectedVehicleId === v.vehicle_id ? 'rgba(0,229,255,0.1)' : '#111f36'}
                  onMouseLeave={e => e.currentTarget.style.background = selectedVehicleId === v.vehicle_id ? 'rgba(0,229,255,0.07)' : 'transparent'}>
                  <td style={{ padding: '10px', fontWeight: 700, color: '#00e5ff', fontFamily: 'monospace' }}>{v.vehicle_id}</td>
                  <td style={{ padding: '10px', color: '#f8fafc' }}>{v.driver_id}</td>
                  <td style={{ padding: '10px', color: v.speed > v.speed_limit ? '#f87171' : '#94a3b8', fontWeight: v.speed > v.speed_limit ? 700 : 400 }}>
                    {v.speed?.toFixed(1)} <span style={{ color: '#475569' }}>/ {v.speed_limit}</span>
                  </td>
                  <td style={{ padding: '10px', color: '#94a3b8', fontFamily: 'monospace' }}>{v.acceleration?.toFixed(2)}</td>
                  <td style={{ padding: '10px', color: v.braking_force > 4.5 ? '#f87171' : '#94a3b8', fontFamily: 'monospace' }}>{v.braking_force?.toFixed(2)}</td>
                  <td style={{ padding: '10px', color: v.steering_angle > 35 ? '#f87171' : '#94a3b8', fontFamily: 'monospace' }}>{v.steering_angle?.toFixed(1)}°</td>
                  <td style={{ padding: '10px', color: '#94a3b8', fontFamily: 'monospace', fontSize: '0.72rem' }}>{v.latitude?.toFixed(4)}</td>
                  <td style={{ padding: '10px', color: '#94a3b8', fontFamily: 'monospace', fontSize: '0.72rem' }}>{v.longitude?.toFixed(4)}</td>
                  <td style={{ padding: '10px' }}>
                    <span style={{ fontSize: '0.72rem', background: '#0d1e30', padding: '2px 8px', borderRadius: 4, color: '#94a3b8', textTransform: 'uppercase' }}>
                      {v.scenario_type?.replace('_', ' ')}
                    </span>
                  </td>
                  <td style={{ padding: '10px', fontWeight: 700, color: riskColor(v.score) }}>{v.score}</td>
                  <td style={{ padding: '10px' }}>
                    <span className={`badge ${riskClass(v.score)}`}>{riskLabel(v.score)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ─── Driver Risk Profiles ────────────────────────────────────────────────────
  const getDriverRecs = (d) => {
    if (Array.isArray(d.recommendations) && d.recommendations.length > 0) {
      return d.recommendations;
    }
    if (d.recommendation) return [d.recommendation];

    const driverEvents = events.filter(e => e.driver_id === d.driver_id && e.event_type !== 'NORMAL');
    const tips = new Set();
    driverEvents.forEach(ev => {
      const t = (ev.event_type || '').toLowerCase();
      if (t.includes('overspeed')) tips.add('Reduce vehicle speed to stay within posted corridor limits and avoid speed creep.');
      if (t.includes('brak')) tips.add('Increase following distance to at least 3 seconds to prevent panic/harsh braking.');
      if (t.includes('accel')) tips.add('Apply gradual throttle input during launch to improve stability and fuel efficiency.');
      if (t.includes('turn')) tips.add('Decelerate before entering curves and avoid sudden steering inputs.');
    });
    if (tips.size === 0) {
      if (d.safety_score < 40) {
        tips.add('Immediate 1-on-1 safety coaching required. Review recent critical alerts with fleet supervisor.');
        tips.add('Enforce mandatory speed limiter & defensive driving refresher before next dispatch.');
      } else if (d.safety_score < 70) {
        tips.add('Frequent minor infractions detected. Schedule a defensive driving coaching session.');
        tips.add('Monitor highway corridor speed and braking smoothness over next 5 trips.');
      } else if (d.safety_score < 90) {
        tips.add('Good overall driving. Focus on smoother cornering and anticipating signal changes.');
      } else {
        tips.add('Exemplary safe driving conduct. Eligible for fleet safety recognition.');
      }
    }
    return Array.from(tips).slice(0, 3);
  };

  const DriversTab = () => (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: '1.25rem' }}>
        {drivers.map(d => {
          const recs = getDriverRecs(d);
          const eventCount = d.total_events ?? events.filter(e => e.driver_id === d.driver_id && e.event_type !== 'NORMAL').length;
          const priority = d.safety_score < 40 ? { label: 'URGENT COACHING', color: '#ef4444' }
            : d.safety_score < 70 ? { label: 'COACHING ADVISED', color: '#f97316' }
            : d.safety_score < 90 ? { label: 'MONITOR', color: '#f59e0b' }
            : { label: 'EXEMPLARY', color: '#10b981' };
          return (
            <div key={d.driver_id} className="glass-card" style={{ borderTop: `3px solid ${riskColor(d.safety_score)}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>{d.name}</h4>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', fontFamily: 'monospace' }}>{d.driver_id} • {d.trips || 0} trips</span>
                </div>
                <ScoreRing score={Math.round(d.safety_score)} size={80} />
              </div>
              <div style={{ background: '#0a1726', borderRadius: 8, padding: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                  <div>
                    <div style={{ color: '#64748b', fontSize: '0.7rem', fontWeight: 600, marginBottom: 2 }}>RISK LEVEL</div>
                    <span className={`badge ${riskClass(d.safety_score)}`}>{riskLabel(d.safety_score)}</span>
                  </div>
                  <div>
                    <div style={{ color: '#64748b', fontSize: '0.7rem', fontWeight: 600, marginBottom: 2 }}>UNSAFE EVENTS</div>
                    <span style={{ fontWeight: 800, color: eventCount > 5 ? '#ef4444' : '#f8fafc', fontSize: '1rem' }}>{eventCount}</span>
                  </div>
                </div>
              </div>
              <div style={{ borderTop: '1px solid #1e3354', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#00e5ff', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Cpu size={12} color="#00e5ff" /> AI RECOMMENDATIONS
                  </span>
                  <span style={{ fontSize: '0.62rem', fontWeight: 700, color: priority.color, background: `${priority.color}18`, border: `1px solid ${priority.color}44`, padding: '2px 7px', borderRadius: 10 }}>
                    {priority.label}
                  </span>
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {recs.map((tip, idx) => (
                    <li key={idx} style={{ fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.45 }}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ─── Safety Alerts ───────────────────────────────────────────────────────────
  const AlertsTab = () => (
    <div className="glass-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert size={16} color="#ef4444" /> Real-Time Safety Alerts & Interventions
        </h3>
        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{alerts.length} alerts active</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {alerts.map((alt, i) => (
          <div key={i} className="glass-card" style={{
            padding: '1rem',
            borderLeft: `3px solid ${alt.severity === 'CRITICAL' ? '#ef4444' : alt.severity === 'HIGH' ? '#f97316' : '#f59e0b'}`,
            background: '#080f1c'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <ShieldAlert size={20} color={alt.severity === 'CRITICAL' ? '#ef4444' : '#f97316'} style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <strong style={{ color: '#f8fafc', fontSize: '0.88rem' }}>{alt.alert_type}</strong>
                    <span style={{ fontSize: '0.72rem', color: '#00e5ff', fontFamily: 'monospace' }}>{alt.vehicle_id} / {alt.driver_id}</span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.4 }}>{alt.message}</p>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 12 }}>
                <span className={`badge ${severityClass(alt.severity)}`}>{alt.severity}</span>
                <div style={{ fontSize: '0.68rem', color: '#475569', marginTop: 4, fontFamily: 'monospace' }}>{alt.timestamp}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // ─── Fleet Analytics ─────────────────────────────────────────────────────────
  const AnalyticsTab = () => {
    const safe = events.filter(e => e.severity === 'NONE' || e.event_type === 'NORMAL').length;
    const unsafe = events.length - safe;
    const totalE = events.length || 1;
    const eventCounts = {};
    events.forEach(e => { eventCounts[e.event_type] = (eventCounts[e.event_type] || 0) + 1; });
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Safe vs Unsafe */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart2 size={16} color="#3b82f6" /> Safe vs Unsafe Events
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
                <span style={{ color: '#10b981' }}>Safe Events</span>
                <span style={{ color: '#10b981', fontWeight: 700 }}>{safe}</span>
              </div>
              <div style={{ height: 8, background: '#0d1e30', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(safe / totalE) * 100}%`, background: 'linear-gradient(90deg,#10b981,#34d399)', borderRadius: 4, transition: 'width 0.5s' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginTop: 10, marginBottom: 6 }}>
                <span style={{ color: '#ef4444' }}>Unsafe Events</span>
                <span style={{ color: '#ef4444', fontWeight: 700 }}>{unsafe}</span>
              </div>
              <div style={{ height: 8, background: '#0d1e30', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(unsafe / totalE) * 100}%`, background: 'linear-gradient(90deg,#ef4444,#f87171)', borderRadius: 4, transition: 'width 0.5s' }} />
              </div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
            {Object.entries(eventCounts).map(([type, count]) => (
              <div key={type} style={{ background: '#0a1726', borderRadius: 8, padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: type === 'NORMAL' ? '#10b981' : '#f97316' }}>{count}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{type.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Driver Comparison */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={16} color="#8b5cf6" /> Driver-wise Safety Comparison
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {[...drivers].sort((a, b) => b.safety_score - a.safety_score).map(d => (
              <div key={d.driver_id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 5 }}>
                  <div>
                    <span style={{ color: '#f8fafc', fontWeight: 600 }}>{d.name}</span>
                    <span style={{ marginLeft: 8, fontSize: '0.68rem', color: '#64748b' }}>{d.total_events} events</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: riskColor(d.safety_score), fontWeight: 800 }}>{d.safety_score}</span>
                    <span className={`badge ${riskClass(d.safety_score)}`} style={{ fontSize: '0.62rem' }}>{riskLabel(d.safety_score)}</span>
                  </div>
                </div>
                <div style={{ height: 6, background: '#0d1e30', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${d.safety_score}%`, borderRadius: 4, background: scoreBarColor(d.safety_score), transition: 'width 0.5s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem' }}>Risk Distribution</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.75rem' }}>
            {[
              { label: 'LOW RISK',      color: '#10b981', count: drivers.filter(d => d.safety_score >= 90).length },
              { label: 'MEDIUM RISK',   color: '#f59e0b', count: drivers.filter(d => d.safety_score >= 70 && d.safety_score < 90).length },
              { label: 'HIGH RISK',     color: '#f97316', count: drivers.filter(d => d.safety_score >= 40 && d.safety_score < 70).length },
              { label: 'CRITICAL RISK', color: '#ef4444', count: drivers.filter(d => d.safety_score < 40).length },
            ].map(r => (
              <div key={r.label} style={{ background: '#0a1726', borderRadius: 10, padding: '1rem', textAlign: 'center', border: `1px solid ${r.color}22` }}>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: r.color }}>{r.count}</div>
                <div style={{ fontSize: '0.65rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 4 }}>{r.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Accident-Prone Locations */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={16} color="#ef4444" /> Accident-Prone Corridors
          </h3>
          {[
            { loc: 'Silk Board Junction', events: 12, type: 'Overspeeding / Rear-end', risk: 'CRITICAL' },
            { loc: 'Outer Ring Road km 14', events: 8, type: 'Harsh Braking', risk: 'HIGH' },
            { loc: 'Hosur Highway Entry', events: 6, type: 'Sharp Turns', risk: 'HIGH' },
            { loc: 'Electronic City Phase 1', events: 4, type: 'Mixed', risk: 'MEDIUM' },
          ].map((loc, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: i < 3 ? '1px solid #0d1e30' : 'none' }}>
              <div>
                <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.85rem' }}>{loc.loc}</div>
                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{loc.type}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontWeight: 700, color: '#f97316' }}>{loc.events} events</span>
                <span className={`badge ${loc.risk === 'CRITICAL' ? 'badge-critical' : 'badge-high'}`}>{loc.risk}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // ─── Events Log ──────────────────────────────────────────────────────────────
  const EventsTab = () => (
    <div className="glass-card">
      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
        <FileText size={16} color="#3b82f6" /> Driving Events Log (AI Rule-Based Detection)
      </h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #1e3354', color: '#64748b' }}>
            {['Event ID', 'Type', 'Vehicle', 'Driver', 'Severity', 'Detail', 'Time'].map(h => (
              <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((ev, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #0d1e30' }}
              onMouseEnter={e => e.currentTarget.style.background = '#111f36'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <td style={{ padding: '10px', fontFamily: 'monospace', color: '#00e5ff', fontSize: '0.72rem' }}>{ev.event_id}</td>
              <td style={{ padding: '10px', fontWeight: 600, color: ev.event_type === 'NORMAL' ? '#10b981' : '#f97316' }}>{ev.event_type}</td>
              <td style={{ padding: '10px', fontFamily: 'monospace', color: '#94a3b8' }}>{ev.vehicle_id}</td>
              <td style={{ padding: '10px', color: '#94a3b8' }}>{ev.driver_id}</td>
              <td style={{ padding: '10px' }}><span className={`badge ${severityClass(ev.severity)}`}>{ev.severity}</span></td>
              <td style={{ padding: '10px', color: '#94a3b8', fontSize: '0.72rem' }}>
                {ev.speed ? `${ev.speed?.toFixed(0)} km/h` : ev.braking_force ? `${ev.braking_force?.toFixed(1)} m/s²` : ev.steering_angle ? `${ev.steering_angle?.toFixed(0)}°` : '—'}
              </td>
              <td style={{ padding: '10px', color: '#475569', fontFamily: 'monospace', fontSize: '0.72rem' }}>{ev.timestamp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // ─── Scenario Simulator ──────────────────────────────────────────────────────
  const ScenariosTab = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Zap size={16} color="#f59e0b" /> Hackathon Live Scenario Injector
        </h3>
        <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '1.5rem', lineHeight: 1.5 }}>
          Inject real-time telemetry scenarios into the Condense Kafka pipeline. Each event streams through the AI engine, updates the driver risk score, and generates alerts visible in the dashboard.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {[
            { scenario: 'normal',                 icon: '🟢', label: 'Normal Driving',               desc: 'Speed 48 km/h, smooth acceleration, low risk indicators', border: '#10b981', bg: 'rgba(16,185,129,0.08)', color: '#34d399' },
            { scenario: 'overspeeding',           icon: '🟡', label: 'Overspeeding Event',            desc: '108 km/h in 60 zone — triggers OVERSPEEDING alert + score drop', border: '#f59e0b', bg: 'rgba(245,158,11,0.08)', color: '#fbbf24' },
            { scenario: 'harsh_braking',          icon: '🟠', label: 'Harsh Braking',                desc: 'Deceleration 9.1 m/s² — rear-end collision risk detected', border: '#f97316', bg: 'rgba(249,115,22,0.08)', color: '#fb923c' },
            { scenario: 'aggressive_acceleration',icon: '⚡', label: 'Aggressive Acceleration',      desc: '4.8 m/s² burst at Silk Board — triggers HIGH risk event', border: '#a855f7', bg: 'rgba(168,85,247,0.08)', color: '#c084fc' },
            { scenario: 'sharp_turn',             icon: '🔴', label: 'Sharp Turn / Roll-over Risk',   desc: 'Steering 44° at speed — CRITICAL risk flag on Outer Ring Road', border: '#ef4444', bg: 'rgba(239,68,68,0.08)', color: '#f87171' },
          ].map(s => (
            <button key={s.scenario} disabled={isSimulating} onClick={() => triggerScenario(s.scenario)}
              style={{ padding: '12px 14px', borderRadius: 8, border: `1px solid ${s.border}`, background: s.bg, color: s.color, fontWeight: 600, cursor: isSimulating ? 'not-allowed' : 'pointer', textAlign: 'left', opacity: isSimulating ? 0.6 : 1, transition: 'all 0.15s' }}>
              <div style={{ marginBottom: 2 }}>{s.icon} {s.label}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 400 }}>{s.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={16} color="#00e5ff" /> Pipeline Event Log
        </h3>
        <div style={{ background: '#060d18', borderRadius: 8, padding: '1rem', fontFamily: 'monospace', fontSize: '0.78rem', minHeight: 220, color: '#94a3b8' }}>
          {isSimulating && (
            <div style={{ color: '#f59e0b', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Streaming event to Condense broker...
            </div>
          )}
          {simLog.length === 0 ? (
            <span style={{ color: '#1e3354' }}>Awaiting scenario trigger...</span>
          ) : (
            simLog.map((l, i) => <div key={i} style={{ marginBottom: 6, color: i === 0 ? '#00e5ff' : '#475569' }}>{l}</div>)
          )}
        </div>

        <div style={{ marginTop: '1.25rem', background: '#080f1c', borderRadius: 8, padding: '1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.07em', marginBottom: '0.75rem' }}>PIPELINE STATUS</div>
          {[
            { label: 'Vehicle Telemetry Simulator', status: true },
            { label: 'Condense Kafka Producer', status: backendOnline },
            { label: 'AI Behaviour Engine', status: true },
            { label: 'Risk Score Calculator', status: true },
            { label: 'FastAPI Backend', status: backendOnline },
            { label: 'SQLite / PostgreSQL DB', status: backendOnline },
          ].map(s => (
            <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', fontSize: '0.78rem' }}>
              <span style={{ color: '#94a3b8' }}>{s.label}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: s.status ? '#10b981' : '#ef4444', fontWeight: 600 }}>
                {s.status ? <CheckCircle size={12} /> : <XCircle size={12} />}
                {s.status ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ─── Settings ────────────────────────────────────────────────────────────────
  const SettingsTab = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Wifi size={16} color="#00e5ff" /> Condense / Kafka Connection
        </h3>
        {[
          { label: 'Streaming Mode', value: systemStatus?.condense_mode?.toUpperCase() || 'MOCK', color: '#00e5ff' },
          { label: 'Bootstrap Server', value: '20.219.168.118:9093', color: '#94a3b8' },
          { label: 'Team Prefix', value: 'quantumx', color: '#94a3b8' },
          { label: 'Security Protocol', value: 'SASL_PLAINTEXT / SCRAM-SHA-512', color: '#94a3b8' },
          { label: 'Topic: Telemetry', value: 'quantumx.vehicle_telemetry', color: '#10b981' },
          { label: 'Topic: Driver Events', value: 'quantumx.driver_events', color: '#10b981' },
          { label: 'Topic: Safety Alerts', value: 'quantumx.safety_alerts', color: '#10b981' },
          { label: 'Topic: Risk Scores', value: 'quantumx.driver_risk_scores', color: '#10b981' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #0d1e30', fontSize: '0.8rem' }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>{r.label}</span>
            <span style={{ color: r.color, fontFamily: 'monospace', fontSize: '0.78rem' }}>{r.value}</span>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Cpu size={16} color="#8b5cf6" /> AI Engine Thresholds
        </h3>
        {[
          { label: 'Overspeed Threshold', value: '+10% above speed limit' },
          { label: 'Harsh Braking', value: '< -4.5 m/s² deceleration' },
          { label: 'Aggressive Acceleration', value: '> 3.8 m/s²' },
          { label: 'Sharp Turn', value: '> 35° steering angle' },
          { label: 'Score: LOW RISK', value: '90–100' },
          { label: 'Score: MEDIUM RISK', value: '70–89' },
          { label: 'Score: HIGH RISK', value: '40–69' },
          { label: 'Score: CRITICAL RISK', value: '0–39' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #0d1e30', fontSize: '0.8rem' }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>{r.label}</span>
            <span style={{ color: '#f8fafc', fontFamily: 'monospace', fontSize: '0.78rem' }}>{r.value}</span>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Database size={16} color="#10b981" /> System Status
        </h3>
        {[
          { label: 'Backend API', value: backendOnline ? 'ONLINE — http://localhost:8000' : 'OFFLINE', color: backendOnline ? '#10b981' : '#ef4444' },
          { label: 'Database', value: backendOnline ? 'SQLite (auto-fallback)' : 'Disconnected', color: backendOnline ? '#10b981' : '#ef4444' },
          { label: 'Frontend', value: 'React 18 + Vite — http://localhost:3000', color: '#10b981' },
          { label: 'Dashboard Auto-Refresh', value: 'Every 4 seconds', color: '#94a3b8' },
          { label: 'Last Refresh', value: lastRefresh.toLocaleTimeString(), color: '#94a3b8' },
          { label: 'App Version', value: 'DrivRaksh AI v1.0.0', color: '#64748b' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #0d1e30', fontSize: '0.8rem' }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>{r.label}</span>
            <span style={{ color: r.color, fontFamily: 'monospace', fontSize: '0.78rem' }}>{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const TAB_CONTENT = {
    overview:   OverviewTab(),
    live:       LiveTab(),
    drivers:    DriversTab(),
    alerts:     AlertsTab(),
    analytics:  AnalyticsTab(),
    events:     EventsTab(),
    scenarios:  ScenariosTab(),
    settings:   SettingsTab(),
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#070d18' }}>
      {/* ── Sidebar ── */}
      <aside style={{ width: 250, background: '#0c1626', borderRight: '1px solid #1a2a44', padding: '1.25rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flexShrink: 0 }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0.5rem 0 1.25rem 0.25rem', borderBottom: '1px solid #1a2a44', marginBottom: '0.75rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg,#00e5ff,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 }}>🛡️</div>
          <div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>DrivRaksh <span style={{ color: '#00e5ff' }}>AI</span></div>
            <div style={{ fontSize: '0.62rem', color: '#475569' }}>Predict · Prevent · Protect</div>
          </div>
        </div>

        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button key={id} onClick={() => setActiveTab(id)} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 12px', borderRadius: 8, border: 'none',
              background: active ? 'rgba(0,229,255,0.1)' : 'transparent',
              color: active ? '#00e5ff' : '#64748b',
              fontWeight: active ? 700 : 500, fontSize: '0.82rem',
              cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
              borderLeft: active ? '2px solid #00e5ff' : '2px solid transparent',
            }}>
              <Icon size={15} />
              {label}
              {id === 'alerts' && alerts.length > 0 && (
                <span style={{ marginLeft: 'auto', background: '#ef4444', color: '#fff', borderRadius: 10, fontSize: '0.65rem', padding: '1px 6px', fontWeight: 700 }}>{alerts.length}</span>
              )}
            </button>
          );
        })}

        {/* Stream Status */}
        <div style={{ marginTop: 'auto', padding: '0.75rem', borderRadius: 8, background: '#070d18', border: '1px solid #1a2a44' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: backendOnline ? '#10b981' : '#ef4444', boxShadow: `0 0 8px ${backendOnline ? '#10b981' : '#ef4444'}` }} />
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f1f5f9' }}>
              {backendOnline ? 'Backend Connected' : 'Demo Mode (Offline)'}
            </span>
          </div>
          <div style={{ fontSize: '0.65rem', color: '#475569' }}>
            Condense: {systemStatus?.condense_mode?.toUpperCase() || 'CONDENSE'} mode
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={{ flex: 1, padding: '1.75rem 2rem', overflowY: 'auto' }}>
        {/* Top bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em', marginBottom: 4 }}>
              {NAV_ITEMS.find(n => n.id === activeTab)?.label}
            </h1>
            <p style={{ fontSize: '0.8rem', color: '#64748b' }}>
              DrivRaksh AI — Intelligent Driver Behaviour & Road Safety Platform
              <span style={{ marginLeft: 12, color: '#475569' }}>⟳ Refreshed {lastRefresh.toLocaleTimeString()}</span>
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={fetchData} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: '#132238', border: '1px solid #1e3354', borderRadius: 8, color: '#00e5ff', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
              <RefreshCw size={14} /> Refresh
            </button>
            {!backendOnline && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, color: '#f87171', fontSize: '0.75rem', fontWeight: 600 }}>
                ⚠️ Demo Data — Start backend for live data
              </span>
            )}
          </div>
        </div>

        {TAB_CONTENT[activeTab]}
      </main>

      <AiAssistantBot
        apiBase={API_BASE}
        backendOnline={backendOnline}
        overview={overview}
        vehicles={vehicles}
        drivers={drivers}
        alerts={alerts}
        events={events}
        systemStatus={systemStatus}
        onNavigate={(tab, vehicleId) => {
          if (tab) setActiveTab(tab);
          if (vehicleId) setSelectedVehicleId(vehicleId);
        }}
      />
    </div>
  );
}
