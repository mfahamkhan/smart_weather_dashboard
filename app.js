// Load environment variables from .env before anything else
require('dotenv').config();

const path = require('path');
const express = require('express');
const weatherRoutes = require('./routes/weather');

const app = express();
const PORT = process.env.PORT || 3000;

// Use EJS for rendering views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files (CSS) from the public folder
app.use(express.static(path.join(__dirname, 'public')));

// Mount the weather routes
app.use('/', weatherRoutes);

// Fallback for unknown URLs
app.use((req, res) => {
  res.status(404).render('index', {
    weather: null,
    error: 'Page not found.',
    city: ''
  });
});

app.listen(PORT, () => {
  console.log(`Weather Dashboard running at http://localhost:${PORT}`);
});