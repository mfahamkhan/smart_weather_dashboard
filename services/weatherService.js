const axios = require('axios');

const API_URL = 'https://api.openweathermap.org/data/2.5/weather';

// Helper funtion: build an error that carries a safe message for the user

function createError(statusCode, userMessage, logMessage) {
  const error = new Error(userMessage);
  error.statusCode = statusCode;
  error.userMessage = userMessage;
  error.logMessage = logMessage;
  return error;
}

// Fetch current weather for a city and return only the fields the UI needs
async function getWeatherByCity(city) {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  // Missing or placeholder API key
  if (!apiKey || apiKey === 'your_api_key_here') {
    throw createError(
      500,
      'The weather service is not configured. Please add an API key.',
      'OPENWEATHER_API_KEY is missing in the .env file'
    );
  }

  try {
    // GET request to OpenWeather using Axios
    const response = await axios.get(API_URL, {
      params: { q: city, appid: apiKey, units: 'metric' },
      timeout: 8000
    });

    const data = response.data;

    // Pick out only the values we display
    return {
      city: data.name,
      country: data.sys.country,
      temp: Math.round(data.main.temp),
      feelsLike: Math.round(data.main.feels_like),
      condition: data.weather[0].main,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      pressure: data.main.pressure,
      // Visibility is returned in metres; convert to km (may be missing)
      visibility: data.visibility !== undefined ? (data.visibility / 1000).toFixed(1) : null,
      // Offset from UTC in seconds, used to show the city's local time
      timezone: data.timezone
    };
  } catch (err) {
    // The API responded with an error status
    if (err.response) {
      const status = err.response.status;

      if (status === 404) {
        throw createError(
          404,
          `City "${city}" was not found. Check the spelling and try again.`,
          `OpenWeather returned 404 for "${city}"`
        );
      }
      if (status === 401) {
        throw createError(
          500,
          'The weather service rejected the API key. Please check your configuration.',
          'OpenWeather returned 401 (invalid API key)'
        );
      }
      if (status === 429) {
        throw createError(
          429,
          'Too many requests. Please wait a moment and try again.',
          'OpenWeather returned 429 (rate limit)'
        );
      }
      throw createError(
        502,
        'The weather service returned an error. Please try again later.',
        `OpenWeather returned HTTP ${status}`
      );
    }

    // No response received: network failure or timeout
    if (err.request) {
      throw createError(
        503,
        'Could not reach the weather service. Check your internet connection.',
        `Network error: ${err.code || err.message}`
      );
    }

    // Anything else (e.g. unexpected response shape)
    throw createError(
      500,
      'Something went wrong while processing the weather data.',
      `Unexpected error: ${err.message}`
    );
  }
}

module.exports = { getWeatherByCity };
