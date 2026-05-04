/**
 * Money Manager Backend Server
 * Handles OAuth2 token exchange, user info retrieval, and transaction management
 */

const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');
const { initializeDatabase } = require('./database/db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Middleware to verify JWT
app.use((req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
        req.userToken = token;
    }
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Money Manager Backend is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error'
    });
});

// Initialize database and start server
const PORT = process.env.PORT || 3000;

initializeDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Money Manager Backend running on http://localhost:${PORT}`);
        console.log('OAuth2 Integration with WSO2 Identity Server enabled');
    });
}).catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
});

module.exports = app;
