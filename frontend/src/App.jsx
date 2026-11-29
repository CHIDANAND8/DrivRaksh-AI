import React, { useState, useEffect, useCallback } from 'react';
import InteractiveMap from './components/InteractiveMap';
import AiAssistantBot from './components/AiAssistantBot';
import TelemetrySignalsChart from './components/TelemetrySignalsChart';
import {
  ShieldAlert, Activity, Car, Users, AlertTriangle, RefreshCw,
  Radio, MapPin, Zap, Gauge, BarChart2, FileText, Settings,
  TrendingUp, TrendingDown, Clock, CheckCircle, XCircle,
  Navigation, Cpu, Database, Wifi, Eye, ChevronRight,
  Play, Pause, RotateCcw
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
  if (score >= 70) return '#34d399';
  if (score >= 40) return '#10b981';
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
  if (score >= 60) return 'linear-gradient(90deg, #34d399, #fbbf24)';
  if (score >= 40) return 'linear-gradient(90deg, #10b981, #fb923c)';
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
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#133126" strokeWidth={8} />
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
  const [simVehicleId, setSimVehicleId] = useState('');
  const [simSentCount, setSimSentCount] = useState(0);
  const [lastSimPayload, setLastSimPayload] = useState(null);
  const [customSim, setCustomSim] = useState({
    speed: 92, speed_limit: 60, acceleration: 2.1, braking_force: 2.5, steering_angle: 12,
  });
  const [lastRefresh, setLastRefresh]   = useState(new Date());
  const [selectedVehicleId, setSelectedVehicleId] = useState('VH-101');
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replayTick, setReplayTick]       = useState(0);
  const [replaySpeed, setReplaySpeed]     = useState(1);
  const [trails, setTrails]               = useState({});
  const [signalHistory, setSignalHistory] = useState({});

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

  // Record GPS trails & telemetry signals whenever vehicles update
  useEffect(() => {
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTrails(prev => {
      const next = { ...prev };
      vehicles.forEach(v => {
        if (typeof v.latitude === 'number' && typeof v.longitude === 'number') {
          const arr = next[v.vehicle_id] ? [...next[v.vehicle_id]] : [];
          const last = arr[arr.length - 1];
          if (!last || last[0] !== v.latitude || last[1] !== v.longitude) {
            arr.push([v.latitude, v.longitude]);
            next[v.vehicle_id] = arr.slice(-30);
          }
        }
      });
      return next;
    });
    setSignalHistory(prev => {
      const next = { ...prev };
      vehicles.forEach(v => {
        const arr = next[v.vehicle_id] ? [...next[v.vehicle_id]] : [];
        arr.push({
          time: timeLabel,
          score: v.score ?? 85,
          speed: v.speed ?? 45,
          speed_limit: v.speed_limit ?? 60,
          braking_force: v.braking_force ?? 1.0,
          acceleration: v.acceleration ?? 0.5,
        });
        next[v.vehicle_id] = arr.slice(-40);
      });
      return next;
    });
  }, [vehicles]);

  // Smooth Replay / Motion Simulator loop
  useEffect(() => {
    if (!replayPlaying) return;
    const ms = Math.max(250, Math.round(1000 / replaySpeed));
    const timer = setInterval(() => {
      setReplayTick(t => (t + 1) % 120);
      setVehicles(prev => prev.map((v, idx) => {
        const angle = (Date.now() / 4000) + idx * 1.3;
        const dLat = Math.sin(angle) * 0.0012;
        const dLon = Math.cos(angle) * 0.0014;
        const speedDelta = (Math.sin(angle * 2) * 6);
        const nextSpeed = Math.max(18, Math.min(115, (v.speed || 48) + speedDelta * 0.25));
        const overspeed = nextSpeed > (v.speed_limit || 60);
        return {
          ...v,
          latitude: Number(((v.latitude || 12.95) + dLat).toFixed(5)),
          longitude: Number(((v.longitude || 77.62) + dLon).toFixed(5)),
          speed: Number(nextSpeed.toFixed(1)),
          acceleration: Number((Math.sin(angle * 1.7) * 2.4).toFixed(2)),
          braking_force: Number((overspeed ? 5.2 + Math.abs(Math.cos(angle)) * 2.1 : 0.8 + Math.abs(Math.cos(angle)) * 1.4).toFixed(2)),
        };
      }));
    }, ms);
    return () => clearInterval(timer);
  }, [replayPlaying, replaySpeed]);

  const triggerScenario = async (scenario, customOverrides = null) => {
    setIsSimulating(true);
    const targetVeh = vehicles.find(v => v.vehicle_id === simVehicleId) || vehicles[0] || DEFAULT_VEHICLES[0];
    const speeds = { normal: 48, overspeeding: 108, harsh_braking: 30, aggressive_acceleration: 55, sharp_turn: 50 };
    const brakes = { normal: 1.2, overspeeding: 1.5, harsh_braking: 9.1, aggressive_acceleration: 1.0, sharp_turn: 2.5 };
    const accels = { normal: 0.5, overspeeding: 2.0, harsh_braking: -6.5, aggressive_acceleration: 4.8, sharp_turn: 1.2 };
    const angles = { normal: 3,   overspeeding: 4,   harsh_braking: 5,   aggressive_acceleration: 4, sharp_turn: 44 };
    const payload = {
      event_id: `sim-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      driver_id: targetVeh.driver_id || 'DRV-105',
      vehicle_id: targetVeh.vehicle_id || 'VH-105',
      timestamp: new Date().toISOString(),
      speed: customOverrides?.speed ?? speeds[scenario] ?? 48,
      speed_limit: customOverrides?.speed_limit ?? 60,
      acceleration: customOverrides?.acceleration ?? accels[scenario] ?? 0.5,
      braking_force: customOverrides?.braking_force ?? brakes[scenario] ?? 1.2,
      steering_angle: customOverrides?.steering_angle ?? angles[scenario] ?? 3,
      latitude: (targetVeh.latitude || 12.9716) + (Math.random() - 0.5) * 0.015,
      longitude: (targetVeh.longitude || 77.5946) + (Math.random() - 0.5) * 0.015,
      scenario_type: scenario,
    };
    setLastSimPayload(payload);
    setSimSentCount(c => c + 1);
    setVehicles(prev => prev.map(v => v.vehicle_id === payload.vehicle_id ? {
      ...v,
      speed: payload.speed,
      speed_limit: payload.speed_limit,
      acceleration: payload.acceleration,
      braking_force: payload.braking_force,
      steering_angle: payload.steering_angle,
      latitude: payload.latitude,
      longitude: payload.longitude,
      scenario_type: payload.scenario_type,
    } : v));
    try {
      const r = await fetch(`${API_BASE}/telemetry`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const label = scenario.replace('_', ' ').toUpperCase();
      const status = r.ok ? '✅ Sent to Condense pipeline' : '⚠️ Simulated locally (backend offline)';
      setSimLog(prev => [`${new Date().toLocaleTimeString()} — [${payload.vehicle_id}] ${label}: ${status}`, ...prev.slice(0, 11)]);
      await fetchData();
    } catch {
      setSimLog(prev => [`${new Date().toLocaleTimeString()} — [${payload.vehicle_id}] ${scenario.toUpperCase()}: ⚠️ Local simulation only`, ...prev.slice(0, 11)]);
    } finally {
      setIsSimulating(false);
    }
  };

  // ─── Overview ───────────────────────────────────────────────────────────────
  const OverviewTab = () => (
    <div>
      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <KpiCard title="Active Vehicles" value={overview.total_vehicles} icon={Car}         color="#10b981" sub="100% telemetry online" />
        <KpiCard title="Active Drivers"  value={overview.active_drivers} icon={Users}        color="#10b981" sub="Monitored this session" />
        <KpiCard title="Total Trips"     value={overview.total_trips}    icon={Navigation}   color="#10b981" sub="Completed trips" />
        <KpiCard title="Avg Fleet Score" value={overview.average_safety_score?.toFixed(1)} unit="/100" icon={Gauge} color={riskColor(overview.average_safety_score || 76)} sub={riskLabel(overview.average_safety_score || 76)} />
        <KpiCard title="High-Risk"       value={overview.high_risk_drivers} icon={AlertTriangle} color="#10b981" sub="Requires coaching" pulse />
        <KpiCard title="Critical Alerts" value={overview.critical_alerts}   icon={ShieldAlert}   color="#ef4444" sub="Live interventions"  pulse />
      </div>

      {/* Fleet Status Table + Score Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div className="glass-card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={16} color="#10b981" /> Live Fleet Status
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #133126', color: '#64748b' }}>
                  {['Vehicle', 'Driver', 'Speed / Limit', 'Scenario', 'Score', 'Risk'].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.vehicle_id} style={{ borderBottom: '1px solid #111a14', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#111f36'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '10px', fontWeight: 700, color: '#10b981', fontFamily: 'monospace' }}>{v.vehicle_id}</td>
                    <td style={{ padding: '10px', color: '#f8fafc' }}>{v.driver_id}</td>
                    <td style={{ padding: '10px', color: v.speed > v.speed_limit ? '#f87171' : '#94a3b8', fontWeight: v.speed > v.speed_limit ? 700 : 400 }}>
                      {v.speed?.toFixed(0)} <span style={{ color: '#475569' }}>/ {v.speed_limit} km/h</span>
                    </td>
                    <td style={{ padding: '10px' }}>
                      <span style={{ fontSize: '0.72rem', background: '#111a14', padding: '2px 8px', borderRadius: 4, color: '#94a3b8', textTransform: 'uppercase' }}>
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
                <div style={{ height: 6, background: '#111a14', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${d.safety_score}%`, borderRadius: 4, background: scoreBarColor(d.safety_score), transition: 'width 0.5s ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ─── Live Monitoring — Map + Playback Bar + Signals Chart ──────────────────
  const LiveTab = () => {
    const activeVehicle = vehicles.find(v => v.vehicle_id === selectedVehicleId) || vehicles[0];
    return (
      <div className="tab-fade" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

        {/* ── Smooth Replay / Live Stream Control Bar ── */}
        <div className="glass-card" style={{ padding: '0.85rem 1.15rem', display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: replayPlaying ? '#10b981' : (backendOnline ? '#10b981' : '#34d399'),
              boxShadow: `0 0 8px ${replayPlaying ? '#10b981' : '#10b981'}`
            }} />
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#f8fafc' }}>
              {replayPlaying ? 'Smooth Stream Simulation' : (backendOnline ? 'Live Condense Stream' : 'Demo Snapshot')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={() => setReplayPlaying(p => !p)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                padding: '5px 12px', borderRadius: 8, border: '1px solid #10b981',
                background: replayPlaying ? 'rgba(168,85,247,0.2)' : 'rgba(0,229,255,0.12)',
                color: '#10b981', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
              }}
            >
              {replayPlaying ? <Pause size={13} /> : <Play size={13} />}
              {replayPlaying ? 'Pause' : 'Play Live Motion'}
            </button>
            <button
              onClick={() => { setReplayPlaying(false); setReplayTick(0); setTrails({}); fetchData(); }}
              title="Reset & Refresh"
              style={{
                padding: '5px 9px', borderRadius: 8, border: '1px solid #133126',
                background: '#081222', color: '#94a3b8', cursor: 'pointer', display: 'inline-flex', alignItems: 'center',
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          <input
            type="range"
            min={0}
            max={119}
            value={replayTick}
            onChange={e => setReplayTick(Number(e.target.value))}
            style={{ flex: 1, minWidth: 120, accentColor: '#10b981', cursor: 'pointer' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.7rem', color: '#64748b', fontFamily: 'monospace' }}>
              {String(Math.floor(replayTick / 60)).padStart(2, '0')}:{String(replayTick % 60).padStart(2, '0')} / 02:00
            </span>
            <select
              value={replaySpeed}
              onChange={e => setReplaySpeed(Number(e.target.value))}
              style={{
                background: '#081222', border: '1px solid #133126', borderRadius: 6,
                color: '#f8fafc', fontSize: '0.72rem', fontWeight: 700, padding: '4px 8px', cursor: 'pointer',
              }}
            >
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
            </select>
          </div>
        </div>

        {/* ── Live KPI Strip ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(170px,1fr))', gap: '1rem' }}>
          <KpiCard title="Vehicles Online" value={vehicles.length} icon={Car} color="#10b981" sub="Real-time telemetry active" pulse />
          <KpiCard title="Avg Speed" value={(vehicles.reduce((s,v) => s + (v.speed||0), 0) / (vehicles.length||1)).toFixed(0)} unit=" km/h" icon={Gauge} color="#10b981" sub="Fleet average this moment" />
          <KpiCard title="Overspeeding" value={vehicles.filter(v => v.speed > v.speed_limit).length} icon={AlertTriangle} color="#10b981" sub="Vehicles above speed limit" pulse />
          <KpiCard title="Critical Risk" value={vehicles.filter(v => v.score < 40).length} icon={ShieldAlert} color="#ef4444" sub="Immediate attention needed" pulse />
        </div>

        {/* ── Map + Vehicle Sidebar ── */}
        <div className="live-grid">

          {/* Interactive Map */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid #133126', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="#10b981" /> Geospatial Fleet Monitor
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>● {activeVehicle?.vehicle_id || 'Fleet'}</span>
            </div>
            <InteractiveMap
              vehicles={vehicles}
              selectedVehicleId={activeVehicle?.vehicle_id}
              trails={trails}
              onSelectVehicle={id => setSelectedVehicleId(id)}
              onResetSelection={() => setSelectedVehicleId(null)}
              height={460}
            />
          </div>

          {/* Vehicle Cards — click to fly to location on map */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: 530, overflowY: 'auto', paddingRight: 4 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 2 }}>
              Fleet Status ({vehicles.length}) — Click to track
            </div>
            {vehicles.map(v => {
              const isSelected = activeVehicle?.vehicle_id === v.vehicle_id;
              return (
                <div key={v.vehicle_id} className="glass-card"
                  onClick={() => setSelectedVehicleId(v.vehicle_id)}
                  style={{
                    padding: '0.9rem', cursor: 'pointer',
                    borderLeft: `3px solid ${riskColor(v.score)}`,
                    outline: isSelected ? `2px solid ${riskColor(v.score)}` : 'none',
                    outlineOffset: -1,
                    background: isSelected ? 'rgba(0,229,255,0.06)' : undefined,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Car size={15} color="#10b981" />
                      <span style={{ fontWeight: 800, color: '#10b981', fontFamily: 'monospace', fontSize: '0.9rem' }}>{v.vehicle_id}</span>
                    </div>
                    <span className={`badge ${riskClass(v.score)}`} style={{ fontSize: '0.62rem' }}>{riskLabel(v.score)}</span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 10px' }}>
                    <span>Driver: <strong style={{ color: '#f8fafc' }}>{v.driver_id}</strong></span>
                    <span style={{ color: v.speed > v.speed_limit ? '#f87171' : '#94a3b8' }}>
                      {v.speed?.toFixed(0)} <span style={{ color: '#475569' }}>/ {v.speed_limit} km/h</span>
                    </span>
                    <span>Score: <strong style={{ color: riskColor(v.score) }}>{v.score}</strong></span>
                    <span>Mode: <strong style={{ color: '#f8fafc', textTransform: 'capitalize' }}>{v.scenario_type?.replace('_', ' ')}</strong></span>
                  </div>
                  <div style={{ marginTop: 8, padding: '5px 8px', background: '#060d18', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.68rem', color: '#475569' }}>
                    <MapPin size={11} color={isSelected ? '#10b981' : '#475569'} />
                    <span style={{ fontFamily: 'monospace' }}>{v.latitude?.toFixed(4)}°N, {v.longitude?.toFixed(4)}°E</span>
                    <span style={{ marginLeft: 'auto', color: isSelected ? '#10b981' : '#10b981', fontWeight: 600, fontSize: '0.62rem' }}>
                      {isSelected ? '◎ TRACKING' : '● LIVE'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Interactive Telemetry Signals Chart for Selected Vehicle ── */}
        {activeVehicle && (
          <TelemetrySignalsChart
            history={signalHistory[activeVehicle.vehicle_id] || []}
            vehicle={activeVehicle}
          />
        )}

      {/* ── Full Telemetry Data Table ── */}
      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={16} color="#10b981" /> Real-Time Vehicle Telemetry Stream
          <span style={{ marginLeft: 'auto', fontSize: '0.68rem', color: '#10b981', fontWeight: 600 }}>● STREAMING</span>
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #133126', color: '#64748b' }}>
                {['Vehicle', 'Driver', 'Speed / Limit', 'Accel', 'Braking', 'Steering', 'GPS Lat', 'GPS Lon', 'Scenario', 'Score', 'Risk'].map(h => (
                  <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {vehicles.map(v => (
                <tr key={v.vehicle_id}
                  onClick={() => setSelectedVehicleId(v.vehicle_id)}
                  style={{ borderBottom: '1px solid #111a14', transition: 'background 0.15s', cursor: 'pointer',
                    background: selectedVehicleId === v.vehicle_id ? 'rgba(0,229,255,0.07)' : 'transparent' }}
                  onMouseEnter={e => e.currentTarget.style.background = selectedVehicleId === v.vehicle_id ? 'rgba(0,229,255,0.1)' : '#111f36'}
                  onMouseLeave={e => e.currentTarget.style.background = selectedVehicleId === v.vehicle_id ? 'rgba(0,229,255,0.07)' : 'transparent'}>
                  <td style={{ padding: '10px', fontWeight: 700, color: '#10b981', fontFamily: 'monospace' }}>{v.vehicle_id}</td>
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
                    <span style={{ fontSize: '0.72rem', background: '#111a14', padding: '2px 8px', borderRadius: 4, color: '#94a3b8', textTransform: 'uppercase' }}>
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
  };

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
            : d.safety_score < 70 ? { label: 'COACHING ADVISED', color: '#10b981' }
            : d.safety_score < 90 ? { label: 'MONITOR', color: '#34d399' }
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
              <div style={{ borderTop: '1px solid #133126', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#10b981', letterSpacing: '0.07em', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Cpu size={12} color="#10b981" /> AI RECOMMENDATIONS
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
            borderLeft: `3px solid ${alt.severity === 'CRITICAL' ? '#ef4444' : alt.severity === 'HIGH' ? '#10b981' : '#34d399'}`,
            background: '#080f1c'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <ShieldAlert size={20} color={alt.severity === 'CRITICAL' ? '#ef4444' : '#10b981'} style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <strong style={{ color: '#f8fafc', fontSize: '0.88rem' }}>{alt.alert_type}</strong>
                    <span style={{ fontSize: '0.72rem', color: '#10b981', fontFamily: 'monospace' }}>{alt.vehicle_id} / {alt.driver_id}</span>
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
    const safePct = Math.round((safe / totalE) * 100);
    const avgFleetScore = drivers.length
      ? (drivers.reduce((s, d) => s + (d.safety_score ?? 85), 0) / drivers.length)
      : (overview.average_safety_score || 76.4);
    const overspeedCount = vehicles.filter(v => (v.speed ?? 0) > (v.speed_limit ?? 60)).length;

    const eventCounts = {};
    events.forEach(e => {
      const k = (e.event_type || 'UNKNOWN').toUpperCase();
      eventCounts[k] = (eventCounts[k] || 0) + 1;
    });

    const riskTiers = [
      { label: 'LOW RISK',      color: '#10b981', count: drivers.filter(d => d.safety_score >= 90).length },
      { label: 'MEDIUM RISK',   color: '#34d399', count: drivers.filter(d => d.safety_score >= 70 && d.safety_score < 90).length },
      { label: 'HIGH RISK',     color: '#10b981', count: drivers.filter(d => d.safety_score >= 40 && d.safety_score < 70).length },
      { label: 'CRITICAL RISK', color: '#ef4444', count: drivers.filter(d => d.safety_score < 40).length },
    ];
    const totalDrivers = drivers.length || 1;

    // SVG Donut segments for Risk Tiers
    const R = 52;
    const CIRC = 2 * Math.PI * R;
    let cumPct = 0;
    const donutSegments = riskTiers.map(t => {
      const pct = t.count / totalDrivers;
      const seg = { ...t, dash: pct * CIRC, offset: -cumPct * CIRC };
      cumPct += pct;
      return seg;
    });

    return (
      <div className="tab-fade" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Executive Analytics Summary Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '1rem' }}>
          <KpiCard title="Fleet Safety Index" value={avgFleetScore.toFixed(1)} unit="/100" icon={Gauge} color={riskColor(avgFleetScore)} sub={riskLabel(avgFleetScore)} />
          <KpiCard title="Safe Compliance" value={safePct} unit="%" icon={CheckCircle} color="#10b981" sub={`${safe} safe of ${events.length} events`} />
          <KpiCard title="Speed Violations" value={overspeedCount} icon={AlertTriangle} color="#10b981" sub="Vehicles currently over limit" pulse={overspeedCount > 0} />
          <KpiCard title="Active Alerts" value={alerts.length} icon={ShieldAlert} color="#ef4444" sub="Real-time interventions" pulse={alerts.length > 0} />
        </div>

        {/* Row 1: Speed vs Limit Chart + Risk Distribution Donut */}
        <div className="two-col-grid">
          {/* Vehicle Speed vs Speed Limit Bar Chart */}
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart2 size={16} color="#10b981" /> Live Speed vs. Speed Limit
              </h3>
              <span style={{ fontSize: '0.68rem', color: '#64748b' }}>Red = Overspeeding</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {vehicles.map(v => {
                const spd = v.speed ?? 0;
                const lim = v.speed_limit ?? 60;
                const maxScale = Math.max(120, spd + 10);
                const over = spd > lim;
                return (
                  <div key={v.vehicle_id}
                    onClick={() => { setSelectedVehicleId(v.vehicle_id); setActiveTab('live'); }}
                    style={{ cursor: 'pointer' }}
                    title="Click to locate on Live Map">
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#10b981' }}>
                        {v.vehicle_id} <span style={{ color: '#64748b', fontWeight: 500 }}>({v.driver_id})</span>
                      </span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: over ? '#f87171' : '#34d399' }}>
                        {spd.toFixed(1)} <span style={{ color: '#64748b', fontWeight: 400 }}>/ {lim} km/h</span>
                      </span>
                    </div>
                    <div style={{ position: 'relative', height: 10, background: '#081222', borderRadius: 5, overflow: 'hidden', border: '1px solid #16253d' }}>
                      <div style={{
                        height: '100%',
                        width: `${Math.min(100, (spd / maxScale) * 100)}%`,
                        background: over ? 'linear-gradient(90deg,#10b981,#ef4444)' : 'linear-gradient(90deg,#10b981,#10b981)',
                        borderRadius: 5, transition: 'width 0.4s ease',
                      }} />
                      {/* Speed Limit Marker */}
                      <div style={{
                        position: 'absolute', top: 0, bottom: 0,
                        left: `${Math.min(98, (lim / maxScale) * 100)}%`,
                        width: 2, background: '#fbbf24',
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Risk Distribution Donut + Safe vs Unsafe */}
          <div className="glass-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={16} color="#10b981" /> Fleet Risk &amp; Event Breakdown
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <svg width="136" height="136" viewBox="0 0 136 136" style={{ flexShrink: 0 }}>
                <circle cx="68" cy="68" r={R} fill="none" stroke="#111a14" strokeWidth="14" />
                {donutSegments.map(seg => seg.count > 0 && (
                  <circle
                    key={seg.label}
                    cx="68" cy="68" r={R} fill="none"
                    stroke={seg.color} strokeWidth="14"
                    strokeDasharray={`${seg.dash} ${CIRC}`}
                    strokeDashoffset={seg.offset}
                    transform="rotate(-90 68 68)"
                  />
                ))}
                <text x="68" y="64" textAnchor="middle" fontSize="20" fontWeight="800" fill="#f8fafc">{drivers.length}</text>
                <text x="68" y="81" textAnchor="middle" fontSize="10" fill="#64748b">DRIVERS</text>
              </svg>

              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', minWidth: 180 }}>
                {riskTiers.map(r => (
                  <div key={r.label} style={{ background: '#081222', borderRadius: 8, padding: '0.6rem 0.75rem', border: `1px solid ${r.color}33` }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: r.color }}>{r.count}</div>
                    <div style={{ fontSize: '0.62rem', color: '#94a3b8', fontWeight: 700 }}>{r.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Event Type Breakdown Chips */}
            <div style={{ borderTop: '1px solid #133126', paddingTop: '0.85rem', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Object.entries(eventCounts).map(([type, count]) => (
                <div key={type} style={{ background: '#081222', border: '1px solid #133126', borderRadius: 8, padding: '6px 10px', fontSize: '0.72rem' }}>
                  <span style={{ color: type === 'NORMAL' ? '#10b981' : '#10b981', fontWeight: 800, marginRight: 6 }}>{count}</span>
                  <span style={{ color: '#94a3b8' }}>{type.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Driver Safety Leaderboard + Accident-Prone Corridors */}
        <div className="two-col-grid">
          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={16} color="#10b981" /> Driver Safety Leaderboard
              </h3>
              <button onClick={() => setActiveTab('drivers')} style={{ background: 'transparent', border: 'none', color: '#10b981', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                View AI Coaching →
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {[...drivers].sort((a, b) => b.safety_score - a.safety_score).map(d => (
                <div key={d.driver_id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                    <div>
                      <span style={{ color: '#f8fafc', fontWeight: 600 }}>{d.name}</span>
                      <span style={{ marginLeft: 8, fontSize: '0.68rem', color: '#64748b', fontFamily: 'monospace' }}>{d.driver_id}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: riskColor(d.safety_score), fontWeight: 800 }}>{Math.round(d.safety_score)}</span>
                      <span className={`badge ${riskClass(d.safety_score)}`} style={{ fontSize: '0.6rem' }}>{riskLabel(d.safety_score)}</span>
                    </div>
                  </div>
                  <div style={{ height: 6, background: '#111a14', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${d.safety_score}%`, borderRadius: 4, background: scoreBarColor(d.safety_score), transition: 'width 0.5s ease' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={16} color="#ef4444" /> Accident-Prone Corridors
              </h3>
              <button onClick={() => setActiveTab('live')} style={{ background: 'transparent', border: 'none', color: '#10b981', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                Open Live Map →
              </button>
            </div>
            {[
              { loc: 'Silk Board Junction', events: 12 + unsafe, type: 'Overspeeding / Rear-end', risk: 'CRITICAL' },
              { loc: 'Outer Ring Road km 14', events: 8, type: 'Harsh Braking', risk: 'HIGH' },
              { loc: 'Hosur Highway Entry', events: 6, type: 'Sharp Turns', risk: 'HIGH' },
              { loc: 'Electronic City Phase 1', events: 4, type: 'Mixed Infractions', risk: 'MEDIUM' },
            ].map((loc, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: i < 3 ? '1px solid #111a14' : 'none' }}>
                <div>
                  <div style={{ fontWeight: 600, color: '#f8fafc', fontSize: '0.85rem' }}>{loc.loc}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{loc.type}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: 700, color: '#10b981', fontFamily: 'monospace' }}>{loc.events} events</span>
                  <span className={`badge ${loc.risk === 'CRITICAL' ? 'badge-critical' : loc.risk === 'HIGH' ? 'badge-high' : 'badge-medium'}`}>{loc.risk}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ─── Events Log ──────────────────────────────────────────────────────────────
  const EventsTab = () => (
    <div className="glass-card">
      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
        <FileText size={16} color="#10b981" /> Driving Events Log (AI Rule-Based Detection)
      </h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #133126', color: '#64748b' }}>
            {['Event ID', 'Type', 'Vehicle', 'Driver', 'Severity', 'Detail', 'Time'].map(h => (
              <th key={h} style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((ev, i) => (
            <tr key={i} style={{ borderBottom: '1px solid #111a14' }}
              onMouseEnter={e => e.currentTarget.style.background = '#111f36'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <td style={{ padding: '10px', fontFamily: 'monospace', color: '#10b981', fontSize: '0.72rem' }}>{ev.event_id}</td>
              <td style={{ padding: '10px', fontWeight: 600, color: ev.event_type === 'NORMAL' ? '#10b981' : '#10b981' }}>{ev.event_type}</td>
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
  const ScenariosTab = () => {
    const targetVeh = vehicles.find(v => v.vehicle_id === simVehicleId) || vehicles[0] || DEFAULT_VEHICLES[0];
    const detectedFlags = [];
    if (customSim.speed > customSim.speed_limit * 1.1) detectedFlags.push('OVERSPEEDING');
    if (customSim.braking_force > 4.5 || customSim.acceleration < -4.5) detectedFlags.push('HARSH BRAKING');
    if (customSim.acceleration > 3.8) detectedFlags.push('AGGRESSIVE ACCEL');
    if (Math.abs(customSim.steering_angle) > 35) detectedFlags.push('SHARP TURN');
    const customScenarioType = detectedFlags.length > 0 ? detectedFlags[0].toLowerCase().replace(' ', '_') : 'normal';

    return (
      <div className="tab-fade" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Top Pipeline Flow Strip */}
        <div className="glass-card" style={{ padding: '0.9rem 1.15rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '0.74rem', fontWeight: 700 }}>
            {[
              { label: '1. Simulator', active: true },
              { label: '2. Condense Kafka', active: backendOnline },
              { label: '3. AI Behaviour Engine', active: true },
              { label: '4. Risk Scorer & DB', active: backendOnline },
              { label: '5. Live Dashboard', active: true },
            ].map((step, idx, arr) => (
              <React.Fragment key={step.label}>
                <span style={{
                  padding: '4px 10px', borderRadius: 999,
                  background: isSimulating ? 'rgba(0,229,255,0.18)' : (step.active ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'),
                  border: `1px solid ${isSimulating ? '#10b981' : (step.active ? '#10b981' : '#ef4444')}`,
                  color: isSimulating ? '#10b981' : (step.active ? '#34d399' : '#f87171'),
                }}>
                  {step.label}
                </span>
                {idx < arr.length - 1 && <ChevronRight size={14} color="#475569" />}
              </React.Fragment>
            ))}
          </div>
          <div style={{ fontSize: '0.74rem', fontFamily: 'monospace', color: '#10b981', fontWeight: 700 }}>
            Events Injected: {simSentCount}
          </div>
        </div>

        <div className="two-col-grid">
          {/* Left: Target Selector + Preset Scenarios + Custom Sliders */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Zap size={16} color="#34d399" /> Live Scenario Injector
                </h3>
                <select
                  value={targetVeh.vehicle_id}
                  onChange={e => setSimVehicleId(e.target.value)}
                  style={{
                    background: '#081222', border: '1px solid #133126', borderRadius: 8,
                    color: '#10b981', fontSize: '0.76rem', fontWeight: 700, padding: '5px 10px', fontFamily: 'monospace',
                  }}
                >
                  {vehicles.map(v => (
                    <option key={v.vehicle_id} value={v.vehicle_id}>
                      {v.vehicle_id} ({v.driver_id})
                    </option>
                  ))}
                </select>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '1rem', lineHeight: 1.45 }}>
                Select a target vehicle and trigger realistic driving scenarios or custom sensor telemetry into the Condense pipeline.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {[
                  { scenario: 'normal',                 icon: '🟢', label: 'Normal Driving',             desc: '48 km/h, smooth throttle & braking', border: '#10b981', bg: 'rgba(16,185,129,0.08)', color: '#34d399' },
                  { scenario: 'overspeeding',           icon: '🟡', label: 'Overspeeding Event',          desc: '108 km/h in 60 zone — OVERSPEEDING alert', border: '#34d399', bg: 'rgba(245,158,11,0.08)', color: '#fbbf24' },
                  { scenario: 'harsh_braking',          icon: '🟠', label: 'Harsh Braking',               desc: '9.1 m/s² brake force — collision risk', border: '#10b981', bg: 'rgba(249,115,22,0.08)', color: '#fb923c' },
                  { scenario: 'aggressive_acceleration',icon: '⚡', label: 'Aggressive Acceleration',     desc: '4.8 m/s² launch burst — HIGH risk event', border: '#10b981', bg: 'rgba(168,85,247,0.08)', color: '#c084fc' },
                  { scenario: 'sharp_turn',             icon: '🔴', label: 'Sharp Turn / Roll-over Risk', desc: '44° steering angle — CRITICAL alert', border: '#ef4444', bg: 'rgba(239,68,68,0.08)', color: '#f87171' },
                ].map(s => (
                  <button key={s.scenario} disabled={isSimulating} onClick={() => triggerScenario(s.scenario)}
                    style={{ padding: '10px 12px', borderRadius: 8, border: `1px solid ${s.border}`, background: s.bg, color: s.color, fontWeight: 600, cursor: isSimulating ? 'not-allowed' : 'pointer', textAlign: 'left', opacity: isSimulating ? 0.6 : 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.84rem', marginBottom: 2 }}>{s.icon} {s.label}</div>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontWeight: 400 }}>{s.desc}</div>
                    </div>
                    <ChevronRight size={15} />
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Sensor Telemetry Sliders */}
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                <h4 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Gauge size={15} color="#10b981" /> Custom Sensor Sliders
                </h4>
                <span className={`badge ${detectedFlags.length > 0 ? 'badge-critical' : 'badge-low'}`} style={{ fontSize: '0.62rem' }}>
                  {detectedFlags.length > 0 ? detectedFlags.join(' + ') : 'SAFE PROFILE'}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.75rem' }}>
                {[
                  { key: 'speed', label: 'Speed', unit: 'km/h', min: 0, max: 140, step: 1 },
                  { key: 'speed_limit', label: 'Speed Limit', unit: 'km/h', min: 30, max: 100, step: 5 },
                  { key: 'braking_force', label: 'Braking Force', unit: 'm/s²', min: 0, max: 12, step: 0.5 },
                  { key: 'acceleration', label: 'Acceleration', unit: 'm/s²', min: -8, max: 7, step: 0.5 },
                  { key: 'steering_angle', label: 'Steering Angle', unit: '°', min: -60, max: 60, step: 1 },
                ].map(sl => (
                  <div key={sl.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ color: '#94a3b8' }}>{sl.label}</span>
                      <strong style={{ color: '#10b981', fontFamily: 'monospace' }}>{customSim[sl.key]} {sl.unit}</strong>
                    </div>
                    <input
                      type="range" min={sl.min} max={sl.max} step={sl.step}
                      value={customSim[sl.key]}
                      onChange={e => setCustomSim(prev => ({ ...prev, [sl.key]: Number(e.target.value) }))}
                      style={{ width: '100%', accentColor: '#10b981', cursor: 'pointer' }}
                    />
                  </div>
                ))}
              </div>
              <button
                disabled={isSimulating}
                onClick={() => triggerScenario(customScenarioType, customSim)}
                style={{
                  marginTop: '0.9rem', width: '100%', padding: '10px', borderRadius: 8, border: 'none',
                  background: 'linear-gradient(135deg,#10b981,#10b981)', color: '#070d18',
                  fontWeight: 800, fontSize: '0.82rem', cursor: isSimulating ? 'not-allowed' : 'pointer',
                }}
              >
                ⚡ Inject Custom Telemetry to {targetVeh.vehicle_id}
              </button>
            </div>
          </div>

          {/* Right: Live Payload Inspector + Event Log + Quick Jump */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={16} color="#10b981" /> Pipeline Event Log
                </h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setActiveTab('alerts')} style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#f87171', fontSize: '0.68rem', fontWeight: 700, padding: '4px 9px', borderRadius: 6, cursor: 'pointer' }}>
                    View Alerts →
                  </button>
                  <button onClick={() => { setSelectedVehicleId(targetVeh.vehicle_id); setActiveTab('live'); }} style={{ background: 'rgba(0,229,255,0.12)', border: '1px solid rgba(0,229,255,0.35)', color: '#10b981', fontSize: '0.68rem', fontWeight: 700, padding: '4px 9px', borderRadius: 6, cursor: 'pointer' }}>
                    Track {targetVeh.vehicle_id} →
                  </button>
                </div>
              </div>
              <div style={{ background: '#060d18', borderRadius: 8, padding: '0.9rem', fontFamily: 'monospace', fontSize: '0.75rem', minHeight: 170, maxHeight: 210, overflowY: 'auto', color: '#94a3b8', border: '1px solid #16253d' }}>
                {isSimulating && (
                  <div style={{ color: '#34d399', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Streaming event to Condense broker...
                  </div>
                )}
                {simLog.length === 0 ? (
                  <span style={{ color: '#475569' }}>Awaiting scenario trigger... Click any preset or inject custom telemetry.</span>
                ) : (
                  simLog.map((l, i) => <div key={i} style={{ marginBottom: 6, color: i === 0 ? '#10b981' : '#64748b' }}>{l}</div>)
                )}
              </div>
            </div>

            {/* Live JSON Payload Inspector */}
            <div className="glass-card">
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.07em', marginBottom: '0.6rem' }}>
                LAST INJECTED TELEMETRY PAYLOAD (JSON)
              </div>
              <pre style={{
                background: '#060d18', borderRadius: 8, padding: '0.85rem', fontFamily: 'monospace',
                fontSize: '0.72rem', color: '#34d399', overflowX: 'auto', border: '1px solid #16253d', margin: 0,
              }}>
                {JSON.stringify(lastSimPayload || {
                  vehicle_id: targetVeh.vehicle_id,
                  driver_id: targetVeh.driver_id,
                  speed: customSim.speed,
                  speed_limit: customSim.speed_limit,
                  braking_force: customSim.braking_force,
                  acceleration: customSim.acceleration,
                  steering_angle: customSim.steering_angle,
                  scenario_type: customScenarioType,
                }, null, 2)}
              </pre>
            </div>

            <div className="glass-card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.07em', marginBottom: '0.6rem' }}>PIPELINE HEALTH</div>
              {[
                { label: 'Vehicle Telemetry Simulator', status: true },
                { label: 'Condense Kafka Producer', status: backendOnline },
                { label: 'AI Behaviour Engine', status: true },
                { label: 'Risk Score Calculator', status: true },
                { label: 'FastAPI Backend', status: backendOnline },
                { label: 'SQLite / PostgreSQL DB', status: backendOnline },
              ].map(s => (
                <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', fontSize: '0.76rem' }}>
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
      </div>
    );
  };

  // ─── Settings ────────────────────────────────────────────────────────────────
  const SettingsTab = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Wifi size={16} color="#10b981" /> Condense / Kafka Connection
        </h3>
        {[
          { label: 'Streaming Mode', value: systemStatus?.condense_mode?.toUpperCase() || 'MOCK', color: '#10b981' },
          { label: 'Bootstrap Server', value: '20.219.168.118:9093', color: '#94a3b8' },
          { label: 'Team Prefix', value: 'quantumx', color: '#94a3b8' },
          { label: 'Security Protocol', value: 'SASL_PLAINTEXT / SCRAM-SHA-512', color: '#94a3b8' },
          { label: 'Topic: Telemetry', value: 'quantumx.vehicle_telemetry', color: '#10b981' },
          { label: 'Topic: Driver Events', value: 'quantumx.driver_events', color: '#10b981' },
          { label: 'Topic: Safety Alerts', value: 'quantumx.safety_alerts', color: '#10b981' },
          { label: 'Topic: Risk Scores', value: 'quantumx.driver_risk_scores', color: '#10b981' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #111a14', fontSize: '0.8rem' }}>
            <span style={{ color: '#64748b', fontWeight: 600 }}>{r.label}</span>
            <span style={{ color: r.color, fontFamily: 'monospace', fontSize: '0.78rem' }}>{r.value}</span>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#f8fafc', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Cpu size={16} color="#10b981" /> AI Engine Thresholds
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
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #111a14', fontSize: '0.8rem' }}>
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
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #111a14', fontSize: '0.8rem' }}>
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
    <div className="layout-shell">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        {/* Brand */}
        <div className="sidebar-brand" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0.5rem 0 1.25rem 0.25rem', borderBottom: '1px solid #1a2a44', marginBottom: '0.75rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg,#10b981,#10b981)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', flexShrink: 0 }}>🛡️</div>
          <div>
            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>DrivRaksh <span style={{ color: '#10b981' }}>AI</span></div>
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
              color: active ? '#10b981' : '#64748b',
              fontWeight: active ? 700 : 500, fontSize: '0.82rem',
              cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
              borderLeft: active ? '2px solid #10b981' : '2px solid transparent',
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
        <div className="sidebar-footer" style={{ marginTop: 'auto', padding: '0.75rem', borderRadius: 8, background: '#070d18', border: '1px solid #1a2a44' }}>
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
      <main className="main-content">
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
            <button onClick={fetchData} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: '#132238', border: '1px solid #133126', borderRadius: 8, color: '#10b981', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer' }}>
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
