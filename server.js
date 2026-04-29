const express = require('express');
const cors = require('cors');
const path = require('path');
// Note: node-fetch is used in v2 here to support require(). 
// For node v18+, native fetch is available, but we include it for compatibility.
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Helper function to fetch with retries and timeout
async function fetchWithRetry(url, options = {}, retries = 3, backoff = 300, timeout = 5000) {
    for (let i = 0; i < retries; i++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(timeoutId);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            if (i === retries - 1) throw error;
            console.log(`Fetch failed for ${url} (${error.name}). Retrying in ${backoff}ms... (${i + 1}/${retries})`);
            await new Promise(resolve => setTimeout(resolve, backoff));
        }
    }
}

// API Endpoint to fetch weather
app.get('/api/weather', async (req, res) => {
    const city = req.query.city;

    if (!city) {
        return res.status(400).json({ error: 'City is required' });
    }

    try {
        // 1. Geocode the city name to get lat/lon
        const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
        const geocodeResponse = await fetchWithRetry(geocodeUrl);
        const geocodeData = await geocodeResponse.json();

        if (!geocodeData.results || geocodeData.results.length === 0) {
            return res.status(404).json({ error: 'City not found' });
        }

        const location = geocodeData.results[0];
        const { latitude, longitude, name, country } = location;

        // 2. Fetch weather data using lat/lon
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=UTC`;
        const weatherResponse = await fetchWithRetry(weatherUrl);
        const weatherData = await weatherResponse.json();

        // 3. Send combined response to client
        res.json({
            location: {
                name,
                country
            },
            current_weather: weatherData.current_weather,
            daily: weatherData.daily
        });

    } catch (error) {
        console.error('Error fetching weather data, falling back to mock data:', error);
        
        // Graceful fallback to mock data if API is down (502, timeout, etc.)
        const today = new Date();
        const dates = [];
        for (let i = 0; i < 7; i++) {
            const nextDate = new Date(today);
            nextDate.setDate(today.getDate() + i);
            dates.push(nextDate.toISOString().split('T')[0]);
        }

        // Return realistic mock data
        return res.json({
            location: {
                name: city.charAt(0).toUpperCase() + city.slice(1),
                country: 'Unknown (Mock Data Mode)'
            },
            current_weather: {
                temperature: 25 + Math.random() * 10,
                windspeed: 10 + Math.random() * 15,
                winddirection: Math.floor(Math.random() * 360),
                weathercode: [0, 1, 2, 3, 61, 80][Math.floor(Math.random() * 6)],
                is_day: 1
            },
            daily: {
                time: dates,
                weathercode: Array(7).fill(0).map(() => [0, 1, 2, 3, 61, 80][Math.floor(Math.random() * 6)]),
                temperature_2m_max: Array(7).fill(0).map(() => 30 + Math.random() * 5),
                temperature_2m_min: Array(7).fill(0).map(() => 20 + Math.random() * 5)
            }
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
