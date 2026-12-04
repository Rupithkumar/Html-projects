const search = document.querySelector('.search-box');
const statusMessage = document.querySelector('#status');
let activeRequest;

function weatherIcon(code) {
    if (code === 0) return ['Clear', 'clear-removebg-preview.png'];
    if (code <= 3) return ['Cloudy', 'cloud-removebg-preview.png'];
    if (code === 45 || code === 48) return ['Fog', 'mist.png'];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snow', 'snow-removebg-preview.png'];
    if (code >= 95) return ['Thunderstorm', 'rain-removebg-preview.png'];
    return ['Precipitation', 'rain-removebg-preview.png'];
}

async function fetchJson(url, signal) {
    const response = await fetch(url, {signal});
    if (!response.ok) throw new Error('Weather service unavailable. Please try again.');
    return response.json();
}

search.addEventListener('submit', async event => {
    event.preventDefault();
    const city = search.querySelector('input').value.trim();
    if (!city) return;
    activeRequest?.abort();
    activeRequest = new AbortController();
    const {signal} = activeRequest;
    statusMessage.textContent = 'Looking up current conditions…';
    const panels = document.querySelectorAll('.weather-box, .weather-details');
    panels.forEach(panel => { panel.style.visibility = 'hidden'; });
    try {
        const query = new URLSearchParams({name: city, count: 1, language: 'en'});
        const places = await fetchJson('https://geocoding-api.open-meteo.com/v1/search?' + query, signal);
        const place = places.results?.[0];
        if (!place) throw new Error('City not found. Try a nearby town.');
        const params = new URLSearchParams({
            latitude: place.latitude, longitude: place.longitude,
            current: 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m',
            wind_speed_unit: 'kmh'
        });
        const {current} = await fetchJson('https://api.open-meteo.com/v1/forecast?' + params, signal);
        const [description, icon] = weatherIcon(current.weather_code);
        document.querySelector('.weather-box img').src = icon;
        document.querySelector('.temperature').textContent = Math.round(current.temperature_2m) + ' °C';
        document.querySelector('.description').textContent = description;
        document.querySelector('.humidity span').textContent = current.relative_humidity_2m + '%';
        document.querySelector('.wind span').textContent = Math.round(current.wind_speed_10m) + ' km/h';
        statusMessage.textContent = [place.name, place.country].filter(Boolean).join(', ');
        panels.forEach(panel => { panel.style.visibility = 'visible'; });
    } catch (error) {
        if (!signal.aborted) statusMessage.textContent = error.message;
    }
});
