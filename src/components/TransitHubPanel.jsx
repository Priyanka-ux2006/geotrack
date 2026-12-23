import { useState } from 'react';
import { Bus, CarTaxiFront, Info, MapPin, Plane, Route, TrainFront, TramFront } from 'lucide-react';
import {
  KOLKATA_AIRPORTS,
  KOLKATA_AUTO_STANDS,
  KOLKATA_BUS_TERMINALS,
  KOLKATA_METRO_LINES,
  KOLKATA_RAILWAY_STATIONS,
} from '../data/kolkataTransit';

function calcApproxDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
}

export default function TransitHubPanel({ mode, currentLocation, onSelectOnMap, onPlanRouteTo }) {
  const [query, setQuery] = useState('');
  const [autoFilter, setAutoFilter] = useState('All');

  const q = query.trim().toLowerCase();

  const headerMap = {
    railway: {
      title: 'Railway Tracking — Kolkata Hub',
      subtitle: 'Major railway stations & interchange coordinates. Live train running status requires an official Indian Railways API feed.',
      icon: TrainFront,
    },
    airport: {
      title: 'Airport & Flight Tracking',
      subtitle: 'Netaji Subhas Chandra Bose International Airport (CCU). Live flight arrivals, departures & aircraft positions require an aviation API key.',
      icon: Plane,
    },
    metro: {
      title: 'Kolkata Metro Tracking',
      subtitle: 'Metro corridors, interchange stations & reference station coordinates.',
      icon: TramFront,
    },
    bus: {
      title: 'Bus Terminals & Transit Hubs',
      subtitle: 'Major Kolkata bus terminals & operators. Live bus GPS positions require an official GTFS-Realtime feed.',
      icon: Bus,
    },
    auto: {
      title: 'Auto-Rickshaw Stand Locator',
      subtitle: 'Verified Kolkata auto stands with approximate straight-line distance from your selected location.',
      icon: CarTaxiFront,
    },
  };

  const info = headerMap[mode] || headerMap.railway;
  const Icon = info.icon;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Icon size={26} />
            {info.title}
          </h1>
          <p className="page-subtitle">{info.subtitle}</p>
        </div>
      </div>

      <div className="banner banner-info">
        <div className="banner-left">
          <Info size={16} />
          <span>
            <strong>Data Transparency:</strong> Coordinates and hubs shown below are verified Kolkata reference locations. No simulated live GPS positions, fake departure times, or fabricated delays are displayed.
          </span>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <input
            type="text"
            className="text-input"
            style={{ maxWidth: 420 }}
            placeholder={`Search ${mode} stations, terminals, or codes...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {mode === 'auto' &&
            ['All', 'Main Stand', 'Railway', 'Metro / Bus', 'Airport'].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`icon-btn ${autoFilter === cat ? 'icon-btn-primary' : ''}`}
                onClick={() => setAutoFilter(cat)}
              >
                {cat}
              </button>
            ))}
        </div>

        {mode === 'railway' && (
          <div className="grid-2">
            {KOLKATA_RAILWAY_STATIONS.filter(
              (s) => !q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
            ).map((s) => (
              <div key={s.id} className="stat-card" style={{ boxShadow: 'none' }}>
                <div className="stat-label">
                  <span>{s.zone}</span>
                  <span className="badge badge-accent">{s.code}</span>
                </div>
                <div className="stat-value" style={{ fontSize: '1.15rem' }}>{s.name}</div>
                <div className="stat-meta">{s.note}</div>
                <div className="stat-meta">
                  {s.lat.toFixed(4)}°, {s.lon.toFixed(4)}° &bull;{' '}
                  {calcApproxDistanceKm(currentLocation.lat, currentLocation.lon, s.lat, s.lon)} km away
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button type="button" className="icon-btn" onClick={() => onSelectOnMap(s)}>
                    <MapPin size={14} /> View on Map
                  </button>
                  <button type="button" className="icon-btn icon-btn-primary" onClick={() => onPlanRouteTo(s)}>
                    <Route size={14} /> Route Here
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {mode === 'airport' && (
          <div className="grid-2">
            {KOLKATA_AIRPORTS.filter(
              (a) => !q || a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q)
            ).map((a) => (
              <div key={a.id} className="stat-card" style={{ boxShadow: 'none' }}>
                <div className="stat-label">
                  <span>{a.city}</span>
                  <span className="badge badge-accent">{a.code}</span>
                </div>
                <div className="stat-value" style={{ fontSize: '1.15rem' }}>{a.name}</div>
                <div className="stat-meta">Terminals: {a.terminals}</div>
                <div className="stat-meta">{a.note}</div>
                <div className="stat-meta">
                  {a.lat.toFixed(4)}°, {a.lon.toFixed(4)}° &bull;{' '}
                  {calcApproxDistanceKm(currentLocation.lat, currentLocation.lon, a.lat, a.lon)} km away
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button type="button" className="icon-btn" onClick={() => onSelectOnMap(a)}>
                    <MapPin size={14} /> View on Map
                  </button>
                  <button type="button" className="icon-btn icon-btn-primary" onClick={() => onPlanRouteTo(a)}>
                    <Route size={14} /> Route Here
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {mode === 'metro' && (
          <div className="list-stack" style={{ gap: 16 }}>
            {KOLKATA_METRO_LINES.map((line) => {
              const filteredStations = line.stations.filter((st) => !q || st.name.toLowerCase().includes(q));
              if (!filteredStations.length) return null;
              return (
                <div key={line.id} className="stat-card" style={{ boxShadow: 'none' }}>
                  <div className="stat-label">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: line.color,
                          display: 'inline-block',
                        }}
                      />
                      {line.name}
                    </span>
                    <span className="stat-meta">{line.route}</span>
                  </div>
                  <div className="grid-2" style={{ marginTop: 8 }}>
                    {filteredStations.map((st) => (
                      <div key={st.name} className="list-row">
                        <div>
                          <strong>{st.name}</strong>
                          {st.interchange && (
                            <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              Interchange: {st.interchange}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => onSelectOnMap({ ...st, state: 'West Bengal', country: 'India' })}
                        >
                          <MapPin size={13} /> Map
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'bus' && (
          <div className="grid-2">
            {KOLKATA_BUS_TERMINALS.filter(
              (b) => !q || b.name.toLowerCase().includes(q) || b.area.toLowerCase().includes(q)
            ).map((b) => (
              <div key={b.id} className="stat-card" style={{ boxShadow: 'none' }}>
                <div className="stat-label">
                  <span>{b.area}</span>
                  <span className="badge badge-success">{b.operator}</span>
                </div>
                <div className="stat-value" style={{ fontSize: '1.15rem' }}>{b.name}</div>
                <div className="stat-meta">{b.note}</div>
                <div className="stat-meta">
                  {b.lat.toFixed(4)}°, {b.lon.toFixed(4)}° &bull;{' '}
                  {calcApproxDistanceKm(currentLocation.lat, currentLocation.lon, b.lat, b.lon)} km away
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button type="button" className="icon-btn" onClick={() => onSelectOnMap(b)}>
                    <MapPin size={14} /> View on Map
                  </button>
                  <button type="button" className="icon-btn icon-btn-primary" onClick={() => onPlanRouteTo(b)}>
                    <Route size={14} /> Route Here
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {mode === 'auto' && (
          <div className="grid-2">
            {KOLKATA_AUTO_STANDS.filter((st) => {
              const matchesQuery =
                !q || st.name.toLowerCase().includes(q) || st.routes.toLowerCase().includes(q);
              const matchesCat = autoFilter === 'All' || st.category.includes(autoFilter);
              return matchesQuery && matchesCat;
            }).map((st) => (
              <div key={st.id} className="stat-card" style={{ boxShadow: 'none' }}>
                <div className="stat-label">
                  <span>{st.category}</span>
                  <span className="badge badge-warning">
                    {calcApproxDistanceKm(currentLocation.lat, currentLocation.lon, st.lat, st.lon)} km
                  </span>
                </div>
                <div className="stat-value" style={{ fontSize: '1.1rem' }}>{st.name}</div>
                <div className="stat-meta">Common routes: {st.routes}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button type="button" className="icon-btn" onClick={() => onSelectOnMap(st)}>
                    <MapPin size={14} /> View on Map
                  </button>
                  <button type="button" className="icon-btn icon-btn-primary" onClick={() => onPlanRouteTo(st)}>
                    <Route size={14} /> Directions
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
