document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('search-form');
    const cityInput = document.getElementById('city-input');
    
    // Sections
    const weatherContent = document.getElementById('weather-content');
    const loadingSection = document.getElementById('loading');
    const errorSection = document.getElementById('error-message');
    const initialSection = document.getElementById('initial-message');
    
    // Elements to update
    const locationName = document.getElementById('location-name');
    const locationCountry = document.getElementById('location-country');
    const currentTemp = document.getElementById('current-temp');
    const weatherIcon = document.getElementById('weather-icon');
    const weatherDescription = document.getElementById('weather-description');
    const windSpeed = document.getElementById('wind-speed');
    const windDirection = document.getElementById('wind-direction');
    const forecastContainer = document.getElementById('forecast-container');

    // Weather code mapping to FontAwesome icons and descriptions
    // Open-Meteo WMO Weather interpretation codes
    const weatherMap = {
        0: { icon: 'fa-sun', desc: 'Clear sky' },
        1: { icon: 'fa-cloud-sun', desc: 'Mainly clear' },
        2: { icon: 'fa-cloud-sun', desc: 'Partly cloudy' },
        3: { icon: 'fa-cloud', desc: 'Overcast' },
        45: { icon: 'fa-smog', desc: 'Fog' },
        48: { icon: 'fa-smog', desc: 'Depositing rime fog' },
        51: { icon: 'fa-cloud-rain', desc: 'Light drizzle' },
        53: { icon: 'fa-cloud-rain', desc: 'Moderate drizzle' },
        55: { icon: 'fa-cloud-rain', desc: 'Dense drizzle' },
        56: { icon: 'fa-cloud-meatball', desc: 'Light freezing drizzle' },
        57: { icon: 'fa-cloud-meatball', desc: 'Dense freezing drizzle' },
        61: { icon: 'fa-cloud-showers-heavy', desc: 'Slight rain' },
        63: { icon: 'fa-cloud-showers-heavy', desc: 'Moderate rain' },
        65: { icon: 'fa-cloud-showers-heavy', desc: 'Heavy rain' },
        66: { icon: 'fa-cloud-meatball', desc: 'Light freezing rain' },
        67: { icon: 'fa-cloud-meatball', desc: 'Heavy freezing rain' },
        71: { icon: 'fa-snowflake', desc: 'Slight snow fall' },
        73: { icon: 'fa-snowflake', desc: 'Moderate snow fall' },
        75: { icon: 'fa-snowflake', desc: 'Heavy snow fall' },
        77: { icon: 'fa-snowflake', desc: 'Snow grains' },
        80: { icon: 'fa-cloud-showers-heavy', desc: 'Slight rain showers' },
        81: { icon: 'fa-cloud-showers-heavy', desc: 'Moderate rain showers' },
        82: { icon: 'fa-cloud-showers-heavy', desc: 'Violent rain showers' },
        85: { icon: 'fa-snowflake', desc: 'Slight snow showers' },
        86: { icon: 'fa-snowflake', desc: 'Heavy snow showers' },
        95: { icon: 'fa-cloud-bolt', desc: 'Thunderstorm' },
        96: { icon: 'fa-cloud-bolt', desc: 'Thunderstorm with slight hail' },
        99: { icon: 'fa-cloud-bolt', desc: 'Thunderstorm with heavy hail' }
    };

    function getWeatherInfo(code) {
        return weatherMap[code] || { icon: 'fa-cloud', desc: 'Unknown' };
    }

    function formatDate(dateStr) {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }

    function showSection(section) {
        weatherContent.classList.add('hidden');
        loadingSection.classList.add('hidden');
        errorSection.classList.add('hidden');
        initialSection.classList.add('hidden');

        section.classList.remove('hidden');
    }

    async function fetchWeather(city) {
        if (!city) return;

        showSection(loadingSection);

        try {
            const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch weather');
            }

            // Save to browser storage
            localStorage.setItem('lastSearchedCity', city);

            updateUI(data);
            showSection(weatherContent);
        } catch (error) {
            console.error('Error:', error);
            const errorText = document.getElementById('error-text');
            errorText.textContent = error.message === 'City not found' 
                ? `City "${city}" not found. Please try again.` 
                : 'An error occurred while fetching the weather. Please try again later.';
            showSection(errorSection);
        }
    }

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const city = cityInput.value.trim();
        fetchWeather(city);
    });

    function updateUI(data) {
        // Update Location
        locationName.textContent = data.location.name;
        locationCountry.textContent = data.location.country;

        // Update Current Weather
        const current = data.current_weather;
        currentTemp.textContent = Math.round(current.temperature);
        windSpeed.textContent = `${current.windspeed} km/h`;
        windDirection.textContent = `${current.winddirection}°`;

        const weatherInfo = getWeatherInfo(current.weathercode);
        weatherIcon.className = `fa-solid ${weatherInfo.icon} weather-icon`;
        weatherDescription.textContent = weatherInfo.desc;

        // Update Dynamic Background based on time/weather (simple version)
        const isDay = current.is_day === 1;
        updateTheme(isDay, current.weathercode);

        // Update Forecast
        updateForecast(data.daily);
    }

    function updateForecast(daily) {
        forecastContainer.innerHTML = '';
        
        // Loop through next 7 days (daily.time is an array of dates)
        for (let i = 0; i < daily.time.length; i++) {
            const date = daily.time[i];
            const maxTemp = Math.round(daily.temperature_2m_max[i]);
            const minTemp = Math.round(daily.temperature_2m_min[i]);
            const code = daily.weathercode[i];
            const info = getWeatherInfo(code);

            const isToday = i === 0;
            const dayText = isToday ? 'Today' : formatDate(date);

            const card = document.createElement('div');
            card.className = 'forecast-card';
            card.innerHTML = `
                <div class="forecast-day">${dayText}</div>
                <i class="fa-solid ${info.icon} forecast-icon"></i>
                <div class="forecast-temps">
                    <span class="temp-max">${maxTemp}°</span>
                    <span class="temp-min">${minTemp}°</span>
                </div>
            `;
            forecastContainer.appendChild(card);
        }
    }

    function updateTheme(isDay, code) {
        const root = document.documentElement;
        if (isDay) {
            // Day Theme
            if (code <= 3) { // Clear/Cloudy
                root.style.setProperty('--bg-color-1', '#4ca1af');
                root.style.setProperty('--bg-color-2', '#2c3e50');
                root.style.setProperty('--bg-color-3', '#3498db');
            } else { // Rain/Snow
                root.style.setProperty('--bg-color-1', '#606c88');
                root.style.setProperty('--bg-color-2', '#3f4c6b');
                root.style.setProperty('--bg-color-3', '#2c3e50');
            }
        } else {
            // Night Theme (Default)
            root.style.setProperty('--bg-color-1', '#1a1a2e');
            root.style.setProperty('--bg-color-2', '#16213e');
            root.style.setProperty('--bg-color-3', '#0f3460');
        }
    }

    // Load last searched city from browser storage
    const savedCity = localStorage.getItem('lastSearchedCity');
    if (savedCity) {
        cityInput.value = savedCity;
        fetchWeather(savedCity);
    }
});
