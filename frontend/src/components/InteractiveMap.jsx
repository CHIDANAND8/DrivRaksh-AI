import React, { useEffect, useRef, useState } from 'react';

// Leaflet loaded via CDN in index.html → available as window.L

const HOTSPOTS = [
  { lat: 12.9166, lng: 77.6101, label: 'Silk Board Junction',   type: 'Overspeeding / Rear-end' },
  { lat: 12.9352, lng: 77.6245, label: 'Outer Ring Road km 14', type: 'Harsh Braking' },
  { lat: 12.8700, lng: 77.6600, label: 'Hosur Highway Entry',   type: 'Sharp Turns' },
];

const riskColor = (s) => s >= 90 ? '#10b981' : s >= 70 ? '#f59e0b' : s >= 40 ? '#f97316' : '#ef4444';
const riskLabel = (s) => s >= 90 ? 'LOW RISK' : s >= 70 ? 'MEDIUM RISK' : s >= 40 ? 'HIGH RISK' : 'CRITICAL RISK';

const hasValidCoords = (v) =>
  v &&
  typeof v.latitude === 'number' &&
  typeof v.longitude === 'number' &&
  !Number.isNaN(v.latitude) &&
  !Number.isNaN(v.longitude);

function makeIcon(L, v, isSelected) {
  const score = v.score ?? 85;
  const c  = riskColor(score);
  const ring = isSelected ? `box-shadow:0 0 0 6px ${c}44;border-radius:50%;` : '';
  return L.divIcon({
    className: '',
    html: `<div style="display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 2px 8px ${c});${ring}">
      <div style="background:#0c1626;border:1.5px solid ${c};color:#f8fafc;padding:2px 7px;border-radius:6px;font-size:10px;font-weight:800;font-family:monospace;white-space:nowrap;margin-bottom:2px;">
        ${v.vehicle_id} • ${(v.speed ?? 0).toFixed(0)} km/h
      </div>
      <div style="width:14px;height:14px;border-radius:50%;background:${c};border:2.5px solid #ffffff;"></div>
    </div>`,
    iconSize: [96, 36], iconAnchor: [48, 30], popupAnchor: [0, -32],
  });
}

function makePopup(v) {
  const score = v.score ?? 85;
  const c  = riskColor(score);
  const ov = (v.speed ?? 0) > (v.speed_limit ?? 60);
  return `
    <div style="font-family:Inter,sans-serif;font-size:12px;min-width:205px;line-height:1.6;color:#e2e8f0">
      <div style="font-size:14px;font-weight:800;color:${c};margin-bottom:6px">${v.vehicle_id}</div>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">Driver</td><td style="color:#f8fafc">${v.driver_id || 'N/A'}</td></tr>
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">Speed</td>
            <td style="font-weight:700;color:${ov ? '#f87171' : '#34d399'}">${(v.speed ?? 0).toFixed(1)} km/h ${ov ? '⚠' : '✓'}</td></tr>
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">Limit</td><td>${v.speed_limit ?? 60} km/h</td></tr>
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">Score</td>
            <td style="font-weight:800;color:${c}">${score} / 100</td></tr>
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">Accel / Brake</td><td>${(v.acceleration ?? 0).toFixed(1)} / ${(v.braking_force ?? 0).toFixed(1)} m/s²</td></tr>
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">Steering</td><td>${(v.steering_angle ?? 0).toFixed(0)}°</td></tr>
        <tr><td style="color:#94a3b8;padding:1px 10px 1px 0;font-weight:600">GPS</td>
            <td style="font-size:11px;font-family:monospace">${v.latitude.toFixed(4)}°N, ${v.longitude.toFixed(4)}°E</td></tr>
      </table>
      <span style="margin-top:7px;padding:2px 10px;border-radius:12px;font-size:11px;font-weight:700;
        display:inline-block;background:${c}22;color:${c};border:1px solid ${c}55">
        ${riskLabel(score)}
      </span>
    </div>`;
}

export default function InteractiveMap({
  vehicles,
  selectedVehicleId,
  trails = {},
  onSelectVehicle,
  onResetSelection,
  height = 460,
}) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const markersRef   = useRef({});
  const trailRef     = useRef(null);
  const [followMode, setFollowMode] = useState(true);
  const [mapError, setMapError] = useState(null);

  // ── Init map once ──────────────────────────────────────────────────────────
  useEffect(() => {
    const L  = window.L;
    const el = containerRef.current;
    if (!L) {
      setMapError('Leaflet map library failed to load. Check internet connection.');
      return;
    }
    if (!el) return;

    try {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = {};
      }

      const map = L.map(el, {
        center: [12.95, 77.62],
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        dragging: true,
        touchZoom: true,
        maxZoom: 19,
        minZoom: 2,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxNativeZoom: 19,
        maxZoom: 19,
      }).addTo(map);

      HOTSPOTS.forEach(h => {
        L.circle([h.lat, h.lng], {
          radius: 480, color: '#ef4444', fillColor: '#ef4444',
          fillOpacity: 0.14, weight: 1.5, dashArray: '5,5',
        }).addTo(map)
          .bindPopup(`<div style="font-family:Inter,sans-serif;font-size:12px;color:#f8fafc"><strong style="color:#f87171">⚠ ${h.label}</strong><br/><span style="color:#94a3b8">${h.type}</span></div>`);
      });

      mapRef.current = map;
      setMapError(null);

      const timer = setTimeout(() => {
        if (mapRef.current) mapRef.current.invalidateSize();
      }, 200);

      return () => {
        clearTimeout(timer);
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
          markersRef.current = {};
          trailRef.current = null;
        }
      };
    } catch (err) {
      setMapError(err?.message || 'Failed to initialize map');
    }
  }, []);

  // ── Sync markers & active trail ───────────────────────────────────────────
  useEffect(() => {
    const L   = window.L;
    const map = mapRef.current;
    if (!L || !map) return;

    const list = Array.isArray(vehicles) ? vehicles : [];

    list.forEach(v => {
      if (!hasValidCoords(v)) return;
      try {
        const pos  = [v.latitude, v.longitude];
        const isSel = v.vehicle_id === selectedVehicleId;
        const icon = makeIcon(L, v, isSel);
        const html = makePopup(v);

        if (markersRef.current[v.vehicle_id]) {
          markersRef.current[v.vehicle_id].setLatLng(pos).setIcon(icon).setPopupContent(html);
        } else {
          const m = L.marker(pos, { icon }).addTo(map).bindPopup(html, { maxWidth: 260 });
          m.on('click', () => {
            if (onSelectVehicle) onSelectVehicle(v.vehicle_id);
          });
          markersRef.current[v.vehicle_id] = m;
        }
      } catch {
        // Ignore malformed marker
      }
    });

    // Draw trajectory trace for selected vehicle
    if (trailRef.current) {
      trailRef.current.remove();
      trailRef.current = null;
    }
    if (selectedVehicleId && Array.isArray(trails[selectedVehicleId]) && trails[selectedVehicleId].length > 1) {
      const selVehicle = list.find(x => x.vehicle_id === selectedVehicleId);
      const color = selVehicle ? riskColor(selVehicle.score ?? 85) : '#00e5ff';
      trailRef.current = L.polyline(trails[selectedVehicleId], {
        color,
        weight: 3.5,
        opacity: 0.85,
        dashArray: '6,4',
      }).addTo(map);
    }

    // Smoothly follow selected vehicle when Follow mode is active
    if (followMode && selectedVehicleId && markersRef.current[selectedVehicleId]) {
      map.panTo(markersRef.current[selectedVehicleId].getLatLng(), { animate: true, duration: 0.6 });
    }
  }, [vehicles, selectedVehicleId, trails, followMode, onSelectVehicle]);

  // ── Fly to selected vehicle when selection changes ────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedVehicleId) return;
    const marker = markersRef.current[selectedVehicleId];
    if (marker) {
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.9 });
    }
  }, [selectedVehicleId]);

  const handleFitAll = () => {
    const L   = window.L;
    const map = mapRef.current;
    if (!L || !map) return;
    const coords = Object.values(markersRef.current).map(m => m.getLatLng());
    if (coords.length > 0) {
      map.flyToBounds(L.latLngBounds(coords), { padding: [50, 50], maxZoom: 13, duration: 0.8 });
    } else {
      map.flyTo([12.95, 77.62], 12, { duration: 0.8 });
    }
    if (onResetSelection) onResetSelection();
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: height,
      borderRadius: 12, overflow: 'hidden', border: '1px solid #1e3354', background: '#070d18' }}>

      {mapError ? (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', padding: '2rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f87171', marginBottom: 8 }}>Map Unavailable</div>
          <div style={{ fontSize: '0.82rem' }}>{mapError}</div>
        </div>
      ) : (
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      )}

      {/* Top Controls (Follow + Fit Fleet) */}
      <div style={{ position: 'absolute', top: 10, right: 12, zIndex: 1000, display: 'flex', gap: 8 }}>
        <button
          onClick={() => setFollowMode(f => !f)}
          style={{
            background: followMode ? 'rgba(0,229,255,0.18)' : 'rgba(7,13,24,0.9)',
            border: `1px solid ${followMode ? '#00e5ff' : '#1e3354'}`,
            borderRadius: 6, padding: '5px 11px', fontSize: '0.72rem',
            color: followMode ? '#00e5ff' : '#94a3b8', fontWeight: 700, cursor: 'pointer',
          }}
        >
          {followMode ? '◎ Following' : '○ Follow'}
        </button>
        <button
          onClick={handleFitAll}
          style={{
            background: 'rgba(7,13,24,0.92)', border: '1px solid #1e3354',
            borderRadius: 6, padding: '5px 11px', fontSize: '0.72rem',
            color: '#f8fafc', fontWeight: 700, cursor: 'pointer',
          }}
        >
          ⌖ Fit Fleet
        </button>
      </div>

      {/* Legend */}
      <div style={{ position:'absolute', bottom:12, left:12, zIndex:1000, pointerEvents:'none',
        background:'rgba(7,13,24,0.88)', border:'1px solid #1e3354', borderRadius:8,
        padding:'7px 11px', fontSize:'0.68rem', display:'flex', flexWrap:'wrap', gap:'10px' }}>
        {[
          ['#10b981','Low Risk'],['#f59e0b','Medium'],['#f97316','High'],['#ef4444','Critical']
        ].map(([color, label]) => (
          <div key={label} style={{ display:'flex', alignItems:'center', gap:5 }}>
            <span style={{ width:8, height:8, borderRadius:'50%', background:color }} />
            <span style={{ color:'#cbd5e1' }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
