# Skyline Weather

A responsive real-time weather dashboard for Delhi, India, with city search, weather alerts, AQI, a monthly calendar, and an explainable decision-tree outlook.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, usually `http://127.0.0.1:5173/`.

Create a production build with:

```bash
npm run build
npm run preview
```

## Features

- Live current weather and forecast data from [Open-Meteo](https://open-meteo.com/)
- Delhi, India as the default base city
- City search using the Open-Meteo geocoding API
- Celsius as the default temperature unit, with Fahrenheit support
- Saved temperature preference using browser local storage
- Browser notifications for important condition changes
- Live US AQI and PM2.5 readings
- Explainable decision-tree estimate for rain, clouds, or sunshine
- Full navigable monthly calendar with daily weather markers
- Responsive desktop and mobile layout
- Demo fallback values when an external API is unavailable

## Notifications

Select **Enable alerts** in the dashboard and allow browser notifications when prompted. Alerts are kept in the current browser session and notify when a live refresh detects a meaningful condition change.

## Data and privacy

The app has no backend and requires no API key. Weather, geocoding, and air-quality requests are made directly from the browser to Open-Meteo. The selected temperature unit is stored locally in the browser; no account or location history is collected.

## Note on the prediction model

The decision-tree outlook is a small, transparent client-side ruleset. It uses humidity, wind speed, precipitation probability, and weather code from the live forecast. It is intended as an additional signal, not a replacement for official weather warnings.
