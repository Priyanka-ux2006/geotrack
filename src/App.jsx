import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bus,
  CarTaxiFront,
  Clock,
  CloudRain,
  Compass,
  Droplets,
  Gauge,
  History,
  Languages,
  LayoutDashboard,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Plane,
  RefreshCw,
  Route,
  Search,
  Settings,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
  TrainFront,
  TramFront,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import GeoMap from './components/GeoMap';
import WeatherIcon from './components/WeatherIcon';
import WeatherThemeBg from './components/WeatherThemeBg';
import TransitHubPanel from './components/TransitHubPanel';
import VoiceTranslator from './components/VoiceTranslator';
import {
  fetchRoutes,
  fetchWeatherData,
  formatDistance,
  formatDuration,
  formatTemp,
  formatTimeShort,
  getWeatherLabel,
  getWeatherTheme,
  getWindDirectionLabel,
  isSevereWeather,
  reverseGeocode,
  searchLocations,
} from './services/api';
import './App.css';

const DEFAULT_LOCATION = {
  name: 'Kolkata',
  state: 'West Bengal',
  country: 'India',
  lat: 22.5726,
  lon: 88.3639,
  accuracy: null,
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Home Dashboard', icon: LayoutDashboard },
  { id: 'location', label: 'Live Location', icon: MapPin },
  { id: 'railway', label: 'Railway Tracking', icon: TrainFront },
  { id: 'airport', label: 'Airport Tracking', icon: Plane },
  { id: 'metro', label: 'Metro Tracking', icon: TramFront },
  { id: 'bus', label: 'Bus Terminals', icon: Bus },
  { id: 'auto', label: 'Auto Stands', icon: CarTaxiFront },
  { id: 'traffic', label: 'Traffic Monitor', icon: Activity },
  { id: 'weather', label: 'Weather Forecast', icon: CloudRain },
  { id: 'routes', label: 'Route Planner', icon: Route },
  { id: 'translator', label: 'Voice Translator', icon: Languages },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Settings & persisted state
  const [theme, setTheme] = useState(() => loadStorage('geotrack_theme', 'dark'));
  const [unit, setUnit] = useState(() => loadStorage('geotrack_unit', 'C'));
  const [autoRefresh, setAutoRefresh] = useState(() => loadStorage('geotrack_autorefresh', true));
  const [allowHistory, setAllowHistory] = useState(() => loadStorage('geotrack_allow_history', true));
  const [tomtomKey, setTomtomKey] = useState(() => loadStorage('geotrack_tomtom_key', ''));
  const [openWeatherKey] = useState(() => loadStorage('geotrack_openweather_key', ''));
  const [weatherLayer, setWeatherLayer] = useState('none');
  const [favourites, setFavourites] = useState(() => loadStorage('geotrack_favourites', []));
  const [history, setHistory] = useState(() => loadStorage('geotrack_history', []));

  // Location & GPS state
  const [location, setLocation] = useState(() => loadStorage('geotrack_last_loc', DEFAULT_LOCATION));
  const [isTracking, setIsTracking] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const watchIdRef = useRef(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Weather state
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  // Route planner state
  const [routeStartText, setRouteStartText] = useState('');
  const [routeEndText, setRouteEndText] = useState('');
  const [destination, setDestination] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [activeRouteId, setActiveRouteId] = useState('');
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');

  // Persist settings
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('geotrack_theme', JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('geotrack_unit', JSON.stringify(unit));
  }, [unit]);

  useEffect(() => {
    localStorage.setItem('geotrack_autorefresh', JSON.stringify(autoRefresh));
  }, [autoRefresh]);

  useEffect(() => {
    localStorage.setItem('geotrack_allow_history', JSON.stringify(allowHistory));
  }, [allowHistory]);

  useEffect(() => {
    localStorage.setItem('geotrack_tomtom_key', JSON.stringify(tomtomKey));
  }, [tomtomKey]);

  useEffect(() => {
    localStorage.setItem('geotrack_favourites', JSON.stringify(favourites));
  }, [favourites]);

  useEffect(() => {
    localStorage.setItem('geotrack_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('geotrack_last_loc', JSON.stringify(location));
  }, [location]);

  // Add to history helper
  const recordHistory = useCallback(
    (loc) => {
      if (!allowHistory) return;
      setHistory((prev) => {
        const entry = {
          id: `${Date.now()}`,
          name: loc.name,
          state: loc.state,
          country: loc.country,
          lat: loc.lat,
          lon: loc.lon,
          timestamp: new Date().toISOString(),
        };
        const deduped = prev.filter((item) => item.name !== loc.name || Math.abs(item.lat - loc.lat) > 0.01);
        return [entry, ...deduped].slice(0, 12);
      });
    },
    [allowHistory]
  );

  // Fetch weather
  const loadWeather = useCallback(async (lat, lon) => {
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const data = await fetchWeatherData(lat, lon);
      setWeather(data);
      setLastUpdated(new Date());
    } catch (err) {
      setWeatherError(err.message || 'Unable to load weather data.');
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(location.lat, location.lon);
  }, [location.lat, location.lon, loadWeather]);

  // Auto-refresh weather every 5 minutes if enabled
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => {
      loadWeather(location.lat, location.lon);
    }, 300000);
    return () => clearInterval(id);
  }, [autoRefresh, location.lat, location.lon, loadWeather]);

  // Stop GPS watcher on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Detect live GPS location once
  const detectCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        const accuracy = Math.round(pos.coords.accuracy || 0);
        const meta = await reverseGeocode(lat, lon);
        const nextLoc = { ...meta, lat, lon, accuracy };
        setLocation(nextLoc);
        recordHistory(nextLoc);
        setGpsLoading(false);
      },
      (err) => {
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Please allow GPS access in your browser settings.'
            : 'Unable to detect your GPS location right now. You can search manually.'
        );
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }, [recordHistory]);

  // Toggle live continuous GPS tracking
  function toggleLiveTracking() {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    if (isTracking) {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsTracking(false);
      return;
    }
    setGpsError('');
    setIsTracking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        const accuracy = Math.round(pos.coords.accuracy || 0);
        const meta = await reverseGeocode(lat, lon);
        setLocation({ ...meta, lat, lon, accuracy });
      },
      () => {
        setGpsError('Live GPS tracking interrupted or permission denied.');
        setIsTracking(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  }

  // Handle top search
  async function handleSearchSubmit(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setWeatherError('');
    try {
      const results = await searchLocations(searchQuery);
      if (!results.length) {
        setSearchResults([]);
        setWeatherError(`No locations found for "${searchQuery.trim()}".`);
        return;
      }
      setSearchResults(results);
    } catch (err) {
      setWeatherError(err.message || 'Location search failed.');
    } finally {
      setSearchLoading(false);
    }
  }

  function handleSelectLocation(loc) {
    const next = {
      name: loc.name,
      state: loc.state || '',
      country: loc.country || '',
      lat: loc.lat,
      lon: loc.lon,
      accuracy: null,
    };
    setLocation(next);
    recordHistory(next);
    setSearchResults([]);
    setSearchQuery('');
  }

  function toggleFavourite(loc) {
    setFavourites((prev) => {
      const exists = prev.some((item) => item.name === loc.name && Math.abs(item.lat - loc.lat) < 0.01);
      if (exists) {
        return prev.filter((item) => !(item.name === loc.name && Math.abs(item.lat - loc.lat) < 0.01));
      }
      return [{ name: loc.name, state: loc.state, country: loc.country, lat: loc.lat, lon: loc.lon }, ...prev];
    });
  }

  const isFavourite = favourites.some(
    (item) => item.name === location.name && Math.abs(item.lat - location.lat) < 0.01
  );

  // Route planner submit
  async function handleCalculateRoutes(e) {
    e.preventDefault();
    setRouteError('');
    setRouteLoading(true);
    try {
      let originObj = location;
      if (routeStartText.trim()) {
        const startMatches = await searchLocations(routeStartText);
        if (!startMatches.length) {
          throw new Error(`Starting location "${routeStartText.trim()}" not found.`);
        }
        originObj = startMatches[0];
        setLocation({ ...originObj, accuracy: null });
      }

      if (!routeEndText.trim()) {
        throw new Error('Please enter a destination.');
      }
      const endMatches = await searchLocations(routeEndText);
      if (!endMatches.length) {
        throw new Error(`Destination "${routeEndText.trim()}" not found.`);
      }
      const destObj = endMatches[0];
      setDestination(destObj);

      const calculated = await fetchRoutes(originObj, destObj);
      setRoutes(calculated);
      setActiveRouteId(calculated[0].id);
    } catch (err) {
      setRouteError(err.message || 'Unable to calculate routes.');
    } finally {
      setRouteLoading(false);
    }
  }

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;
  const severeAlert = current ? isSevereWeather(current.weather_code, current.wind_speed_10m) : false;
  const activeWeatherTheme = current ? getWeatherTheme(current.weather_code, current.is_day) : 'sunny';
  const activeRoute = routes.find((r) => r.id === activeRouteId) || routes[0] || null;
  const locationLabel = [location.name, location.state, location.country].filter(Boolean).join(', ');

  // Next 24 hours starting from current hour
  const hourlySlice = (() => {
    if (!hourly?.time) return [];
    const nowMs = Date.now();
    const startIdx = hourly.time.findIndex((t) => new Date(t).getTime() >= nowMs - 3600000);
    const idx = startIdx >= 0 ? startIdx : 0;
    return hourly.time.slice(idx, idx + 24).map((time, i) => ({
      time,
      temp: hourly.temperature_2m[idx + i],
      humidity: hourly.relative_humidity_2m[idx + i],
      rainProb: hourly.precipitation_probability[idx + i],
      code: hourly.weather_code[idx + i],
      wind: hourly.wind_speed_10m[idx + i],
    }));
  })();

  return (
    <>
      <WeatherThemeBg themeKey={activeWeatherTheme} />
      <div className="geotrack-layout">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Compass size={22} />
          </div>
          <div>
            <div className="brand-title">GeoTrack</div>
            <div className="brand-sub">Location, Traffic &amp; Weather</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="last-updated-box">
            <Clock size={14} />
            <span>
              Updated:{' '}
              {lastUpdated
                ? lastUpdated.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                : 'Loading...'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation menu"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <div className="search-wrap">
              <form className="search-bar" onSubmit={handleSearchSubmit}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search city, area, or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  type="submit"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--accent)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                  }}
                >
                  {searchLoading ? '...' : 'Search'}
                </button>
              </form>

              {searchResults.length > 0 && (
                <div className="search-dropdown" role="listbox">
                  {searchResults.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="search-option"
                      onClick={() => handleSelectLocation(item)}
                    >
                      <span>
                        <strong>{item.name}</strong>
                        <span className="search-option-sub">
                          {[item.state, item.country].filter(Boolean).length
                            ? ` — ${[item.state, item.country].filter(Boolean).join(', ')}`
                            : ''}
                        </span>
                      </span>
                      <span className="search-option-sub">
                        {item.lat.toFixed(2)}, {item.lon.toFixed(2)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="topbar-right">
            <div id="google_translate_element" className="translate-widget" title="Translate GeoTrack for tourists" />

            <button
              type="button"
              className="icon-btn icon-btn-primary"
              onClick={detectCurrentLocation}
              disabled={gpsLoading}
              title="Use current GPS location"
            >
              <MapPin size={15} />
              <span className="btn-label-hide-sm">{gpsLoading ? 'Locating...' : 'My Location'}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => loadWeather(location.lat, location.lon)}
              disabled={weatherLoading}
              title="Refresh weather data"
            >
              <RefreshCw size={15} className={weatherLoading ? 'spin' : ''} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title="Toggle dark/light mode"
              aria-label="Toggle dark/light mode"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>

        <main className="content-body">
          {gpsError && (
            <div className="banner banner-warning">
              <div className="banner-left">
                <AlertTriangle size={16} />
                <span>{gpsError}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setGpsError('')}>
                Dismiss
              </button>
            </div>
          )}

          {weatherError && (
            <div className="banner banner-error">
              <div className="banner-left">
                <AlertTriangle size={16} />
                <span>{weatherError}</span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setWeatherError('')}>
                Dismiss
              </button>
            </div>
          )}

          {severeAlert && (
            <div className="banner banner-warning">
              <div className="banner-left">
                <AlertTriangle size={16} />
                <span>
                  Severe weather alert for <strong>{location.name}</strong>: {getWeatherLabel(current.weather_code)}{' '}
                  with wind speeds around {Math.round(current.wind_speed_10m)} km/h.
                </span>
              </div>
            </div>
          )}

          {/* 1. HOME DASHBOARD */}
          {activeTab === 'dashboard' && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">{location.name}</h1>
                  <p className="page-subtitle">
                    {locationLabel} &bull; {location.lat.toFixed(4)}°, {location.lon.toFixed(4)}°
                    {location.accuracy ? ` (GPS ±${location.accuracy} m)` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => toggleFavourite(location)}
                >
                  <Star size={15} fill={isFavourite ? 'currentColor' : 'none'} />
                  {isFavourite ? 'Saved' : 'Save Location'}
                </button>
              </div>

              <div className="grid-4">
                <div className="stat-card">
                  <div className="stat-label">
                    <span>Temperature</span>
                    <Thermometer size={16} />
                  </div>
                  <div className="stat-value">
                    {current ? formatTemp(current.temperature_2m, unit) : '--'}
                  </div>
                  <div className="stat-meta">
                    {current ? getWeatherLabel(current.weather_code) : 'Loading...'}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-label">
                    <span>Humidity</span>
                    <Droplets size={16} />
                  </div>
                  <div className="stat-value">
                    {current ? `${Math.round(current.relative_humidity_2m)}%` : '--'}
                  </div>
                  <div className="stat-meta">
                    Pressure: {current ? `${Math.round(current.surface_pressure)} hPa` : '--'}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-label">
                    <span>Wind Speed</span>
                    <Wind size={16} />
                  </div>
                  <div className="stat-value">
                    {current ? `${Math.round(current.wind_speed_10m)} km/h` : '--'}
                  </div>
                  <div className="stat-meta">
                    Direction: {current ? getWindDirectionLabel(current.wind_direction_10m) : '--'}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-label">
                    <span>Traffic Status</span>
                    <Activity size={16} />
                  </div>
                  <div className="stat-value" style={{ fontSize: '1.35rem', paddingTop: 4 }}>
                    {tomtomKey.trim() ? 'Live Flow Active' : 'Provider Needed'}
                  </div>
                  <div className="stat-meta">
                    {activeRoute
                      ? `${formatDistance(activeRoute.distance)} • ${formatDuration(activeRoute.duration)}`
                      : tomtomKey.trim()
                        ? 'TomTom tile overlay enabled'
                        : 'Add TomTom key in Settings'}
                  </div>
                </div>
              </div>

              <div className="grid-dashboard">
                <section className="card">
                  <div className="card-header">
                    <h2 className="card-title">
                      <MapPin size={18} />
                      Live Location &amp; Route Map
                    </h2>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setActiveTab('routes')}
                    >
                      <Route size={14} />
                      Plan Route
                    </button>
                  </div>
                  <GeoMap
                    location={location}
                    destination={destination}
                    routes={routes}
                    activeRouteId={activeRouteId}
                    showTraffic={Boolean(tomtomKey.trim())}
                    tomtomKey={tomtomKey}
                    openWeatherKey={openWeatherKey}
                    weatherLayer={weatherLayer}
                    theme={theme}
                    height={380}
                  />
                </section>

                <section className="card">
                  <div className="card-header">
                    <h2 className="card-title">
                      <CloudRain size={18} />
                      7-Day Summary
                    </h2>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setActiveTab('weather')}
                    >
                      Full Forecast
                    </button>
                  </div>
                  <div className="forecast-list">
                    {daily?.time?.slice(0, 7).map((dateStr, i) => (
                      <div
                        key={dateStr}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '88px 28px 1fr 78px',
                          alignItems: 'center',
                          gap: 8,
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: 'var(--bg-surface-2)',
                          border: '1px solid var(--border)',
                          fontSize: '0.84rem',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>
                          {i === 0
                            ? 'Today'
                            : new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short' })}
                        </span>
                        <WeatherIcon code={daily.weather_code[i]} size={18} />
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                          {daily.precipitation_probability_max[i]}% rain
                        </span>
                        <span style={{ textAlign: 'right', fontWeight: 600 }}>
                          {formatTemp(daily.temperature_2m_max[i], unit)}{' '}
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                            {formatTemp(daily.temperature_2m_min[i], unit)}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </>
          )}

          {/* 2. LIVE LOCATION */}
          {activeTab === 'location' && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Live Location</h1>
                  <p className="page-subtitle">Real-time GPS coordinates, address lookup, saved places &amp; history</p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="icon-btn icon-btn-primary" onClick={detectCurrentLocation}>
                    <MapPin size={15} />
                    Return to Current Location
                  </button>
                  <button type="button" className="icon-btn" onClick={toggleLiveTracking}>
                    <Navigation size={15} />
                    {isTracking ? 'Stop Live Tracking' : 'Start Live Tracking'}
                  </button>
                </div>
              </div>

              <div className="card">
                <div className="grid-4" style={{ marginBottom: 16 }}>
                  <div className="stat-card" style={{ boxShadow: 'none' }}>
                    <div className="stat-label">City / Area</div>
                    <div className="stat-value" style={{ fontSize: '1.25rem' }}>{location.name}</div>
                  </div>
                  <div className="stat-card" style={{ boxShadow: 'none' }}>
                    <div className="stat-label">State / Region</div>
                    <div className="stat-value" style={{ fontSize: '1.25rem' }}>{location.state || '--'}</div>
                  </div>
                  <div className="stat-card" style={{ boxShadow: 'none' }}>
                    <div className="stat-label">Country</div>
                    <div className="stat-value" style={{ fontSize: '1.25rem' }}>{location.country || '--'}</div>
                  </div>
                  <div className="stat-card" style={{ boxShadow: 'none' }}>
                    <div className="stat-label">Coordinates</div>
                    <div className="stat-value" style={{ fontSize: '1.05rem' }}>
                      {location.lat.toFixed(4)}, {location.lon.toFixed(4)}
                    </div>
                  </div>
                </div>

                <GeoMap
                  location={location}
                  destination={destination}
                  routes={routes}
                  activeRouteId={activeRouteId}
                  theme={theme}
                  height={440}
                />
              </div>

              <div className="grid-2">
                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">
                      <Star size={17} />
                      Favourite Locations
                    </h2>
                    <button type="button" className="icon-btn" onClick={() => toggleFavourite(location)}>
                      {isFavourite ? 'Remove Current' : 'Save Current'}
                    </button>
                  </div>
                  {favourites.length === 0 ? (
                    <p className="card-subtitle">No saved locations yet. Click Save Current to bookmark one.</p>
                  ) : (
                    <div className="list-stack">
                      {favourites.map((item) => (
                        <div key={`${item.name}-${item.lat}`} className="list-row">
                          <button
                            type="button"
                            onClick={() => handleSelectLocation(item)}
                            style={{ border: 'none', background: 'transparent', color: 'var(--text-primary)', textAlign: 'left', flex: 1 }}
                          >
                            <strong>{item.name}</strong>{' '}
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                              {[item.state, item.country].filter(Boolean).join(', ')}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => toggleFavourite(item)}
                            aria-label="Remove favourite"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card">
                  <div className="card-header">
                    <h2 className="card-title">
                      <History size={17} />
                      Travel History
                    </h2>
                    {history.length > 0 && (
                      <button type="button" className="icon-btn" onClick={() => setHistory([])}>
                        Clear
                      </button>
                    )}
                  </div>
                  {!allowHistory ? (
                    <p className="card-subtitle">Travel history is disabled in Settings.</p>
                  ) : history.length === 0 ? (
                    <p className="card-subtitle">Locations you visit or search will appear here.</p>
                  ) : (
                    <div className="list-stack">
                      {history.map((item) => (
                        <div key={item.id} className="list-row">
                          <button
                            type="button"
                            onClick={() => handleSelectLocation(item)}
                            style={{ border: 'none', background: 'transparent', color: 'var(--text-primary)', textAlign: 'left', flex: 1 }}
                          >
                            <strong>{item.name}</strong>
                            <span style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {new Date(item.timestamp).toLocaleString()}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* 2B. MULTI-MODAL TRANSIT PANELS */}
          {['railway', 'airport', 'metro', 'bus', 'auto'].includes(activeTab) && (
            <TransitHubPanel
              mode={activeTab}
              currentLocation={location}
              onSelectOnMap={(item) => {
                handleSelectLocation({
                  name: item.name,
                  state: item.state || 'West Bengal',
                  country: item.country || 'India',
                  lat: item.lat,
                  lon: item.lon,
                });
                setActiveTab('location');
              }}
              onPlanRouteTo={(item) => {
                setRouteEndText(`${item.name}, Kolkata`);
                setDestination({
                  name: item.name,
                  lat: item.lat,
                  lon: item.lon,
                });
                setActiveTab('routes');
              }}
            />
          )}

          {/* 3. TRAFFIC MONITOR */}
          {activeTab === 'traffic' && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Traffic Monitor</h1>
                  <p className="page-subtitle">Real-time road congestion overlay &amp; route comparison</p>
                </div>
                <span className={`badge ${tomtomKey.trim() ? 'badge-success' : 'badge-warning'}`}>
                  {tomtomKey.trim() ? 'TomTom Live Traffic Connected' : 'TomTom API Key Required for Live Flow'}
                </span>
              </div>

              {!tomtomKey.trim() && (
                <div className="banner banner-info">
                  <div className="banner-left">
                    <Activity size={16} />
                    <span>
                      To comply with real-data-only standards (no fake congestion), live road traffic flow colors require a
                      free <strong>TomTom Traffic API key</strong>. Add it in Settings to enable the live overlay on the map.
                    </span>
                  </div>
                  <button type="button" className="icon-btn icon-btn-primary" onClick={() => setActiveTab('settings')}>
                    Open Settings
                  </button>
                </div>
              )}

              <div className="card">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  {[
                    { id: 'precipitation_new', label: 'Precipitation' },
                    { id: 'clouds_new', label: 'Clouds' },
                    { id: 'temp_new', label: 'Temperature' },
                    { id: 'wind_new', label: 'Wind' },
                    { id: 'none', label: 'None' },
                  ].map((layer) => (
                    <button
                      key={layer.id}
                      type="button"
                      className={`icon-btn ${weatherLayer === layer.id ? 'icon-btn-primary' : ''}`}
                      onClick={() => setWeatherLayer(layer.id)}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>
                <GeoMap
                  location={location}
                  destination={destination}
                  routes={routes}
                  activeRouteId={activeRouteId}
                  showTraffic={true}
                  tomtomKey={tomtomKey}
                  openWeatherKey={openWeatherKey}
                  weatherLayer={weatherLayer}
                  theme={theme}
                  height={480}
                />
                <div className="traffic-legend">
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: '#22c55e' }} />
                    Green: Smooth traffic
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: '#eab308' }} />
                    Yellow: Moderate traffic
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: '#f97316' }} />
                    Orange: Heavy traffic
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot" style={{ background: '#ef4444' }} />
                    Red: Severe congestion
                  </span>
                </div>
              </div>
            </>
          )}

          {/* 4. WEATHER FORECAST */}
          {activeTab === 'weather' && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Weather Forecast</h1>
                  <p className="page-subtitle">
                    {locationLabel} &bull; Powered by Open-Meteo real-time atmospheric data
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`icon-btn ${unit === 'C' ? 'icon-btn-primary' : ''}`}
                    onClick={() => setUnit('C')}
                  >
                    °C
                  </button>
                  <button
                    type="button"
                    className={`icon-btn ${unit === 'F' ? 'icon-btn-primary' : ''}`}
                    onClick={() => setUnit('F')}
                  >
                    °F
                  </button>
                </div>
              </div>

              {current && (
                <div className="grid-4">
                  <div className="stat-card">
                    <div className="stat-label">
                      <span>Current</span>
                      <WeatherIcon code={current.weather_code} size={20} />
                    </div>
                    <div className="stat-value">{formatTemp(current.temperature_2m, unit)}</div>
                    <div className="stat-meta">
                      Feels like {formatTemp(current.apparent_temperature, unit)} &bull;{' '}
                      {daily ? `${formatTemp(daily.temperature_2m_min[0], unit)} / ${formatTemp(daily.temperature_2m_max[0], unit)}` : ''}
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">
                      <span>Pressure</span>
                      <Gauge size={16} />
                    </div>
                    <div className="stat-value">{Math.round(current.surface_pressure)} hPa</div>
                    <div className="stat-meta">Humidity: {Math.round(current.relative_humidity_2m)}%</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">
                      <span>Wind</span>
                      <Wind size={16} />
                    </div>
                    <div className="stat-value">{Math.round(current.wind_speed_10m)} km/h</div>
                    <div className="stat-meta">Direction: {getWindDirectionLabel(current.wind_direction_10m)}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">
                      <span>Sun Cycle</span>
                      <Sunrise size={16} />
                    </div>
                    <div className="stat-meta" style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                      <Sunrise size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      {daily ? formatTimeShort(daily.sunrise[0]) : '--'}
                    </div>
                    <div className="stat-meta" style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                      <Sunset size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                      {daily ? formatTimeShort(daily.sunset[0]) : '--'}
                    </div>
                  </div>
                </div>
              )}

              <section className="card">
                <div className="card-header">
                  <h2 className="card-title">Next 24 Hours</h2>
                </div>
                <div className="hourly-strip">
                  {hourlySlice.map((h) => (
                    <div key={h.time} className="hourly-item">
                      <span className="hourly-time">{formatTimeShort(h.time)}</span>
                      <WeatherIcon code={h.code} size={22} />
                      <span className="hourly-temp">{formatTemp(h.temp, unit)}</span>
                      <span className="hourly-meta">{h.rainProb ?? 0}% rain</span>
                      <span className="hourly-meta">{Math.round(h.wind)} km/h</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="card">
                <div className="card-header">
                  <h2 className="card-title">7-Day Forecast</h2>
                </div>
                <div className="forecast-list">
                  {daily?.time?.map((dateStr, i) => (
                    <div key={dateStr} className="forecast-row">
                      <div className="forecast-day-col">
                        {i === 0
                          ? 'Today'
                          : new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' })}
                        <span className="forecast-date-col">{dateStr}</span>
                      </div>
                      <WeatherIcon code={daily.weather_code[i]} size={22} />
                      <span>{getWeatherLabel(daily.weather_code[i])}</span>
                      <span className="forecast-hide-md" style={{ color: 'var(--text-secondary)' }}>
                        {daily.precipitation_probability_max[i]}% rain
                      </span>
                      <span className="forecast-hide-md" style={{ color: 'var(--text-secondary)' }}>
                        {Math.round(daily.relative_humidity_2m_mean?.[i] ?? 0)}% hum
                      </span>
                      <div className="forecast-temp-range">
                        {formatTemp(daily.temperature_2m_max[i], unit)}
                        <span>{formatTemp(daily.temperature_2m_min[i], unit)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* 5. ROUTE PLANNER */}
          {activeTab === 'routes' && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Smart Route Planner</h1>
                  <p className="page-subtitle">Real driving distance, ETA &amp; alternative routes via OSRM</p>
                </div>
              </div>

              <div className="card">
                <form className="route-form" onSubmit={handleCalculateRoutes}>
                  <input
                    type="text"
                    className="text-input"
                    placeholder={`Starting point (default: ${location.name})`}
                    value={routeStartText}
                    onChange={(e) => setRouteStartText(e.target.value)}
                  />
                  <input
                    type="text"
                    className="text-input"
                    placeholder="Destination city, landmark, or address..."
                    value={routeEndText}
                    onChange={(e) => setRouteEndText(e.target.value)}
                  />
                  <button type="submit" className="icon-btn icon-btn-primary" disabled={routeLoading}>
                    <Navigation size={15} />
                    {routeLoading ? 'Calculating...' : 'Find Routes'}
                  </button>
                </form>

                {routeError && (
                  <div className="banner banner-error" style={{ marginBottom: 14 }}>
                    <div className="banner-left">
                      <AlertTriangle size={16} />
                      <span>{routeError}</span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={(e) => handleCalculateRoutes(e)}
                    >
                      Retry
                    </button>
                  </div>
                )}

                {routes.length > 0 && (
                  <div className="grid-3" style={{ marginBottom: 16 }}>
                    {routes.map((route) => {
                      const isActive = route.id === activeRouteId;
                      const eta = new Date(Date.now() + route.duration * 1000).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      return (
                        <button
                          key={route.id}
                          type="button"
                          className={`route-card ${isActive ? 'active' : ''}`}
                          onClick={() => setActiveRouteId(route.id)}
                          style={{ textAlign: 'left', color: 'var(--text-primary)' }}
                        >
                          <div className="route-card-top">
                            <span>{route.label}</span>
                            {isActive && <span className="badge badge-success">Selected</span>}
                          </div>
                          <div className="route-card-stats">
                            <span>{formatDistance(route.distance)}</span>
                            <span>{formatDuration(route.duration)}</span>
                            <span>ETA {eta}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <GeoMap
                  location={location}
                  destination={destination}
                  routes={routes}
                  activeRouteId={activeRouteId}
                  showTraffic={Boolean(tomtomKey.trim())}
                  tomtomKey={tomtomKey}
                  theme={theme}
                  height={440}
                />
              </div>
            </>
          )}

          {/* 5B. VOICE TRANSLATOR */}
          {activeTab === 'translator' && <VoiceTranslator />}

          {/* 6. SETTINGS */}
          {activeTab === 'settings' && (
            <>
              <div className="page-header">
                <div>
                  <h1 className="page-title">Settings</h1>
                  <p className="page-subtitle">Customize theme, units, privacy &amp; optional live traffic provider</p>
                </div>
              </div>

              <div className="card">
                <div className="setting-row">
                  <div>
                    <div className="setting-title">Appearance</div>
                    <div className="setting-desc">Switch between dark and light interface modes</div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  >
                    {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                    {theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
                  </button>
                </div>

                <div className="setting-row">
                  <div>
                    <div className="setting-title">Temperature Unit</div>
                    <div className="setting-desc">Display temperatures in Celsius or Fahrenheit</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`icon-btn ${unit === 'C' ? 'icon-btn-primary' : ''}`}
                      onClick={() => setUnit('C')}
                    >
                      Celsius (°C)
                    </button>
                    <button
                      type="button"
                      className={`icon-btn ${unit === 'F' ? 'icon-btn-primary' : ''}`}
                      onClick={() => setUnit('F')}
                    >
                      Fahrenheit (°F)
                    </button>
                  </div>
                </div>

                <div className="setting-row">
                  <div>
                    <div className="setting-title">Auto-Refresh Weather</div>
                    <div className="setting-desc">Automatically refresh weather data every 5 minutes</div>
                  </div>
                  <button
                    type="button"
                    className={`icon-btn ${autoRefresh ? 'icon-btn-primary' : ''}`}
                    onClick={() => setAutoRefresh((v) => !v)}
                  >
                    {autoRefresh ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <div className="setting-row">
                  <div>
                    <div className="setting-title">Travel History Permission</div>
                    <div className="setting-desc">Save searched and visited locations locally in your browser</div>
                  </div>
                  <button
                    type="button"
                    className={`icon-btn ${allowHistory ? 'icon-btn-primary' : ''}`}
                    onClick={() => setAllowHistory((v) => !v)}
                  >
                    {allowHistory ? 'Allowed' : 'Disabled'}
                  </button>
                </div>

                <div className="setting-row" style={{ alignItems: 'flex-start', flexDirection: 'column' }}>
                  <div>
                    <div className="setting-title">TomTom Live Traffic API Key (Optional)</div>
                    <div className="setting-desc">
                      Enter a free TomTom API key to overlay real-time road congestion flow tiles on the Leaflet map.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 460 }}>
                    <input
                      type="password"
                      className="text-input"
                      placeholder="Paste TomTom API key..."
                      value={tomtomKey}
                      onChange={(e) => setTomtomKey(e.target.value)}
                    />
                    {tomtomKey && (
                      <button type="button" className="icon-btn" onClick={() => setTomtomKey('')}>
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
      </div>
    </>
  );
}
