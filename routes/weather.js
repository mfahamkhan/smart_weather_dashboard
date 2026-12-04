const express = require('express');
const { getWeatherByCity } = require('../services/weatherService');

const router = express.Router();

// GET / -> shows the search page, and the weather if ?city=... is provided
router.get('/', async (req, res) => {
  // Only treat the query as a search if the "city" parameter is present
  if (req.query.city === undefined) {
    return res.render('index', { weather: null, error: null, city: '' });
  }

  const city = String(req.query.city).trim();

  // Handle empty search input
  if (!city) {
    return res.render('index', {
      weather: null,
      error: 'Please enter a city name.',
      city: ''
    });
  }

  try {
    const weather = await getWeatherByCity(city);
    res.render('index', { weather, error: null, city });
  } catch (err) {
    // Log technical details on the server only (never the API key)
    console.error('Weather request failed:', err.logMessage || err.message);

    // Send a friendly message to the user
    res.status(err.statusCode || 500).render('index', {
      weather: null,
      error: err.userMessage || 'Something went wrong. Please try again.',
      city
    });
  }
});

module.exports = router;