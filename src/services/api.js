const WEATHER_CODE_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Light rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Light snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  77: 'Snow grains',
  80: 'Light rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Light snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

export function isValidCoord(lat, lon) {
  const nLat = Number(lat);
  const nLon = Number(lon);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLon) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLon >= -180 &&
    nLon <= 180
  );
}

export function getWeatherLabel(code) {
  return WEATHER_CODE_LABELS[code] || 'Variable conditions';
}

export function getWeatherTheme(code, isDay = 1) {
  if (code === undefined || code === null) return isDay ? 'sunny' : 'night';
  if (code >= 95) return 'thunderstorm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snowy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if (code === 45 || code === 48) return 'foggy';
  if (code === 2 || code === 3) return 'cloudy';
  return isDay === 0 ? 'night' : 'sunny';
}

export function isSevereWeather(code, windSpeed = 0) {
  return code >= 95 || code === 82 || code === 65 || code === 75 || windSpeed >= 55;
}

export function getWindDirectionLabel(deg) {
  if (deg === null || deg === undefined) return '--';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export function formatTemp(celsius, unit = 'C') {
  if (celsius === null || celsius === undefined || Number.isNaN(celsius)) return '--';
  const val = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(val)}°${unit}`;
}

export function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '--';
  const totalMin = Math.round(seconds / 60);
  if (totalMin < 60) return `${totalMin} min`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

export function formatDistance(meters) {
  if (!meters && meters !== 0) return '--';
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatTimeShort(isoStr) {
  if (!isoStr) return '--';
  const d = new Date(isoStr);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

/**
 * Accurate POI, street, landmark, and city search using OpenStreetMap Nominatim.
 * Prioritizes Kolkata, West Bengal, India while keeping searches restricted to India.
 */
export async function searchLocations(query) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('No internet connection. Please check your network and try again.');
  }

  // Kolkata bounding box: left,top,right,bottom (lon,lat,lon,lat)
  const kolkataViewbox = '88.18,22.75,88.60,22.38';
  const url =
    `https://nominatim.openstreetmap.org/search` +
    `?format=jsonv2&q=${encodeURIComponent(trimmed)}` +
    `&countrycodes=in&viewbox=${kolkataViewbox}&bounded=0&addressdetails=1&limit=6`;

  let res;
  try {
    res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error('Unable to reach the geocoding service. Check your internet connection and retry.');
  }

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('Too many search requests. Please wait a moment and retry.');
    }
    throw new Error(`Location search failed (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (!Array.isArray(data)) return [];

  const mapped = data
    .map((item) => {
      const lat = Number(item.lat);
      const lon = Number(item.lon);
      if (!isValidCoord(lat, lon)) return null;
      const addr = item.address || {};
      const primaryName =
        item.name ||
        addr.amenity ||
        addr.building ||
        addr.road ||
        addr.suburb ||
        addr.city ||
        addr.town ||
        item.display_name?.split(',')[0] ||
        'Unknown Location';
      return {
        id: `${item.place_id}-${lat}-${lon}`,
        name: primaryName,
        displayName: item.display_name || primaryName,
        state: addr.state || '',
        country: addr.country || 'India',
        lat,
        lon,
      };
    })
    .filter(Boolean);

  return mapped;
}

export async function reverseGeocode(lat, lon) {
  if (!isValidCoord(lat, lon)) {
    return { name: 'Invalid Coordinates', state: '', country: '' };
  }
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error('Reverse geocoding failed');
    const data = await res.json();
    const addr = data.address || {};
    return {
      name: addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.village || addr.county || 'Current Location',
      state: addr.state || addr.region || '',
      country: addr.country || '',
    };
  } catch {
    return { name: 'Current Location', state: '', country: '' };
  }
}

export async function fetchWeatherData(lat, lon) {
  if (!isValidCoord(lat, lon)) {
    throw new Error('Invalid coordinates provided for weather forecast.');
  }
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,is_day` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean` +
    `&forecast_days=7&timezone=auto`;

  let res;
  try {
    res = await fetch(url);
  } catch {
    throw new Error('Network error while fetching weather data. Please check your connection.');
  }
  if (!res.ok) throw new Error(`Unable to fetch weather forecast (HTTP ${res.status}).`);
  return res.json();
}

/**
 * Calculates actual road-based driving routes via OSRM.
 * Note: OSRM requires lon,lat order (opposite of Leaflet's lat,lon order).
 */
export async function fetchRoutes(origin, destination) {
  if (!isValidCoord(origin?.lat, origin?.lon) || !isValidCoord(destination?.lat, destination?.lon)) {
    throw new Error('Invalid starting point or destination coordinates.');
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('No internet connection. Cannot calculate routes offline.');
  }

  const coords = `${Number(origin.lon)},${Number(origin.lat)};${Number(destination.lon)},${Number(destination.lat)}`;
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?alternatives=true&overview=full&geometries=geojson&steps=false`;

  let res;
  try {
    res = await fetch(url);
  } catch {
    throw new Error('Unable to reach the routing API. Please check your internet connection and retry.');
  }

  if (!res.ok) {
    throw new Error(`Routing API failure (HTTP ${res.status}). Please retry.`);
  }

  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error('No available road route found between these two locations.');
  }

  return data.routes.map((route, idx) => ({
    id: `route-${idx}`,
    label: idx === 0 ? 'Fastest Route' : `Alternative Route ${idx}`,
    distance: route.distance,
    duration: route.duration,
    geometry: route.geometry,
  }));
}
