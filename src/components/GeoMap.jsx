import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize2, Minimize2 } from 'lucide-react';
import {
  KOLKATA_AIRPORTS,
  KOLKATA_AUTO_STANDS,
  KOLKATA_BUS_TERMINALS,
  KOLKATA_METRO_LINES,
  KOLKATA_RAILWAY_STATIONS,
} from '../data/kolkataTransit';

function createPinIcon(color = '#38bdf8', pulse = false) {
  return L.divIcon({
    className: 'geotrack-pin-wrapper',
    html: `<div class="geotrack-pin ${pulse ? 'geotrack-pin-pulse' : ''}" style="--pin-color:${color}"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export default function GeoMap({
  location,
  destination,
  routes = [],
  activeRouteId,
  showTraffic = false,
  tomtomKey = '',
  openWeatherKey = '',
  weatherLayer = 'none',
  theme = 'dark',
  height = 420,
}) {
  const wrapRef = useRef(null);
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const baseLayerRef = useRef(null);
  const trafficLayerRef = useRef(null);
  const weatherLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const routesLayerRef = useRef(null);
  const transitLayerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeLayers, setActiveLayers] = useState({
    railway: false,
    airport: false,
    metro: false,
    bus: false,
    auto: false,
  });

  const safeLat = Number.isFinite(Number(location?.lat)) ? Number(location.lat) : 22.5726;
  const safeLon = Number.isFinite(Number(location?.lon)) ? Number(location.lon) : 88.3639;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [safeLat, safeLon],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
    });

    // Always start with reliable OpenStreetMap base tiles
    baseLayerRef.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      zIndex: 1,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    routesLayerRef.current = L.layerGroup().addTo(map);
    transitLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Force Leaflet to recalculate container size after layout settles
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 400);

    let observer;
    if (typeof ResizeObserver !== 'undefined' && mapElRef.current) {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(mapElRef.current);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      baseLayerRef.current = null;
      trafficLayerRef.current = null;
      weatherLayerRef.current = null;
    };
  }, []);

  // Update optional TomTom real-time traffic flow overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (trafficLayerRef.current) {
      map.removeLayer(trafficLayerRef.current);
      trafficLayerRef.current = null;
    }

    if (showTraffic && tomtomKey && tomtomKey.trim()) {
      trafficLayerRef.current = L.tileLayer(
        `https://api.tomtom.com/traffic/map/4/tile/flow/relative/{z}/{x}/{y}.png?key=${encodeURIComponent(
          tomtomKey.trim()
        )}`,
        { maxZoom: 19, opacity: 0.85, zIndex: 20 }
      ).addTo(map);
    }
  }, [showTraffic, tomtomKey]);

  // Update optional OpenWeatherMap radar/weather tile overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (weatherLayerRef.current) {
      map.removeLayer(weatherLayerRef.current);
      weatherLayerRef.current = null;
    }

    if (openWeatherKey && openWeatherKey.trim() && weatherLayer && weatherLayer !== 'none') {
      weatherLayerRef.current = L.tileLayer(
        `https://tile.openweathermap.org/map/${weatherLayer}/{z}/{x}/{y}.png?appid=${encodeURIComponent(
          openWeatherKey.trim()
        )}`,
        { maxZoom: 19, opacity: 0.55, zIndex: 10 }
      ).addTo(map);
    }
  }, [openWeatherKey, weatherLayer]);

  // Update markers & center
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const startMarker = L.marker([safeLat, safeLon], {
      icon: createPinIcon('#22c55e', true),
    }).bindPopup(
      `<strong>Start: ${location?.name || 'Current Location'}</strong><br/>${safeLat.toFixed(5)}, ${safeLon.toFixed(5)}`
    );
    startMarker.addTo(layer);

    if (location?.accuracy && location.accuracy < 20000) {
      L.circle([safeLat, safeLon], {
        radius: Math.max(location.accuracy, 50),
        color: '#38bdf8',
        fillColor: '#38bdf8',
        fillOpacity: 0.14,
        weight: 1.5,
      }).addTo(layer);
    }

    if (destination && Number.isFinite(Number(destination.lat)) && Number.isFinite(Number(destination.lon))) {
      L.marker([Number(destination.lat), Number(destination.lon)], {
        icon: createPinIcon('#ef4444', false),
      })
        .bindPopup(`<strong>Destination:</strong> ${destination.name || 'Selected Destination'}`)
        .addTo(layer);
    }

    if (!routes.length) {
      if (destination && Number.isFinite(Number(destination.lat)) && Number.isFinite(Number(destination.lon))) {
        const bounds = L.latLngBounds([
          [safeLat, safeLon],
          [Number(destination.lat), Number(destination.lon)],
        ]);
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 });
      } else {
        map.setView([safeLat, safeLon], Math.max(map.getZoom(), 12), { animate: true });
      }
    }
  }, [safeLat, safeLon, location?.name, location?.accuracy, destination, routes.length]);

  // Render OSRM driving routes
  useEffect(() => {
    const map = mapRef.current;
    const layer = routesLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!routes.length) return;

    const bounds = L.latLngBounds([]);
    const ordered = [...routes].sort((a, b) =>
      a.id === activeRouteId ? 1 : b.id === activeRouteId ? -1 : 0
    );

    ordered.forEach((route) => {
      const isActive = route.id === activeRouteId || (!activeRouteId && route.id === routes[0].id);
      const geoLayer = L.geoJSON(route.geometry, {
        style: {
          color: isActive ? '#22c55e' : '#64748b',
          weight: isActive ? 6 : 4,
          opacity: isActive ? 0.92 : 0.6,
          dashArray: isActive ? undefined : '8 6',
        },
      }).addTo(layer);

      bounds.extend(geoLayer.getBounds());
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 16 });
    }
  }, [routes, activeRouteId]);

  // Render toggleable Kolkata multi-modal transit layers
  useEffect(() => {
    const layer = transitLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (activeLayers.railway) {
      KOLKATA_RAILWAY_STATIONS.forEach((s) => {
        L.marker([s.lat, s.lon], { icon: createPinIcon('#f59e0b', false) })
          .bindPopup(`<strong>Rail: ${s.name} (${s.code})</strong><br/>${s.zone}`)
          .addTo(layer);
      });
    }

    if (activeLayers.airport) {
      KOLKATA_AIRPORTS.forEach((a) => {
        L.marker([a.lat, a.lon], { icon: createPinIcon('#06b6d4', false) })
          .bindPopup(`<strong>Airport: ${a.name} (${a.code})</strong><br/>${a.terminals}`)
          .addTo(layer);
      });
    }

    if (activeLayers.metro) {
      KOLKATA_METRO_LINES.forEach((line) => {
        const latlngs = line.stations.map((st) => [st.lat, st.lon]);
        L.polyline(latlngs, { color: line.color, weight: 4, opacity: 0.85 }).addTo(layer);
        line.stations.forEach((st) => {
          L.circleMarker([st.lat, st.lon], {
            radius: 5,
            color: '#ffffff',
            weight: 1.5,
            fillColor: line.color,
            fillOpacity: 1,
          })
            .bindPopup(`<strong>Metro: ${st.name}</strong><br/>${line.name}`)
            .addTo(layer);
        });
      });
    }

    if (activeLayers.bus) {
      KOLKATA_BUS_TERMINALS.forEach((b) => {
        L.marker([b.lat, b.lon], { icon: createPinIcon('#10b981', false) })
          .bindPopup(`<strong>Bus Terminal: ${b.name}</strong><br/>${b.operator}`)
          .addTo(layer);
      });
    }

    if (activeLayers.auto) {
      KOLKATA_AUTO_STANDS.forEach((st) => {
        L.marker([st.lat, st.lon], { icon: createPinIcon('#eab308', false) })
          .bindPopup(`<strong>Auto Stand: ${st.name}</strong><br/>${st.routes}`)
          .addTo(layer);
      });
    }
  }, [activeLayers]);

  function toggleFullscreen() {
    if (!wrapRef.current) return;
    if (!document.fullscreenElement) {
      wrapRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setTimeout(() => mapRef.current?.invalidateSize(), 150);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const numericHeight = typeof height === 'number' ? `${height}px` : height;

  return (
    <div
      ref={wrapRef}
      className={`geomap-wrap ${theme === 'dark' ? 'geomap-dark' : ''}`}
      style={{ height: isFullscreen ? '100vh' : numericHeight, width: '100%', minHeight: 340 }}
    >
      <div
        ref={mapElRef}
        className="geomap-canvas"
        style={{ width: '100%', height: '100%' }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          zIndex: 400,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        {[
          { key: 'railway', label: 'Rail', color: '#f59e0b' },
          { key: 'airport', label: 'Airport', color: '#06b6d4' },
          { key: 'metro', label: 'Metro', color: '#3b82f6' },
          { key: 'bus', label: 'Bus', color: '#10b981' },
          { key: 'auto', label: 'Auto', color: '#eab308' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() =>
              setActiveLayers((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
            }
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              border: `1px solid ${activeLayers[item.key] ? item.color : 'rgba(148,163,184,0.4)'}`,
              background: activeLayers[item.key] ? item.color : 'rgba(15,23,42,0.82)',
              color: activeLayers[item.key] ? '#090d16' : '#f8fafc',
              fontSize: '0.72rem',
              fontWeight: 600,
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="geomap-fs-btn"
        onClick={toggleFullscreen}
        title={isFullscreen ? 'Exit full screen' : 'Full screen map'}
        aria-label={isFullscreen ? 'Exit full screen' : 'Full screen map'}
      >
        {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      </button>
    </div>
  );
}
