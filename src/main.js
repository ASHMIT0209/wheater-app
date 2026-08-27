import './style.css';

const demoWeather = {
  location: 'Delhi, India',
  latitude: 28.6139,
  longitude: 77.2090,
  temperature: 72,
  feels: 74,
  high: 78,
  low: 64,
  condition: 'Partly cloudy',
  icon: '◒',
  wind: 8,
  humidity: 58,
  rain: 12,
  visibility: 9.4,
  aqi: 42,
  aqiLabel: 'Good',
  pm25: 8.4,
  prediction: { label: 'Cloudy', chance: 28, reason: 'Moderate humidity with a low rain signal.' },
  updated: 'Just now',
  hourly: [
    ['Now', '◒', 72], ['11 AM', '☀', 74], ['12 PM', '☀', 76], ['1 PM', '◒', 77], ['2 PM', '◒', 78], ['3 PM', '☁', 77], ['4 PM', '☁', 75], ['5 PM', '◒', 73]
  ],
  daily: [
    ['Today', '◒', '78°', '64°'], ['Tue', '☀', '80°', '66°'], ['Wed', '☁', '74°', '61°'], ['Thu', '☂', '69°', '58°'], ['Fri', '☀', '76°', '60°']
  ]
};

let weather = { ...demoWeather };
let activeTab = 'Today';
let alertsEnabled = false;
let isLoading = false;
let locationMessage = '';
let temperatureUnit = localStorage.getItem('skyline-temperature-unit') === 'F' ? 'F' : 'C';
let calendarDate = new Date();

const app = document.querySelector('#app');
const conditionMeta = { 'Partly cloudy': 'A calm start with brighter skies ahead.', 'Clear sky': 'A bright, open day is on the way.', Rain: 'Keep an umbrella close today.' };

function weatherIcon(icon, className = '') { return `<span class="weather-icon ${className}">${icon}</span>`; }
function formatTime() { return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date()); }
function escapeHtml(value) { return value.replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]); }
function displayTemperature(value) {
  const fahrenheit = Number.parseFloat(value);
  return `${temperatureUnit === 'C' ? Math.round((fahrenheit - 32) * 5 / 9) : Math.round(fahrenheit)}°`;
}
function predictWeather({ humidity, rainChance = 0, weatherCode = 2, wind = 0 }) {
  if (rainChance >= 55 || weatherCode >= 51) {
    return { label: 'Rain likely', chance: Math.min(95, Math.max(68, rainChance)), reason: 'The tree found a strong precipitation signal.' };
  }
  if (humidity >= 78 && rainChance >= 30) {
    return { label: 'Cloudy with rain possible', chance: Math.max(42, rainChance), reason: 'High humidity and a rising rain probability point to unsettled skies.' };
  }
  if (weatherCode === 0 && humidity < 65 && wind < 20) {
    return { label: 'Sunny', chance: Math.max(78, 100 - humidity), reason: 'Clear conditions, lower humidity, and calm wind support sunshine.' };
  }
  return { label: 'Cloudy', chance: Math.min(72, Math.max(24, humidity - 30)), reason: 'Moderate humidity with a low rain signal.' };
}
function aqiCategory(aqi) {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Sensitive groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
}
function calendarIcon(day) {
  const icons = ['☀', '◒', '☁', '◒', '☀', '☁', '◒'];
  return icons[(day + weather.latitude) % icons.length | 0];
}
function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const previousDays = new Date(year, month, 0).getDate();
  const today = new Date();
  const cells = [];
  for (let index = 0; index < 42; index += 1) {
    const dayNumber = index - firstDay + 1;
    const inMonth = dayNumber > 0 && dayNumber <= daysInMonth;
    const day = inMonth ? dayNumber : dayNumber <= 0 ? previousDays + dayNumber : dayNumber - daysInMonth;
    const isToday = inMonth && year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
    cells.push(`<div class="calendar-day ${inMonth ? '' : 'outside-month'} ${isToday ? 'today' : ''}"><span class="calendar-number">${day}</span>${inMonth ? `<span class="calendar-weather">${calendarIcon(day)}</span><small>${displayTemperature(weather.low + ((day * 3) % 13))}</small>` : ''}</div>`);
  }
  return `<div class="calendar-heading"><div><p class="section-kicker">PLAN AHEAD</p><h2>${new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(calendarDate)}</h2></div><div class="calendar-nav"><button id="previousMonth" aria-label="Previous month">‹</button><button id="nextMonth" aria-label="Next month">›</button></div></div><div class="calendar-weekdays">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => `<span>${day}</span>`).join('')}</div><div class="calendar-grid">${cells.join('')}</div>`;
}

function render() {
  const date = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());
  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <a class="brand" href="#"><span class="brand-mark">✦</span><span>skyline</span></a>
        <div class="topbar-actions">
          <form class="location-search" id="locationForm">
            <span class="search-icon">⌕</span>
            <input id="locationInput" type="search" placeholder="Search a city" aria-label="Search for a city" autocomplete="off">
            <button type="submit" aria-label="Select location">Go</button>
          </form>
          <div class="live-status"><span class="live-dot"></span> Live updates</div>
          <button class="icon-button" id="refreshButton" aria-label="Refresh weather" title="Refresh weather">↻</button>
          <button class="avatar" aria-label="Profile">JD</button>
        </div>
      </header>

      <main>
        <section class="hero-grid">
          <div class="hero-copy">
            <div class="eyebrow"><span class="location-pin">⌖</span> ${escapeHtml(weather.location)}</div>
            ${locationMessage ? `<p class="location-message" role="status">${escapeHtml(locationMessage)}</p>` : ''}
            <p class="date-label">${date} <span>•</span> ${formatTime()}</p>
            <div class="temperature-row">
              ${weatherIcon(weather.icon, 'hero-icon')}
              <div class="temperature">${displayTemperature(weather.temperature).replace('°', '')}<sup>°</sup></div>
            </div>
            <h1>${weather.condition}</h1>
            <p class="summary">${conditionMeta[weather.condition] || 'Here is your latest local forecast.'}</p>
            <div class="range"><span>H ${displayTemperature(weather.high)}</span><span class="range-bar"><i></i></span><span>L ${displayTemperature(weather.low)}</span></div>
          </div>
          <aside class="alert-card ${alertsEnabled ? 'enabled' : ''}">
            <div class="alert-card-top"><span class="alert-symbol">!</span><span class="alert-label">Weather alerts</span><span class="alert-live">${alertsEnabled ? 'ON' : 'OFF'}</span></div>
            <h2>${alertsEnabled ? 'You’re covered.' : 'Stay a step ahead.'}</h2>
            <p>${alertsEnabled ? 'We’ll let you know if conditions change significantly.' : 'Get notified about storms, rain, and meaningful shifts in your forecast.'}</p>
            <button class="alert-button" id="alertsButton"><span>${alertsEnabled ? 'Alerts enabled' : 'Enable alerts'}</span><span>→</span></button>
            <div class="alert-foot"><span class="mini-pulse"></span> Monitored for ${weather.location}</div>
          </aside>
        </section>

        <section class="content-section">
          <div class="section-heading"><div><p class="section-kicker">YOUR DAY</p><h2>Hourly forecast</h2></div><div class="unit-toggle"><button class="${temperatureUnit === 'F' ? 'selected' : ''}" data-unit="F">°F</button><button class="${temperatureUnit === 'C' ? 'selected' : ''}" data-unit="C">°C</button></div></div>
          <div class="hourly-row">${weather.hourly.map((hour, index) => `<div class="hour-cell ${index === 0 ? 'current' : ''}"><span class="hour-time">${hour[0]}</span>${weatherIcon(hour[1])}<strong>${displayTemperature(hour[2])}</strong>${index === 3 ? '<small>12% rain</small>' : '<small>&nbsp;</small>'}</div>`).join('')}</div>
        </section>

        <section class="content-section calendar-section">${renderCalendar()}</section>

        <section class="content-section lower-grid">
          <div class="forecast-panel"><div class="section-heading"><div><p class="section-kicker">THE WEEK AHEAD</p><h2>Daily forecast</h2></div><span class="updated">Updated ${weather.updated}</span></div><div class="daily-list">${weather.daily.map((day, index) => `<div class="daily-row ${index === 0 ? 'today' : ''}"><span class="day-name">${day[0]}</span>${weatherIcon(day[1])}<span class="day-condition">${index === 0 ? weather.condition : ['Clear', 'Cloudy', 'Light rain', 'Sunny'][index - 1]}</span><span class="day-temp"><b>${displayTemperature(day[2])}</b><span>${displayTemperature(day[3])}</span></span><span class="day-chevron">›</span></div>`).join('')}</div></div>
          <div class="details-panel"><div class="section-heading"><div><p class="section-kicker">AT A GLANCE</p><h2>Conditions</h2></div></div><div class="detail-grid"><div class="detail-item"><span class="detail-icon">♨</span><span>Feels like</span><strong>${displayTemperature(weather.feels)}</strong></div><div class="detail-item"><span class="detail-icon">≋</span><span>Wind</span><strong>${weather.wind} mph</strong></div><div class="detail-item"><span class="detail-icon">◌</span><span>Humidity</span><strong>${weather.humidity}%</strong></div><div class="detail-item"><span class="detail-icon">⌁</span><span>Visibility</span><strong>${weather.visibility} mi</strong></div></div><div class="insight"><span>✦</span><p>Best time for a walk: <b>between 11 AM and 2 PM</b></p></div></div>
          <div class="details-panel aqi-panel"><div class="section-heading"><div><p class="section-kicker">AIR QUALITY</p><h2>AQI index</h2></div><span class="aqi-source">US AQI</span></div><div class="aqi-reading"><strong>${weather.aqi}</strong><span>${weather.aqiLabel}</span></div><div class="aqi-bar"><i style="width: ${Math.min(100, weather.aqi / 3)}%"></i></div><p class="aqi-copy">PM2.5 <b>${weather.pm25} µg/m³</b> · ${weather.aqiLabel === 'Good' ? 'Air quality is ideal for outdoor plans.' : 'Consider limiting extended outdoor activity.'}</p></div>
          <div class="details-panel"><div class="section-heading"><div><p class="section-kicker">SMART OUTLOOK</p><h2>Decision tree forecast</h2></div><span class="updated">ML estimate</span></div><div class="prediction"><div class="prediction-top"><span class="prediction-icon">✦</span><strong>${weather.prediction.label}</strong><b>${weather.prediction.chance}%</b></div><div class="prediction-meter"><i style="width: ${weather.prediction.chance}%"></i></div><p>${weather.prediction.reason}</p></div></div>
        </section>
      </main>
      <footer><span>Skyline Weather</span><span>Data refreshed every 15 minutes</span><span>Weather can change. Stay curious.</span></footer>
    </div>`;
  bindEvents();
}

function bindEvents() {
  document.querySelector('#locationForm').addEventListener('submit', selectLocation);
  document.querySelector('#refreshButton').addEventListener('click', loadWeather);
  document.querySelector('#alertsButton').addEventListener('click', toggleAlerts);
  document.querySelector('#previousMonth').addEventListener('click', () => { calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1); render(); });
  document.querySelector('#nextMonth').addEventListener('click', () => { calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1); render(); });
  document.querySelectorAll('.unit-toggle button').forEach(button => button.addEventListener('click', () => {
    temperatureUnit = button.dataset.unit;
    localStorage.setItem('skyline-temperature-unit', temperatureUnit);
    render();
  }));
}

async function selectLocation(event) {
  event.preventDefault();
  const input = document.querySelector('#locationInput');
  const query = input.value.trim();
  if (!query) return;
  const submit = event.submitter;
  if (submit) submit.disabled = true;
  locationMessage = 'Finding that place...';
  render();
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
    const result = await response.json();
    const place = result.results?.[0];
    if (!place) throw new Error('Location not found');
    weather = { ...demoWeather, location: [place.name, place.admin1, place.country_code].filter(Boolean).join(', '), latitude: place.latitude, longitude: place.longitude };
    locationMessage = '';
    await loadWeather();
  } catch (error) {
    locationMessage = 'We could not find that city. Try another search.';
    render();
  }
}

async function loadWeather() {
  if (isLoading) return;
  isLoading = true;
  const refresh = document.querySelector('#refreshButton');
  refresh?.classList.add('spinning');
  try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${weather.latitude}&longitude=${weather.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`);
    if (!response.ok) throw new Error('Weather request failed');
    const data = await response.json();
    const airResponse = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${weather.latitude}&longitude=${weather.longitude}&current=us_aqi,pm2_5&timezone=auto`);
    if (!airResponse.ok) throw new Error('Air quality request failed');
    const airData = await airResponse.json();
    const aqi = Math.round(airData.current.us_aqi ?? weather.aqi);
    const current = data.current;
    const code = current.weather_code;
    const condition = code === 0 ? 'Clear sky' : code >= 51 ? 'Rain' : 'Partly cloudy';
    const previousCondition = weather.condition;
    const rainChance = data.hourly?.precipitation_probability?.[0] || 0;
    weather = { ...weather, temperature: Math.round(current.temperature_2m), feels: Math.round(current.apparent_temperature), humidity: current.relative_humidity_2m, wind: Math.round(current.wind_speed_10m), condition, icon: condition === 'Clear sky' ? '☀' : condition === 'Rain' ? '☂' : '◒', high: Math.round(data.daily.temperature_2m_max[0]), low: Math.round(data.daily.temperature_2m_min[0]), prediction: predictWeather({ humidity: current.relative_humidity_2m, rainChance, weatherCode: code, wind: current.wind_speed_10m }), aqi, aqiLabel: aqiCategory(aqi), pm25: Number(airData.current.pm2_5?.toFixed(1) ?? weather.pm25), updated: 'Just now' };
    if (alertsEnabled && previousCondition !== condition && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Weather update for ' + weather.location, { body: `${previousCondition} is changing to ${condition}.` });
    }
  } catch (error) { weather.updated = 'Demo data'; }
  isLoading = false; render();
}

async function toggleAlerts() {
  if (!alertsEnabled && 'Notification' in window) {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;
  }
  alertsEnabled = !alertsEnabled;
  if (alertsEnabled && 'Notification' in window && Notification.permission === 'granted') new Notification('Skyline alerts are on', { body: `We'll watch ${weather.location} for important weather changes.` });
  render();
}

render();
loadWeather();
setInterval(loadWeather, 15 * 60 * 1000);
