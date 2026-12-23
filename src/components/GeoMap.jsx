import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize2, Minimize2 } from 'lucide-react';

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
  const [isFullscreen, setIsFullscreen] = useState(false);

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
