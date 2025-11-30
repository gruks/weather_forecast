// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const errorMessage = document.getElementById('errorMessage');
const loadingSpinner = document.getElementById('loadingSpinner');
const weatherDisplay = document.getElementById('weatherDisplay');
const historyContainer = document.getElementById('historyContainer');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

// API Base URL
const API_BASE = window.location.origin + '/api';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadSearchHistory();
    
    // Focus on input field
    cityInput.focus();
    
    // Event listeners
    searchBtn.addEventListener('click', handleSearch);
    cityInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    clearHistoryBtn.addEventListener('click', handleClearHistory);
    
    // Add input animation
    cityInput.addEventListener('input', () => {
        if (cityInput.value.trim()) {
            searchBtn.style.opacity = '1';
        } else {
            searchBtn.style.opacity = '0.8';
        }
    });
});

// Handle search
async function handleSearch() {
    const city = cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }

    hideError();
    showLoading();
    hideWeatherDisplay();

    try {
        const response = await fetch(`${API_BASE}/weather/${encodeURIComponent(city)}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to fetch weather data');
        }

        displayWeather(data.data);
        loadSearchHistory();
        cityInput.value = '';

    } catch (error) {
        showError(error.message);
    } finally {
        hideLoading();
    }
}

// Display weather data
function displayWeather(weather) {
    // Update city name and date
    document.getElementById('cityName').textContent = 
        `${weather.city}, ${weather.country}`;
    document.getElementById('weatherDate').textContent = 
        new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

    // Update weather icon
    const weatherIcon = document.getElementById('weatherIcon');
    weatherIcon.src = `https://openweathermap.org/img/wn/${weather.icon}@4x.png`;
    weatherIcon.alt = weather.description;

    // Update temperature and description
    document.getElementById('currentTemp').textContent = weather.temperature;
    document.getElementById('weatherDescription').textContent = weather.description;

    // Update weather details
    document.getElementById('feelsLike').textContent = `${weather.feels_like}°C`;
    document.getElementById('humidity').textContent = `${weather.humidity}%`;
    document.getElementById('windSpeed').textContent = `${weather.wind_speed} m/s`;
    document.getElementById('pressure').textContent = `${weather.pressure} hPa`;
    document.getElementById('tempMin').textContent = `${weather.temp_min}°C`;
    document.getElementById('tempMax').textContent = `${weather.temp_max}°C`;

    showWeatherDisplay();
    
    // Smooth scroll to weather display
    setTimeout(() => {
        weatherDisplay.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 300);
}

// Load search history
async function loadSearchHistory() {
    try {
        const response = await fetch(`${API_BASE}/history`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to fetch history');
        }

        displayHistory(data.data);

    } catch (error) {
        console.error('Error loading history:', error);
        historyContainer.innerHTML = 
            '<p class="no-history">Failed to load search history</p>';
    }
}

// Display search history
function displayHistory(history) {
    if (!history || history.length === 0) {
        historyContainer.innerHTML = 
            '<p class="no-history">No search history yet. Search for a city to get started!</p>';
        return;
    }

    historyContainer.innerHTML = history.map(item => {
        const date = new Date(item.searched_at);
        const timeAgo = getTimeAgo(date);

        return `
            <div class="history-item" onclick="searchFromHistory('${item.city_name}')">
                <div class="history-info">
                    <div class="history-city">
                        ${item.city_name}, ${item.country_code || ''}
                    </div>
                    <div class="history-desc">${item.weather_description}</div>
                </div>
                <div>
                    <div class="history-temp">${Math.round(item.temperature)}°C</div>
                    <div class="history-time">${timeAgo}</div>
                </div>
            </div>
        `;
    }).join('');
}

// Search from history
function searchFromHistory(cityName) {
    cityInput.value = cityName;
    handleSearch();
}

// Clear history
async function handleClearHistory() {
    if (!confirm('Are you sure you want to clear all search history?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/history`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to clear history');
        }

        loadSearchHistory();
        showSuccess('Search history cleared successfully');

    } catch (error) {
        showError(error.message);
    }
}

// Utility: Get time ago
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
        }
    }

    return 'Just now';
}

// UI Helper Functions
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    setTimeout(() => hideError(), 5000);
}

function hideError() {
    errorMessage.classList.remove('show');
}

function showSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'error-message show';
    successDiv.style.background = 'rgba(92, 184, 92, 0.1)';
    successDiv.style.color = 'var(--success-color)';
    successDiv.textContent = message;
    
    const searchSection = document.querySelector('.search-section');
    searchSection.appendChild(successDiv);
    
    setTimeout(() => successDiv.remove(), 3000);
}

function showLoading() {
    loadingSpinner.classList.add('show');
}

function hideLoading() {
    loadingSpinner.classList.remove('show');
}

function showWeatherDisplay() {
    weatherDisplay.classList.add('show');
}

function hideWeatherDisplay() {
    weatherDisplay.classList.remove('show');
}