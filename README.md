# GeoTrack — Smart Location, Traffic & Weather Intelligence System

A modern, responsive web application that combines live GPS location tracking, real-time road routing, traffic overlay support, and dynamic weather-responsive forecasting.

## Features

- **Live Location Tracking**: Browser Geolocation API with high-accuracy GPS, continuous live tracking, city/state/country reverse geocoding (OpenStreetMap Nominatim), favourites, and travel history.
- **Smart Route Planner**: POI & landmark search (prioritizing India & Kolkata), actual road-based driving routes via OSRM with green start / red destination markers, distance (km), travel time, ETA, and alternative routes comparison.
- **Traffic Monitor**: Interactive Leaflet map with green/yellow/orange/red congestion legend and optional TomTom Traffic Flow API overlay.
- **Weather Forecast & Dynamic Themes**: Real-time weather, 24-hour hourly forecast, and 7-day daily forecast via Open-Meteo API. Automatic weather-based background themes (Sunny, Cloudy, Rainy, Thunderstorm, Foggy, Snowy, Night / Clear).
- **Firebase Ready**: Configured for Firebase Hosting (`firebase.json`, `.firebaserc`) and Firestore user security rules (`firestore.rules`).

## Run Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```
