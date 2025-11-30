const express = require('express');
const axios = require('axios');
const { pool } = require('../config/database');
const router = express.Router();

// Get weather for a city
router.get('/weather/:city', async (req, res) => {
  const { city } = req.params;
  
  if (!city) {
    return res.status(400).json({ error: 'City name is required' });
  }

  try {
    // Fetch weather data from API
    const response = await axios.get(process.env.WEATHER_API_URL, {
      params: {
        q: city,
        appid: process.env.WEATHER_API_KEY,
        units: 'metric'
      }
    });

    const weatherData = response.data;
    
    // Prepare data for storage
    const searchData = {
      city_name: weatherData.name,
      country_code: weatherData.sys.country,
      temperature: weatherData.main.temp,
      weather_description: weatherData.weather[0].description,
      humidity: weatherData.main.humidity,
      wind_speed: weatherData.wind.speed
    };

    // Store in database
    await pool.query(
      `INSERT INTO search_history 
       (city_name, country_code, temperature, weather_description, humidity, wind_speed) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        searchData.city_name,
        searchData.country_code,
        searchData.temperature,
        searchData.weather_description,
        searchData.humidity,
        searchData.wind_speed
      ]
    );

    // Return formatted weather data
    res.json({
      success: true,
      data: {
        city: weatherData.name,
        country: weatherData.sys.country,
        temperature: Math.round(weatherData.main.temp),
        feels_like: Math.round(weatherData.main.feels_like),
        description: weatherData.weather[0].description,
        icon: weatherData.weather[0].icon,
        humidity: weatherData.main.humidity,
        wind_speed: weatherData.wind.speed,
        pressure: weatherData.main.pressure,
        temp_min: Math.round(weatherData.main.temp_min),
        temp_max: Math.round(weatherData.main.temp_max)
      }
    });

  } catch (error) {
    console.error('Error fetching weather:', error.message);
    
    if (error.response?.status === 404) {
      return res.status(404).json({ error: 'City not found' });
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch weather data',
      message: error.message 
    });
  }
});

// Get search history
router.get('/history', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        id,
        city_name,
        country_code,
        temperature,
        weather_description,
        humidity,
        wind_speed,
        searched_at
      FROM search_history 
      ORDER BY searched_at DESC 
      LIMIT 5`
    );

    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ 
      error: 'Failed to fetch search history',
      message: error.message 
    });
  }
});

// Clear search history (optional)
router.delete('/history', async (req, res) => {
  try {
    await pool.query('DELETE FROM search_history');
    
    res.json({
      success: true,
      message: 'Search history cleared'
    });

  } catch (error) {
    console.error('Error clearing history:', error);
    res.status(500).json({ 
      error: 'Failed to clear search history',
      message: error.message 
    });
  }
});

module.exports = router;