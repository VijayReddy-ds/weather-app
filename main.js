const API_BASE_GEO = "https://geocoding-api.open-meteo.com/v1/search";
const API_BASE_WEATHER = "https://open-meteo.com/v1/forecast";

const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const weatherDisplay = document.getElementById('weather-display');
const loader = document.getElementById('loader');
const errorMessage = document.getElementById('error-message');

const cityNameEl = document.getElementById('city-name');
const currentDateEl = document.getElementById('current-date');
const currentTempEl = document.getElementById('current-temp');
const conditionTextEl = document.getElementById('condition-text');
const hourlyForecastEl = document.getElementById('hourly-forecast');

// Weather Code Mapping (WMO codes)
const weatherCodes = {
    0: "Clear Sky",
    1: "Mainly Clear", 2: "Partly Cloudy", 3: "Overcast",
    45: "Fog", 48: "Depositing Rime Fog",
    51: "Light Drizzle", 53: "Moderate Drizzle", 55: "Dense Drizzle",
    61: "Slight Rain", 63: "Moderate Rain", 65: "Heavy Rain",
    71: "Slight Snow", 73: "Moderate Snow", 75: "Heavy Snow",
    95: "Thunderstorm"
};

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
});

async function performSearch() {
    const query = searchInput.value.trim();
    if (!query) return;

    showLoader();
    try {
        const location = await getCoordinates(query);
        if (!location) throw new Error("Location not found");

        const weather = await getWeather(location.latitude, location.longitude);
        updateUI(location, weather);
    } catch (error) {
        console.error(error);
        showError();
    }
}

async function getCoordinates(query) {
    const response = await fetch(`${API_BASE_GEO}?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
    const data = await response.json();
    return data.results ? data.results[0] : null;
}

async function getWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,weathercode&current_weather=true&timezone=auto`;
    const response = await fetch(url);
    return await response.json();
}

function updateUI(location, weather) {
    hideLoader();
    weatherDisplay.classList.remove('hidden');

    // Update Header Info
    cityNameEl.textContent = `${location.name}, ${location.country_code.toUpperCase()}`;
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

    // Update Main Card
    const current = weather.current_weather;
    currentTempEl.textContent = Math.round(current.temperature);
    conditionTextEl.textContent = weatherCodes[current.weathercode] || "Unknown";

    // Update 10-Hour Forecast
    hourlyForecastEl.innerHTML = '';
    const now = new Date();
    const currentHour = now.getHours();
    
    // Find the starting index in hourly data
    const times = weather.hourly.time;
    const startIndex = times.findIndex(t => new Date(t) >= now) || 0;

    for (let i = 0; i < 10; i++) {
        const index = startIndex + i;
        if (!times[index]) break;

        const time = new Date(times[index]);
        const temp = Math.round(weather.hourly.temperature_2m[index]);
        
        const item = document.createElement('div');
        item.className = 'forecast-item';
        item.style.animationDelay = `${i * 0.1}s`;
        
        const displayTime = time.getHours() === currentHour ? 'Now' : time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
        
        item.innerHTML = `
            <span class="time">${displayTime}</span>
            <span class="temp">${temp}°C</span>
        `;
        hourlyForecastEl.appendChild(item);
    }
}

function showLoader() {
    loader.classList.remove('hidden');
    weatherDisplay.classList.add('hidden');
    errorMessage.classList.add('hidden');
}

function hideLoader() {
    loader.classList.add('hidden');
}

function showError() {
    hideLoader();
    errorMessage.classList.remove('hidden');
    weatherDisplay.classList.add('hidden');
}

// Initial Load for default city
window.onload = () => {
    searchInput.value = "Delhi";
    performSearch();
};
