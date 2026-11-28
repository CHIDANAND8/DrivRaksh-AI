import React, { useEffect, useRef, useState } from 'react';

// Leaflet loaded via CDN in index.html → available as window.L
// No npm import needed — avoids Vite module-resolution crash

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

function makeIcon(L, v) {
  const score = v.score ?? 85;
  const c  = riskColor(score);
  const em = score < 50 ? '⚠' : '🚗';
  return L.divIcon({
    className: '',
    html: `<div style="filter:drop-shadow(0 2px 6px ${c})">
      <svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42">
        <path d="M17 2C9.8 2 4 7.8 4 15C4 25.5 17 40 17 40C17 40 30 25.5 30 15C30 7.8 24.2 2 17 2Z"
          fill="${c}" stroke="white" stroke-width="2"/>
        <circle cx="17" cy="15" r="8" fill="rgba(0,0,0,0.2)"/>
        <text x="17" y="19" text-anchor="middle" font-size="10" fill="white">${em}</text>
      </svg>
    </div>`,
    iconSize: [34, 42], iconAnchor: [17, 42], popupAnchor: [0, -44],
  });
}

function makePopup(v) {
  const score = v.score ?? 85;
  const c  = riskColor(score);
  const ov = (v.speed ?? 0) > (v.speed_limit ?? 60);
  return `
    <div style="font-family:Inter,sans-serif;font-size:12px;min-width:200px;line-height:1.6">
      <div style="font-size:14px;font-weight:800;color:${c};margin-bottom:5px">${v.vehicle_id}</div>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Driver</td><td>${v.driver_id || 'N/A'}</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Speed</td>
            <td style="font-weight:700;color:${ov ? '#dc2626' : '#16a34a'}">${(v.speed ?? 0).toFixed(1)} km/h ${ov ? '🚨' : '✅'}</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Limit</td><td>${v.speed_limit ?? 60} km/h</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Score</td>
            <td style="font-weight:800;color:${c}">${score} / 100</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Accel</td><td>${(v.acceleration ?? 0).toFixed(1)} m/s²</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Braking</td><td>${(v.braking_force ?? 0).toFixed(1)} m/s²</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">Steering</td><td>${(v.steering_angle ?? 0).toFixed(0)}°</td></tr>
        <tr><td style="color:#666;padding:1px 10px 1px 0;font-weight:600">GPS</td>
            <td style="font-size:11px">${v.latitude.toFixed(4)}°N, ${v.longitude.toFixed(4)}°E</td></tr>
      </table>
      <span style="margin-top:7px;padding:2px 10px;border-radius:12px;font-size:11px;font-weight:700;
        display:inline-block;background:${c}22;color:${c};border:1px solid ${c}55">
        ${riskLabel(score)}
      </span>
    </div>`;
}

export default function InteractiveMap({ vehicles, selectedVehicleId, onResetSelection, height = 520 }) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const markersRef   = useRef({});
  const [mapError, setMapError] = useState(null);

  // ── Init map once on mount ────────────────────────────────────────────────
  useEffect(() => {
    const L  = window.L;
    const el = containerRef.current;
    if (!L) {
      setMapError('Leaflet map library failed to load. Check your internet connection.');
      return;
    }
    if (!el) return;

    try {
      // Destroy any stale map (HMR safety)
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current     = null;
        markersRef.current = {};
      }

      const map = L.map(el, {
        center: [12.94, 77.63],
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        dragging: true,
        touchZoom: true,
        maxZoom: 19,
        minZoom: 2,
      });

      // OpenStreetMap tiles — free, no API key
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxNativeZoom: 19,
        maxZoom: 19,
      }).addTo(map);

      // Hotspot circles
      HOTSPOTS.forEach(h => {
        L.circle([h.lat, h.lng], {
          radius: 500, color: '#ef4444', fillColor: '#ef4444',
          fillOpacity: 0.12, weight: 1.5, dashArray: '5,5',
        }).addTo(map)
          .bindPopup(`<div style="font-family:Inter,sans-serif;font-size:12px"><strong style="color:#ef4444">⚠️ ${h.label}</strong><br/><span style="color:#666">${h.type}</span></div>`);
      });

      mapRef.current = map;
      setMapError(null);

      // Fix tile rendering on initial load
      const timer = setTimeout(() => {
        if (mapRef.current) mapRef.current.invalidateSize();
      }, 200);

      return () => {
        clearTimeout(timer);
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current     = null;
          markersRef.current = {};
        }
      };
    } catch (err) {
      setMapError(err?.message || 'Failed to initialize map');
    }
  }, []);

  // ── Sync markers when vehicle data changes ────────────────────────────────
  useEffect(() => {
    const L   = window.L;
    const map = mapRef.current;
    if (!L || !map) return;

    const list = Array.isArray(vehicles) ? vehicles : [];

    list.forEach(v => {
      if (!hasValidCoords(v)) return;
      try {
        const pos  = [v.latitude, v.longitude];
        const icon = makeIcon(L, v);
        const html = makePopup(v);
        if (markersRef.current[v.vehicle_id]) {
          markersRef.current[v.vehicle_id].setLatLng(pos).setIcon(icon).setPopupContent(html);
        } else {
          markersRef.current[v.vehicle_id] =
            L.marker(pos, { icon }).addTo(map).bindPopup(html, { maxWidth: 260 });
        }
      } catch {
        // Ignore individual malformed marker
      }
    });
  }, [vehicles]);

  // ── Fly to selected vehicle when card is clicked ──────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!selectedVehicleId) return;

    const marker = markersRef.current[selectedVehicleId];
    if (marker) {
      map.flyTo(marker.getLatLng(), 17, { duration: 1.0 });
      const timer = setTimeout(() => {
        if (mapRef.current && markersRef.current[selectedVehicleId]) {
          markersRef.current[selectedVehicleId].openPopup();
        }
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [selectedVehicleId]);

  const handleFitAll = () => {
    const L   = window.L;
    const map = mapRef.current;
    if (!L || !map) return;
    const coords = Object.values(markersRef.current).map(m => m.getLatLng());
    if (coords.length > 0) {
      map.flyToBounds(L.latLngBounds(coords), { padding: [50, 50], maxZoom: 13, duration: 0.9 });
    } else {
      map.flyTo([12.94, 77.63], 12, { duration: 0.9 });
    }
    if (onResetSelection) onResetSelection();
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: height,
      borderRadius: 12, overflow: 'hidden', border: '1px solid #1e3354', background: '#0a1628' }}>

      {mapError ? (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', padding: '2rem', textAlign: 'center' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f87171', marginBottom: 8 }}>Map Unavailable</div>
          <div style={{ fontSize: '0.85rem' }}>{mapError}</div>
        </div>
      ) : (
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      )}

      {/* Top label */}
      <div style={{ position:'absolute', top:10, left:52, zIndex:1000, pointerEvents:'none',
        background:'rgba(7,13,24,0.88)', border:'1px solid #1e3354',
        borderRadius:6, padding:'5px 12px', fontSize:'0.72rem',
        color:'#00e5ff', fontWeight:600, letterSpacing:'0.05em' }}>
        📍 Bangalore Tech Corridor — Live GPS Fleet Tracking
      </div>

      {/* Fit All / Zoom Out button */}
      <button
        onClick={handleFitAll}
        style={{
          position: 'absolute', top: 10, right: 12, zIndex: 1000,
          background: 'rgba(7,13,24,0.92)', border: '1px solid #00e5ff',
          borderRadius: 6, padding: '5px 12px', fontSize: '0.72rem',
          color: '#00e5ff', fontWeight: 700, cursor: 'pointer',
          boxShadow: '0 2px 10px rgba(0,229,255,0.2)',
        }}
      >
        ⌖ Fit All Vehicles
      </button>

      {/* Legend */}
      <div style={{ position:'absolute', bottom:14, left:14, zIndex:1000, pointerEvents:'none',
        background:'rgba(7,13,24,0.9)', border:'1px solid #1e3354', borderRadius:8,
        padding:'10px 14px', fontSize:'0.72rem',
        display:'flex', flexDirection:'column', gap:5 }}>
        {[
          ['#10b981','Normal / Low Risk'],['#f59e0b','Medium Risk'],
          ['#f97316','High Risk'],['#ef4444','Critical / Overspeeding'],
        ].map(([color, label]) => (
          <div key={label} style={{ display:'flex', alignItems:'center', gap:7 }}>
            <span style={{ width:10, height:10, borderRadius:'50%', background:color,
              boxShadow:`0 0 6px ${color}`, flexShrink:0 }} />
            <span style={{ color:'#94a3b8' }}>{label}</span>
          </div>
        ))}
        <div style={{ display:'flex', alignItems:'center', gap:7,
          borderTop:'1px solid #1e3354', paddingTop:5 }}>
          <span style={{ width:18, border:'1px dashed #ef4444', flexShrink:0 }} />
          <span style={{ color:'#94a3b8' }}>Accident-Prone Zone</span>
        </div>
      </div>
    </div>
  );
}
