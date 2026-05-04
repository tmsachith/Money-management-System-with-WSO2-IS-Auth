/**
 * OAuth 2.0 Authentication Module
 * Handles login, token exchange, and session management
 */

class AuthManager {
    constructor() {
        this.accessToken = this.getStoredToken('accessToken');
        this.idToken = this.getStoredToken('idToken');
        this.userInfo = this.getStoredUserInfo();
    }

    /**
     * Generate OAuth 2.0 Authorization URL
     */
    getAuthorizationUrl() {
        const state = this.generateRandomString(32);
        sessionStorage.setItem(STORAGE_KEYS.state, state);

        const params = new URLSearchParams({
            client_id: OAUTH_CONFIG.clientId,
            response_type: OAUTH_CONFIG.responseType,
            redirect_uri: OAUTH_CONFIG.redirectUri,
            scope: OAUTH_CONFIG.scope,
            state: state,
        });

        return `${OAUTH_CONFIG.authorizationEndpoint}?${params.toString()}`;
    }

    /**
     * Initiate login - Redirect to WSO2
     */
    login() {
        const authUrl = this.getAuthorizationUrl();
        window.location.href = authUrl;
    }

    /**
     * Handle OAuth 2.0 callback
     * Extract authorization code and exchange for tokens
     */
    async handleCallback() {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const state = params.get('state');
        const error = params.get('error');

        // Check for errors
        if (error) {
            throw new Error(`Authentication failed: ${error} - ${params.get('error_description')}`);
        }

        // Verify state parameter
        const storedState = sessionStorage.getItem(STORAGE_KEYS.state);
        if (state !== storedState) {
            throw new Error('State parameter mismatch - potential CSRF attack');
        }

        if (!code) {
            throw new Error('No authorization code received');
        }

        // Exchange code for tokens via backend
        return await this.exchangeCodeForTokens(code);
    }

    /**
     * Exchange authorization code for access token
     * This calls the backend to securely exchange the code
     */
    async exchangeCodeForTokens(code) {
        try {
            const response = await fetch(`${API_CONFIG.baseUrl}/auth/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    code: code,
                    redirectUri: OAUTH_CONFIG.redirectUri,
                }),
            });

            if (!response.ok) {
                throw new Error('Token exchange failed');
            }

            const data = await response.json();

            // Store tokens
            this.storeToken('accessToken', data.accessToken);
            this.storeToken('idToken', data.idToken);
            if (data.refreshToken) {
                this.storeToken('refreshToken', data.refreshToken);
            }

            this.accessToken = data.accessToken;
            this.idToken = data.idToken;

            // Fetch user info
            await this.fetchUserInfo();

            // Clean up URL
            window.history.replaceState({}, document.title, OAUTH_CONFIG.redirectUri);

            return true;
        } catch (error) {
            console.error('Token exchange error:', error);
            throw error;
        }
    }

    /**
     * Fetch authenticated user information
     */
    async fetchUserInfo() {
        try {
            const response = await fetch(`${API_CONFIG.baseUrl}/auth/userinfo`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to fetch user info');
            }

            const userInfo = await response.json();
            this.storeUserInfo(userInfo);
            this.userInfo = userInfo;

            return userInfo;
        } catch (error) {
            console.error('Error fetching user info:', error);
            throw error;
        }
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return !!this.accessToken;
    }

    /**
     * Get current access token
     */
    getAccessToken() {
        return this.accessToken;
    }

    /**
     * Get user information
     */
    getUserInfo() {
        return this.userInfo;
    }

    /**
     * Logout user
     */
    async logout() {
        try {
            // Notify backend of logout
            await fetch(`${API_CONFIG.baseUrl}/auth/logout`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json',
                },
            }).catch(() => { }); // Ignore errors on logout
        } catch (error) {
            console.error('Logout error:', error);
        }

        // Clear stored tokens and user info
        this.clearStorage();
        this.accessToken = null;
        this.idToken = null;
        this.userInfo = null;

        // Redirect to login
        window.location.href = OAUTH_CONFIG.redirectUri;
    }

    /**
     * Storage helpers
     */
    storeToken(key, value) {
        sessionStorage.setItem(STORAGE_KEYS[key], value);
    }

    getStoredToken(key) {
        return sessionStorage.getItem(STORAGE_KEYS[key]);
    }

    storeUserInfo(info) {
        sessionStorage.setItem(STORAGE_KEYS.userInfo, JSON.stringify(info));
    }

    getStoredUserInfo() {
        const stored = sessionStorage.getItem(STORAGE_KEYS.userInfo);
        return stored ? JSON.parse(stored) : null;
    }

    clearStorage() {
        Object.values(STORAGE_KEYS).forEach(key => {
            sessionStorage.removeItem(key);
        });
    }

    /**
     * Utility functions
     */
    generateRandomString(length) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
}

// Initialize auth manager
const auth = new AuthManager();
