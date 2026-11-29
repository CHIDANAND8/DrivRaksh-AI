import React, { useState } from 'react';

const SIGNALS = [
  { key: 'score',         label: 'Safety Score', color: '#10b981', scale: (v) => v / 100 },
  { key: 'speed',         label: 'Speed Ratio',  color: '#ffffff', scale: (v, row) => Math.min(1, v / ((row.speed_limit || 60) * 1.6)) },
  { key: 'braking_force', label: 'Brake Force',  color: '#86efac', scale: (v) => Math.min(1, v / 10) },
  { key: 'acceleration',  label: 'Acceleration', color: '#a1a1aa', scale: (v) => Math.min(1, Math.abs(v) / 6) },
];

export default function TelemetrySignalsChart({ history = [], vehicle }) {
  const [windowMode, setWindowMode] = useState('1m');
  const [hoverIdx, setHoverIdx] = useState(null);

  const points = windowMode === '1m' ? history.slice(-16) : history.slice(-40);
  const W = 640;
  const H = 190;
  const PAD_L = 36;
  const PAD_R = 14;
  const PAD_T = 16;
  const PAD_B = 24;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const getX = (i) => {
    if (points.length <= 1) return PAD_L + plotW / 2;
    return PAD_L + (i / (points.length - 1)) * plotW;
  };
  const getY = (norm) => PAD_T + (1 - Math.max(0, Math.min(1, norm))) * plotH;

  const buildPath = (sig) => {
    if (points.length === 0) return '';
    return points
      .map((row, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(sig.scale(row[sig.key] ?? 0, row)).toFixed(1)}`)
      .join(' ');
  };

  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="glass-card" style={{ padding: '1rem 1.15rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            Selected Vehicle • {vehicle?.vehicle_id || 'N/A'}
          </div>
          <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#f8fafc' }}>Telemetry &amp; Risk Signals</h4>
        </div>
        <div style={{ display: 'flex', gap: 4, background: '#081222', padding: 3, borderRadius: 8, border: '1px solid #1e3354' }}>
          {['1m', '5m'].map(m => (
            <button
              key={m}
              onClick={() => setWindowMode(m)}
              style={{
                padding: '3px 10px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700,
                background: windowMode === m ? '#132238' : 'transparent',
                color: windowMode === m ? '#00e5ff' : '#64748b',
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: 10, fontSize: '0.72rem', color: '#94a3b8' }}>
        {SIGNALS.map(s => (
          <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      {/* SVG Chart */}
      <div style={{ position: 'relative', width: '100%' }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          onMouseLeave={() => setHoverIdx(null)}>
          {[0, 0.5, 1].map(tick => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="#16253d" strokeDasharray="3,3" />
                <text x={PAD_L - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#475569" fontFamily="monospace">
                  {Math.round(tick * 100)}
                </text>
              </g>
            );
          })}

          {SIGNALS.map(sig => (
            <path
              key={sig.key}
              d={buildPath(sig)}
              fill="none"
              stroke={sig.color}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Interactive hover columns */}
          {points.map((pt, idx) => {
            const x = getX(idx);
            const isActive = hoverIdx === idx;
            return (
              <g key={idx}>
                {isActive && (
                  <line x1={x} y1={PAD_T} x2={x} y2={H - PAD_B} stroke="#475569" strokeDasharray="3,3" />
                )}
                <rect
                  x={x - (plotW / Math.max(points.length, 1)) / 2}
                  y={PAD_T}
                  width={Math.max(12, plotW / Math.max(points.length, 1))}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {/* Live / Hover Tooltip Card */}
        {activePoint && (
          <div style={{
            marginTop: 8, padding: '0.6rem 0.85rem', background: '#081120', border: '1px solid #1e3354',
            borderRadius: 8, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(120px,1fr))', gap: '6px 12px',
            fontSize: '0.74rem', fontFamily: 'monospace',
          }}>
            <div><span style={{ color: '#64748b' }}>time: </span><strong style={{ color: '#e2e8f0' }}>{activePoint.time}</strong></div>
            <div><span style={{ color: '#00e5ff' }}>score: </span><strong style={{ color: '#f8fafc' }}>{Math.round(activePoint.score)}</strong></div>
            <div><span style={{ color: '#a855f7' }}>speed: </span><strong style={{ color: '#f8fafc' }}>{activePoint.speed?.toFixed(1)} km/h</strong></div>
            <div><span style={{ color: '#f59e0b' }}>brake: </span><strong style={{ color: '#f8fafc' }}>{activePoint.braking_force?.toFixed(1)} m/s²</strong></div>
            <div><span style={{ color: '#10b981' }}>accel: </span><strong style={{ color: '#f8fafc' }}>{activePoint.acceleration?.toFixed(1)} m/s²</strong></div>
          </div>
        )}
      </div>
    </div>
  );
}
