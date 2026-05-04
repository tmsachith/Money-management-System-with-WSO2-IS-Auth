/**
 * Authentication Routes
 * Handles OAuth2 token exchange and user info retrieval
 */

const express = require('express');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const { runQuery, getRow } = require('../database/db');

const router = express.Router();

// OAuth2 Configuration
const OAUTH_CONFIG = {
    clientId: process.env.WSO2_CLIENT_ID || '_s6exMe1NjucBIxkhKD58bF09iga',
    clientSecret: process.env.WSO2_CLIENT_SECRET || 'n3bWlb6ADlN9lPpIBIMfIP6JbuBDKyEDHT7OfEtQJioa',
    tokenEndpoint: process.env.WSO2_TOKEN_ENDPOINT || 'https://localhost:9443/oauth2/token',
    userInfoEndpoint: process.env.WSO2_USERINFO_ENDPOINT || 'https://localhost:9443/oauth2/userinfo',
    redirectUri: process.env.WSO2_REDIRECT_URI || 'http://localhost:5500',
};

/**
 * POST /api/auth/token
 * Exchange authorization code for access token
 */
router.post('/token', async (req, res) => {
    try {
        const { code, redirectUri } = req.body;

        if (!code) {
            return res.status(400).json({ error: 'Authorization code is required' });
        }

        // Prepare token exchange request
        const tokenParams = new URLSearchParams({
            grant_type: 'authorization_code',
            code: code,
            redirect_uri: redirectUri,
            client_id: OAUTH_CONFIG.clientId,
            client_secret: OAUTH_CONFIG.clientSecret,
        });

        // Exchange code for token (disable SSL verification for development)
        const httpsAgent = new (require('https')).Agent({
            rejectUnauthorized: false
        });

        const tokenResponse = await axios.post(
            OAUTH_CONFIG.tokenEndpoint,
            tokenParams,
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                httpsAgent: httpsAgent,
            }
        );

        const { access_token, id_token, refresh_token } = tokenResponse.data;

        if (!access_token) {
            return res.status(400).json({ error: 'Failed to obtain access token' });
        }

        res.json({
            accessToken: access_token,
            idToken: id_token,
            refreshToken: refresh_token,
        });

    } catch (error) {
        console.error('Token exchange error:', error.message);
        if (error.response) {
            console.error('WSO2 Response:', error.response.status, error.response.data);
        }
        res.status(500).json({
            error: 'Failed to exchange authorization code for token',
            details: error.message,
            wso2Error: error.response?.data
        });
    }
});

/**
 * GET /api/auth/userinfo
 * Retrieve authenticated user information from WSO2
 */
router.get('/userinfo', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: 'No access token provided' });
        }

        // Disable SSL verification for development
        const httpsAgent = new (require('https')).Agent({
            rejectUnauthorized: false
        });

        // Fetch user info from WSO2
        const userResponse = await axios.get(
            OAUTH_CONFIG.userInfoEndpoint,
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                httpsAgent: httpsAgent,
            }
        );

        const userInfo = userResponse.data;
        const userId = userInfo.sub || uuidv4();

        // Store or update user in database
        const existingUser = await getRow('SELECT id FROM users WHERE email = ?', [userInfo.email]);

        if (!existingUser && userInfo.email) {
            await runQuery(
                `INSERT INTO users (id, email, name, preferred_username) 
                 VALUES (?, ?, ?, ?)`,
                [userId, userInfo.email, userInfo.name, userInfo.preferred_username]
            );
        }

        res.json({
            id: userId,
            email: userInfo.email || 'user@example.com',
            name: userInfo.name || 'User',
            preferredUsername: userInfo.preferred_username,
            scope: userInfo.scope,
        });

    } catch (error) {
        console.error('User info error:', error.message);
        if (error.response) {
            console.error('WSO2 Response:', error.response.status, error.response.data);
        }
        res.status(500).json({
            error: 'Failed to retrieve user information',
            details: error.message,
            wso2Error: error.response?.data
        });
    }
});

/**
 * POST /api/auth/logout
 * Logout user and revoke tokens
 */
router.post('/logout', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (token) {
            // Attempt to revoke token (optional, for cleanup)
            try {
                const revokeParams = new URLSearchParams({
                    token: token,
                    client_id: OAUTH_CONFIG.clientId,
                    client_secret: OAUTH_CONFIG.clientSecret,
                });

                const httpsAgent = new (require('https')).Agent({
                    rejectUnauthorized: false
                });

                await axios.post(
                    process.env.WSO2_REVOKE_ENDPOINT || 'https://localhost:9443/oauth2/revoke',
                    revokeParams,
                    {
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        httpsAgent: httpsAgent,
                    }
                ).catch(() => { }); // Ignore errors
            } catch (error) {
                console.warn('Token revocation failed:', error.message);
            }
        }

        res.json({ message: 'Logged out successfully' });

    } catch (error) {
        console.error('Logout error:', error.message);
        res.status(500).json({
            error: 'Logout failed',
            details: error.message
        });
    }
});

module.exports = router;
