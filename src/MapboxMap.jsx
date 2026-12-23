import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

const STYLE_MAP = {
  roadmap: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
  traffic: 'mapbox://styles/mapbox/navigation-night-v1',
  directions: 'mapbox://styles/mapbox/navigation-night-v1',
};

export default function MapboxMap({ lat, lon, locationName, mapMode, originCoords, activeRouteDest }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const [token, setToken] = useState(() => localStorage.getItem('geoweather_mapbox_token') || '');
  const [tokenInput, setTokenInput] = useState('');
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    if (!token || !containerRef.current) return;

    mapboxgl.accessToken = token;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: STYLE_MAP[mapMode] || STYLE_MAP.roadmap,
      center: [lon, lat],
      zoom: 12,
      pitch: 45,
      bearing: -12,
      antialias: true,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    const marker = new mapboxgl.Marker({ color: '#10b981' })
      .setLngLat([lon, lat])
      .setPopup(new mapboxgl.Popup({ offset: 25 }).setText(locationName))
      .addTo(map);

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !token) return;
    map.setStyle(STYLE_MAP[mapMode] || STYLE_MAP.roadmap);
  }, [mapMode, token]);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !token) return;

    map.flyTo({ center: [lon, lat], zoom: 12, pitch: 45, essential: true });
    marker.setLngLat([lon, lat]).setPopup(new mapboxgl.Popup({ offset: 25 }).setText(locationName));
  }, [lat, lon, locationName, token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !token || mapMode !== 'directions' || !activeRouteDest) return;

    let cancelled = false;
    setRouteError('');

    async function drawDirections() {
      try {
        const startLng = originCoords ? originCoords.lon : lon;
        const startLat = originCoords ? originCoords.lat : lat;

        const geoRes = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(activeRouteDest)}.json?limit=1&access_token=${encodeURIComponent(token)}`
        );
        const geoData = await geoRes.json();
        const destFeature = geoData.features?.[0];
        if (!destFeature) {
          if (!cancelled) setRouteError(`Could not find "${activeRouteDest}" on Mapbox.`);
          return;
        }
        const [destLng, destLat] = destFeature.center;

        const dirRes = await fetch(
          `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${startLng},${startLat};${destLng},${destLat}?geometries=geojson&access_token=${encodeURIComponent(token)}`
        );
        const dirData = await dirRes.json();
        const routeGeo = dirData.routes?.[0]?.geometry;
        if (!routeGeo) {
          if (!cancelled) setRouteError('No driving route found between these points.');
          return;
        }

        if (cancelled) return;

        const addRouteLayer = () => {
          if (map.getSource('route')) {
            map.getSource('route').setData({ type: 'Feature', geometry: routeGeo });
          } else {
            map.addSource('route', {
              type: 'geojson',
              data: { type: 'Feature', geometry: routeGeo },
            });
            map.addLayer({
              id: 'route',
              type: 'line',
              source: 'route',
              layout: { 'line-join': 'round', 'line-cap': 'round' },
              paint: { 'line-color': '#34d399', 'line-width': 5, 'line-opacity': 0.9 },
            });
          }
          map.fitBounds(
            [
              [Math.min(startLng, destLng), Math.min(startLat, destLat)],
              [Math.max(startLng, destLng), Math.max(startLat, destLat)],
            ],
            { padding: 60 }
          );
        };

        if (map.isStyleLoaded()) {
          addRouteLayer();
        } else {
          map.once('style.load', addRouteLayer);
        }
      } catch {
        if (!cancelled) setRouteError('Failed to fetch Mapbox directions.');
      }
    }

    drawDirections();
    return () => {
      cancelled = true;
    };
  }, [mapMode, activeRouteDest, originCoords, lat, lon, token]);

  if (!token) {
    return (
      <div className="mapbox-token-box">
        <h4>Mapbox Access Token Required</h4>
        <p>
          Paste your free Mapbox public token (starts with <code>pk.</code>) from{' '}
          <a href="https://account.mapbox.com/access-tokens/" target="_blank" rel="noreferrer">
            account.mapbox.com
          </a>{' '}
          to render 3D Mapbox maps and driving traffic routes.
        </p>
        <form
          className="route-bar"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = tokenInput.trim();
            if (!trimmed) return;
            localStorage.setItem('geoweather_mapbox_token', trimmed);
            setToken(trimmed);
          }}
        >
          <input
            type="text"
            className="route-input"
            placeholder="pk.eyJ1..."
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
          />
          <button type="submit" className="route-btn active">
            Activate Mapbox
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {routeError && <div className="mapbox-route-error">{routeError}</div>}
    </div>
  );
}
