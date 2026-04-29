# Weather App Architecture

This document describes the architecture of the Weather Application.

## Overview

The application is built using a modern client-server architecture with the following technology stack:
- **Frontend**: Vanilla HTML, CSS, and JavaScript.
- **Backend**: Node.js and Express.
- **External APIs**: Open-Meteo API (for weather data) and a Geocoding API (to convert city names to coordinates).

## Architecture Diagram

```mermaid
graph LR
    Client[Browser\nHTML/CSS/JS] <-->|HTTP GET /api/weather?city=X| Server[Node.js\nExpress Server]
    Server <-->|HTTP GET| GeocodeAPI[Geocoding API]
    Server <-->|HTTP GET| WeatherAPI[Open-Meteo API]
    
    subgraph Frontend
        Client
    end
    
    subgraph Backend
        Server
    end
    
    subgraph External
        GeocodeAPI
        WeatherAPI
    end
```

## Data Flow

1. **User Request**: The user enters a city name in the frontend UI and submits the search.
2. **Frontend to Backend**: The frontend JavaScript intercepts the submission and sends an HTTP GET request to our Node.js server at `/api/weather?city={cityName}`.
3. **Backend Proxy**:
   - The Express server receives the request.
   - It first calls a free Geocoding API (e.g., geocoding-api.open-meteo.com) to resolve the `city` string into `latitude` and `longitude` coordinates.
   - Using these coordinates, the server then makes a request to the Open-Meteo API (api.open-meteo.com) to fetch the current weather and forecast data.
4. **Backend to Frontend**: The server receives the JSON data from Open-Meteo, formats it if necessary, and sends it back to the frontend as the response to the original `/api/weather` request.
5. **UI Update**: The frontend JavaScript receives the data and dynamically updates the DOM elements to display the weather information using a beautiful, glassmorphism-inspired UI.

## Why this Architecture?

- **Security & Best Practices**: By proxying requests through a backend server, we keep external API calls originating from a trusted server rather than directly from the client. While the Open-Meteo API doesn't require an API key, this setup mimics a real-world scenario where API keys must be kept secure on the backend.
- **Separation of Concerns**: The frontend is strictly responsible for presentation (UI/UX), while the backend handles data fetching, business logic, and routing.
- **Simplicity**: Using Vanilla HTML/CSS/JS keeps the project lightweight and fast without the overhead of heavy frontend frameworks.
